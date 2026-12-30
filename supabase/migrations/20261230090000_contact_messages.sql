-- Messages from the contact form on the About page (US-1013). Ids such as FR3.4 are those of this
-- work's requirements.
--
-- How it fits together:
--   * The form calls the function `contact`, which saves the message with public.contact_save, answers
--     the visitor, and then sends the message to Torgny's mailbox.
--   * How the sending went is recorded with public.contact_result. What was not sent is tried again by
--     the job "contact-retry", every hour for three days (FR3.4).
--   * The monitor asks whether a message has waited too long, with public.contact_waiting (FR3.5).
--   * The job "contact-delete" removes messages after 12 months (FR5.1), as the privacy policy says.
--
-- How it is kept safe (NFR1): as before. The table is in the closed schema `editorial` with row
-- security and no policies, and the new public functions can be run by the service role alone.
-- Nothing that exists is changed, so the site and functions that are live before this release keep
-- working.

create table editorial.contact_messages (
  id uuid primary key default gen_random_uuid(),
  reason text not null
    constraint contact_messages_reason_check
      check (reason in ('question', 'tip', 'error', 'privacy', 'complaint', 'illegal')),
  message text not null
    constraint contact_messages_message_check check (char_length(message) between 1 and 5000),
  name text
    constraint contact_messages_name_check check (char_length(name) between 1 and 100),
  email text
    constraint contact_messages_email_check check (char_length(email) between 1 and 254),
  language text not null
    constraint contact_messages_language_check check (language in ('sv', 'en')),
  received_at timestamptz not null default now(),
  -- When sending was last begun. A message whose function stopped halfway is then also tried again.
  tried_at timestamptz not null default now(),
  -- Empty as long as the message has not reached the mailbox.
  sent_at timestamptz,
  -- Why the latest attempt failed. Only ever a code (NFR2).
  failure text
    constraint contact_messages_failure_check check (failure ~ '^[a-z0-9_]{1,40}$')
);

comment on table editorial.contact_messages is 'Messages from the contact form, kept for 12 months (US-1013 FR3, FR5.1). Holds personal data: the privacy policy says what is kept and for how long.';

create index contact_messages_received_idx on editorial.contact_messages (received_at);

alter table editorial.contact_messages enable row level security;

-- What the e-mail is made from. The same row always gives the same answer, so that a new attempt is
-- the same request to the mail service (FR3.4).
create function editorial.contact_json(p_message editorial.contact_messages)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_message.id,
    'reason', p_message.reason,
    'message', p_message.message,
    'name', p_message.name,
    'email', p_message.email,
    'language', p_message.language,
    'received_at', p_message.received_at
  );
$$;

-- Whether sending is to be tried again now (FR3.4). An attempt takes seconds, so one that began 50
-- minutes ago is over: the first sending and the hourly job never send the same message at once.
create function editorial.contact_is_due(p_message editorial.contact_messages)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_message.sent_at is null
    and p_message.tried_at < now() - interval '50 minutes'
    and p_message.received_at > now() - interval '3 days';
$$;

-- Function "contact" only -----------------------------------------------------------------------------

-- Saves a message, unless it is a repeated one or a limit is reached (FR2.4, FR4.2).
create function public.contact_save(
  p_reason text,
  p_message text,
  p_name text,
  p_email text,
  p_language text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hour integer;
  v_day integer;
  m editorial.contact_messages;
begin
  -- One at a time, so that messages that arrive together are counted and compared.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.contact'));

  -- Before the limits: what is already saved can always be confirmed.
  if exists (
    select 1 from editorial.contact_messages c
    where c.received_at > now() - interval '24 hours'
      and c.reason = p_reason
      and c.message = p_message
      and c.email is not distinct from p_email
  ) then
    return jsonb_build_object('outcome', 'repeated');
  end if;

  select count(*) filter (where c.received_at > now() - interval '1 hour'), count(*)
  into v_hour, v_day
  from editorial.contact_messages c
  where c.received_at > now() - interval '24 hours';
  if v_hour >= 20 or v_day >= 50 then
    return jsonb_build_object('outcome', 'limit');
  end if;

  begin
    insert into editorial.contact_messages (reason, message, name, email, language)
    values (p_reason, p_message, p_name, p_email, p_language)
    returning * into m;
  exception when check_violation or not_null_violation then
    -- The database's own message holds the whole row, and would end up in its log (NFR2).
    raise exception 'A field has a value that is not allowed.' using errcode = '22023';
  end;
  return jsonb_build_object('outcome', 'saved', 'message', editorial.contact_json(m));
end;
$$;

-- Takes the messages that are to be tried again. Each is taken by one caller only, and at most once an
-- hour, so it does no harm that anybody can ask the function "contact" for it. Those that have waited
-- longest since the last attempt go first, so that one that always fails does not block the others.
create function public.contact_due()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  with due as (
    select c.id
    from editorial.contact_messages c
    where editorial.contact_is_due(c)
    order by c.tried_at
    limit 20
    for update skip locked
  ),
  taken as (
    update editorial.contact_messages c
    set tried_at = now()
    from due
    where c.id = due.id
    returning editorial.contact_json(c) as content
  )
  select coalesce(jsonb_agg(taken.content), '[]') from taken;
$$;

-- How an attempt went. Without a failure the message is sent, and it stays sent.
create function public.contact_result(p_id uuid, p_failure text)
returns void
language sql
security definer
set search_path = ''
as $$
  update editorial.contact_messages
  set sent_at = case when p_failure is null then now() end,
    failure = p_failure
  where id = p_id and sent_at is null;
$$;

-- Whether somebody has to look: a message has waited for more than two hours (FR3.5). It stays true
-- after the three days of attempts, until the message is marked as sent or deleted.
create function public.contact_waiting()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from editorial.contact_messages
    where sent_at is null and received_at < now() - interval '2 hours'
  );
$$;

comment on function public.contact_save(text, text, text, text, text) is 'Function "contact" only: saves a message once, within the limits (US-1013 FR2.4, FR4.2).';
comment on function public.contact_due() is 'Function "contact" only: takes the messages whose sending is to be tried again (US-1013 FR3.4).';
comment on function public.contact_result(uuid, text) is 'Function "contact" only: records that a message was sent, or a code for why not (US-1013 FR3.4).';
comment on function public.contact_waiting() is 'Function "contact" only: whether a message has waited for more than two hours (US-1013 FR3.5).';

-- The jobs ---------------------------------------------------------------------------------------------

-- Asks the function `contact` to try again, when there is something to send. It is beside the function
-- `feed`, whose address every release writes (editorial.set_feed_address). Without that address, as on
-- a developer's computer, nothing happens.
create function editorial.start_contact_retry()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_address text := (select decrypted_secret from vault.decrypted_secrets where name = 'feed_address');
begin
  if v_address is null or v_address !~ '/feed$' then
    return;
  end if;
  if not exists (select 1 from editorial.contact_messages c where editorial.contact_is_due(c)) then
    return;
  end if;
  perform net.http_post(
    url := regexp_replace(v_address, '/feed$', '/contact'),
    body := '{"action": "retry"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json'),
    timeout_milliseconds := 30000
  );
end;
$$;

comment on function editorial.start_contact_retry() is 'Run once an hour by the job "contact-retry": asks the function "contact" to send what is still waiting (US-1013 FR3.4).';

select cron.schedule('contact-retry', '37 * * * *', 'select editorial.start_contact_retry()');

-- At night, when nobody writes (FR5.1).
select cron.schedule(
  'contact-delete',
  '23 2 * * *',
  $$ delete from editorial.contact_messages where received_at < now() - interval '12 months' $$
);

-- Who may call what ------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. Both are taken away here.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.contact_save(text, text, text, text, text),
  public.contact_due(),
  public.contact_result(uuid, text),
  public.contact_waiting()
from public, anon, authenticated;

grant execute on function
  public.contact_save(text, text, text, text, text),
  public.contact_due(),
  public.contact_result(uuid, text),
  public.contact_waiting()
to service_role;
