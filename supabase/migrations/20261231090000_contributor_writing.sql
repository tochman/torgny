-- Contributors write in Torgny's own tool, the first slice (US-0201): an editor invites a person, who
-- chooses a password, saves a draft and submits it, and editors see what waits. Ids such as "writing
-- BR2.4" are those of this work's rules.
--
-- How it fits together:
--   * editorial.contributors is who may write. A public profile in public.contributors is another thing.
--   * An invitation is a link with a random code. Only its fingerprint is stored, so nobody who reads the
--     database can use it. The function `access` makes the code, the e-mail and the account.
--   * What a contributor writes is in editorial.contributor_texts, which no function for editors reads
--     out. Submitting copies the text to editorial.articles, with the same id (writing BR4.2, BR5.4).
--   * Such an article has from_contributor. It is closed to every function that editors had before: they
--     answer as if it did not exist (writing BR6.3), and triggers refuse to change or publish it.
--
-- How it is kept safe (writing NFR1): as before. The tables are in the closed schema `editorial`, with row
-- security and no policies. Each function first checks who is calling, and the public.access_* functions
-- can be run by the service role alone.
--
-- Locks are always taken in this order, so that two calls never wait for each other for ever: the counter
-- of e-mails, the addresses (editorial.slug), the article, the text, the contributor, the link.
--
-- Everything is added, and no existing row gets another meaning, so the site, the tool and the functions
-- that are live before the release keep working.

-- Tables -------------------------------------------------------------------------------

create table editorial.contributors (
  -- Chosen by the page that invites, so that the same call sent twice invites once (writing BR1.5).
  id uuid primary key,
  name text not null
    constraint contributors_name_check check (btrim(name) <> '' and char_length(name) <= 200),
  email text not null unique
    constraint contributors_email_check check (email = lower(btrim(email)) and email <> '' and char_length(email) <= 254),
  message_language text not null
    constraint contributors_message_language_check check (message_language in ('sv', 'en')),
  -- Accounts are shared with Fulcrum. One that is deleted there or in Supabase must not be stopped by this
  -- row, which then has no account, and nobody can sign in as this contributor.
  account_id uuid unique references auth.users (id) on delete set null,
  account_made_for_torgny boolean not null default false,
  invited_by uuid not null references editorial.editors (user_id),
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  removed_at timestamptz
);

comment on table editorial.contributors is 'Who may write for Torgny (writing BR3.1). Invited until accepted_at is set, then active, and removed when removed_at is set.';

create table editorial.access_links (
  -- SHA-256 of the code in the link. The code itself is never stored (writing NFR1.7).
  fingerprint text primary key
    constraint access_links_fingerprint_check check (fingerprint ~ '^[0-9a-f]{64}$'),
  -- "password" is for a forgotten one.
  purpose text not null
    constraint access_links_purpose_check check (purpose in ('invitation', 'password')),
  contributor_id uuid references editorial.contributors (id),
  made_at timestamptz not null default now(),
  valid_until timestamptz not null,
  -- When the mail service took the e-mail, or a short code for why it did not. Neither: it is being sent.
  sent_at timestamptz,
  failure text
    constraint access_links_failure_check check (failure ~ '^[a-z0-9_]{1,40}$'),
  -- While somebody is choosing a password with it, and which call that is (writing BR2.4, NFR1.11).
  reserved_until timestamptz,
  reserved_by uuid,
  used_at timestamptz,
  stopped_at timestamptz,
  constraint access_links_invitation_has_contributor check (purpose <> 'invitation' or contributor_id is not null),
  constraint access_links_reservation_check check ((reserved_until is null) = (reserved_by is null))
);

comment on table editorial.access_links is 'Links that let somebody choose a password (writing BR2.1). They hold no code and no address.';

create unique index access_links_open_invitation_key
  on editorial.access_links (contributor_id)
  where purpose = 'invitation' and used_at is null and stopped_at is null;
create index access_links_contributor_idx on editorial.access_links (contributor_id, made_at desc);

create table editorial.code_mails (
  at timestamptz not null default now()
);

comment on table editorial.code_mails is 'One row for each attempt to send an e-mail with a code, for the limit (writing BR1.8). Rows older than 24 hours are removed when a new one is added.';

create table editorial.contributor_texts (
  -- Chosen by the page. The article gets the same id when the text is submitted.
  id uuid primary key,
  contributor_id uuid not null references editorial.contributors (id),
  language text
    constraint contributor_texts_language_check check (language in ('sv', 'en')),
  headline text,
  standfirst text,
  body text not null default '',
  suggested_format text
    constraint contributor_texts_format_check
      check (suggested_format in ('analysis', 'column', 'explainer', 'interview')),
  suggested_section text
    constraint contributor_texts_section_check
      check (suggested_section in ('politik', 'eu', 'analys', 'debatt', 'ideer')),
  -- Empty until contributors can add pictures.
  lead_image_url text,
  lead_image_alt text,
  lead_image_credit text,
  state text not null default 'draft'
    constraint contributor_texts_state_check
      check (state in ('draft', 'waiting', 'returned', 'declined', 'accepted')),
  -- Goes up by one with every change of content, so that nobody overwrites what they have not seen.
  revision integer not null default 1,
  created_at timestamptz not null default now(),
  -- The last save or submission, which is what the list is sorted by (writing BR4.11).
  saved_at timestamptz not null default now()
);

comment on table editorial.contributor_texts is 'The contributor''s own copy of a text (writing BR4.1). Editors read the article, never this.';

create index contributor_texts_contributor_idx on editorial.contributor_texts (contributor_id, saved_at desc);

create table editorial.review_records (
  id bigint generated always as identity primary key,
  text_id uuid not null references editorial.contributor_texts (id),
  kind text not null
    constraint review_records_kind_check check (kind in ('submitted')),
  -- The contributor or the editor.
  actor uuid not null,
  at timestamptz not null default now(),
  -- The version of the text that it was about.
  revision integer not null
);

comment on table editorial.review_records is 'What has happened to a contributor''s text, by whom and when (writing BR5.4). Rows are only ever added.';

create index review_records_text_idx on editorial.review_records (text_id, at desc);

alter table editorial.contributors enable row level security;
alter table editorial.access_links enable row level security;
alter table editorial.code_mails enable row level security;
alter table editorial.contributor_texts enable row level security;
alter table editorial.review_records enable row level security;

alter table editorial.articles
  add column from_contributor uuid references editorial.contributors (id),
  add column held_by text not null default 'editors'
    constraint articles_held_by_check check (held_by in ('editors', 'contributor')),
  add constraint articles_held_by_editors_check check (from_contributor is not null or held_by = 'editors'),
  add constraint articles_contributor_label_check check (from_contributor is null or origin = 'contributor');

comment on column editorial.articles.from_contributor is 'The contributor who submitted the article, or empty for the editors'' own. Never changed afterwards.';
comment on column editorial.articles.held_by is 'Who can change the text now.';

-- Helpers: people -------------------------------------------------------------------------------------

-- The signed-in person as a contributor with access right now, or null. As for editors, a sign-in stays
-- valid for up to an hour after its account is blocked or deleted, so the account is looked at too. An
-- editor is an editor and nothing else (writing BR3.1).
create function editorial.current_contributor()
returns editorial.contributors
language sql
stable
set search_path = ''
as $$
  select c
  from editorial.contributors c
  join auth.users u on u.id = c.account_id
  where c.account_id = (select auth.uid())
    and c.accepted_at is not null
    and c.removed_at is null
    and u.deleted_at is null
    and (u.banned_until is null or u.banned_until <= now())
    and not editorial.is_editor();
$$;

-- The first line of every function for contributors. 42501 becomes HTTP 403 (401 without sign-in).
-- A function that writes asks again with "true" when it has locked the text: a removal then either waits
-- for the write or is seen by it (writing BR4.7). Two saves by the same person do not wait for each other.
create function editorial.require_contributor(p_to_write boolean)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  c editorial.contributors;
begin
  if p_to_write then
    perform 1 from editorial.contributors where account_id = auth.uid() for share;
  end if;
  c := editorial.current_contributor();
  if c.id is null then
    raise exception 'Only contributors may do this.' using errcode = '42501';
  end if;
  return c.id;
end;
$$;

create function editorial.contributor_state(p_contributor editorial.contributors)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_contributor.removed_at is not null then 'removed'
    when p_contributor.accepted_at is not null then 'active'
    else 'invited'
  end;
$$;

-- Takes away the access of a contributor, and stops the links. Nothing calls it yet but the tests: the
-- button in the tool comes in a later part of US-0201. It locks the contributor as finishing a link does.
create function editorial.set_contributor_removed(p_contributor uuid)
returns void
language sql
set search_path = ''
as $$
  update editorial.contributors set removed_at = coalesce(removed_at, now()) where id = p_contributor;
  update editorial.access_links set stopped_at = now()
  where contributor_id = p_contributor and used_at is null and stopped_at is null;
$$;

-- Helpers: links ----------------------------------------------------------------------------------------

-- Why a link does not work, or null when it does (writing BR2.1). The person never gets to know which.
create function editorial.link_problem(p_link editorial.access_links)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_link.fingerprint is null then 'unknown'
    when p_link.used_at is not null then 'used'
    when p_link.stopped_at is not null then 'stopped'
    when p_link.valid_until <= now() then 'old'
    when not exists (
      select 1 from editorial.contributors c
      where c.id = p_link.contributor_id and editorial.contributor_state(c) = 'invited'
    ) then 'closed'
  end;
$$;

create function editorial.newest_invitation(p_contributor uuid)
returns editorial.access_links
language sql
stable
set search_path = ''
as $$
  select l
  from editorial.access_links l
  where l.contributor_id = p_contributor and l.purpose = 'invitation'
  order by l.made_at desc, (l.stopped_at is null) desc
  limit 1;
$$;

-- Makes a new link for an invited person and stops the earlier one (writing BR1.7). The caller holds the
-- lock on the counter, and on the contributor. Outcomes:
--   busy   an e-mail to the person is probably being sent right now
--   limit  no more e-mails with a code today (writing BR1.8). An earlier link still works.
--   send   with what the e-mail needs
create function editorial.make_invitation(p_contributor editorial.contributors, p_fingerprint text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_newest editorial.access_links := editorial.newest_invitation(p_contributor.id);
begin
  if v_newest.made_at > now() - interval '30 seconds' and v_newest.sent_at is null and v_newest.failure is null then
    return jsonb_build_object('outcome', 'busy');
  end if;

  delete from editorial.code_mails where at <= now() - interval '24 hours';
  -- The limit for the whole of Torgny in 24 hours (writing NFR9.1). It is changed here and nowhere else.
  if (select count(*) from editorial.code_mails) >= 20 then
    return jsonb_build_object('outcome', 'limit');
  end if;
  insert into editorial.code_mails default values;

  update editorial.access_links set stopped_at = now()
  where contributor_id = p_contributor.id and purpose = 'invitation' and used_at is null and stopped_at is null;
  insert into editorial.access_links (fingerprint, purpose, contributor_id, valid_until)
  values (p_fingerprint, 'invitation', p_contributor.id, now() + interval '7 days');
  return jsonb_build_object(
    'outcome', 'send',
    'name', p_contributor.name,
    'email', p_contributor.email,
    'language', p_contributor.message_language
  );
end;
$$;

-- Function "access" only ------------------------------------------------------------------------------------

-- Saves an invited person with a link, before the e-mail is sent (writing W1). Outcomes besides those of
-- editorial.make_invitation:
--   refused         the caller is not an editor right now
--   invalid         the id is used for another address
--   sent            the same invitation has been sent already
--   is_editor       the address belongs to an editor
--   already_invited, already_active, was_removed  with who has the address, and since when
create function public.access_invite(
  p_editor uuid, p_id uuid, p_name text, p_email text, p_language text, p_fingerprint text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(p_email));
  c editorial.contributors;
begin
  if editorial.is_editor_now(p_editor) is not true then
    return jsonb_build_object('outcome', 'refused');
  end if;
  -- One invitation at a time, so that 21 at once give 20 e-mails, and one address one contributor. It is
  -- never held while an e-mail is sent.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.code_mails'));

  if exists (
    select 1
    from editorial.editors e
    join auth.users u on u.id = e.user_id
    where lower(u.email) = v_email and editorial.is_editor_now(e.user_id)
  ) then
    return jsonb_build_object('outcome', 'is_editor');
  end if;

  select * into c from editorial.contributors where id = p_id for update;
  if c.id is not null and c.email <> v_email then
    return jsonb_build_object('outcome', 'invalid');
  end if;
  if c.id is null then
    select * into c from editorial.contributors where email = v_email for update;
  end if;
  if c.id <> p_id or c.removed_at is not null then
    return jsonb_build_object(
      'outcome', case editorial.contributor_state(c)
        when 'invited' then 'already_invited' when 'active' then 'already_active' else 'was_removed' end,
      'contributor_id', c.id,
      'name', c.name,
      'since', coalesce(c.removed_at, c.accepted_at, c.invited_at)
    );
  end if;
  -- The same call again, after an answer that never arrived (writing BR1.5).
  if c.accepted_at is not null or (editorial.newest_invitation(c.id)).sent_at is not null then
    return jsonb_build_object('outcome', 'sent');
  end if;

  if c.id is null then
    begin
      insert into editorial.contributors (id, name, email, message_language, invited_by)
      values (p_id, btrim(p_name), v_email, p_language, p_editor)
      returning * into c;
    exception when check_violation or not_null_violation then
      -- The database's own message holds the name and the address, and would end up in its log.
      raise exception 'A field has a value that is not allowed.' using errcode = '22023';
    end;
  end if;
  return editorial.make_invitation(c, p_fingerprint);
end;
$$;

-- A new link for somebody who has not come in yet (writing W2). Outcomes besides those of
-- editorial.make_invitation: refused, and state_changed when the person is not invited any more.
create function public.access_resend(p_editor uuid, p_contributor uuid, p_fingerprint text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c editorial.contributors;
begin
  if editorial.is_editor_now(p_editor) is not true then
    return jsonb_build_object('outcome', 'refused');
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.code_mails'));
  select * into c from editorial.contributors where id = p_contributor for update;
  if c.id is null or editorial.contributor_state(c) <> 'invited' then
    return jsonb_build_object('outcome', 'state_changed');
  end if;
  return editorial.make_invitation(c, p_fingerprint);
end;
$$;

-- How the sending went. Without a failure the e-mail is sent, and it stays sent.
create function public.access_sent(p_fingerprint text, p_failure text)
returns void
language sql
security definer
set search_path = ''
as $$
  update editorial.access_links
  set sent_at = case when p_failure is null then now() end,
    failure = p_failure
  where fingerprint = p_fingerprint and sent_at is null;
$$;

-- Whether a link works. That does not use it up (writing BR2.2). The reason is for the function's log.
create function public.access_open(p_fingerprint text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  l editorial.access_links;
  v_problem text;
begin
  select * into l from editorial.access_links where fingerprint = p_fingerprint;
  v_problem := editorial.link_problem(l);
  return jsonb_build_object(
    'outcome', case when v_problem is null then 'invitation' else 'invalid' end,
    'reason', v_problem,
    'contributor_id', l.contributor_id
  );
end;
$$;

-- Takes a link for the call with this mark, for 60 seconds (writing BR2.4). Only one link of a person is in
-- use at a time, also when a newer one has been sent meanwhile: two calls could otherwise give the same
-- account two different passwords. The call that holds the link may take it again. Outcomes:
--   reserved  with the address, and whether it has an account: none, ours (made for this contributor by an
--             earlier try that was interrupted) or other, which must not be touched (writing BR2.5, BR2.7)
--   busy, invalid
create function public.access_reserve(p_fingerprint text, p_mark uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  l editorial.access_links;
  c editorial.contributors;
  v_problem text;
  v_account uuid;
  v_ours boolean;
begin
  -- The person first and then the link, as everywhere.
  select * into c from editorial.contributors
  where id = (select contributor_id from editorial.access_links where fingerprint = p_fingerprint)
  for update;
  select * into l from editorial.access_links where fingerprint = p_fingerprint for update;
  v_problem := editorial.link_problem(l);
  if v_problem is not null then
    return jsonb_build_object('outcome', 'invalid', 'reason', v_problem, 'contributor_id', l.contributor_id);
  end if;
  if exists (
    select 1 from editorial.access_links other
    where other.contributor_id = c.id and other.reserved_until > now() and other.reserved_by <> p_mark
  ) then
    return jsonb_build_object('outcome', 'busy', 'contributor_id', c.id);
  end if;
  update editorial.access_links set reserved_until = now() + interval '60 seconds', reserved_by = p_mark
  where fingerprint = p_fingerprint;

  select u.id, coalesce(u.raw_app_meta_data ->> 'torgny_contributor' = c.id::text, false)
  into v_account, v_ours
  from auth.users u
  where lower(u.email) = c.email and u.deleted_at is null
  order by 2 desc
  limit 1;
  return jsonb_build_object(
    'outcome', 'reserved',
    'contributor_id', c.id,
    'email', c.email,
    'account', case when v_account is null then 'none' when v_ours then 'ours' else 'other' end,
    'account_id', case when v_ours then v_account end
  );
end;
$$;

-- Gives the person access and uses up the link, in one step and after a new check (writing BR2.8). Outcomes:
--   done
--   invalid  with may_delete: whether the account may be deleted again. Only when the access has been
--            removed, since no new link can then be made that would use the account. In every other case it
--            is left, and the next link finds it by its mark.
create function public.access_finish(p_fingerprint text, p_mark uuid, p_account uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  l editorial.access_links;
  c editorial.contributors;
  v_problem text;
  v_ours boolean;
begin
  select * into c from editorial.contributors
  where id = (select contributor_id from editorial.access_links where fingerprint = p_fingerprint)
  for update;
  select * into l from editorial.access_links where fingerprint = p_fingerprint for update;
  if l.reserved_by is distinct from p_mark or p_mark is null then
    return jsonb_build_object('outcome', 'invalid', 'reason', 'not_reserved', 'may_delete', false);
  end if;
  v_problem := editorial.link_problem(l);
  v_ours := exists (
    select 1 from auth.users u
    where u.id = p_account and u.raw_app_meta_data ->> 'torgny_contributor' = c.id::text
  );
  update editorial.access_links
  set reserved_until = null, reserved_by = null, used_at = case when v_problem is null and v_ours then now() else used_at end
  where fingerprint = p_fingerprint;
  if v_problem is null and v_ours then
    update editorial.contributors
    set account_id = p_account, account_made_for_torgny = true, accepted_at = now()
    where id = c.id;
    return jsonb_build_object('outcome', 'done');
  end if;
  return jsonb_build_object(
    'outcome', 'invalid',
    'reason', coalesce(v_problem, 'other_account'),
    'may_delete', v_ours
      and c.removed_at is not null
      and not exists (select 1 from editorial.contributors where account_id = p_account)
      and not exists (
        select 1 from editorial.access_links where contributor_id = c.id and reserved_until > now()
      )
  );
end;
$$;

-- Lets go of a link that was not used after all. Does nothing for a call that does not hold it.
create function public.access_release(p_fingerprint text, p_mark uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update editorial.access_links set reserved_until = null, reserved_by = null
  where fingerprint = p_fingerprint and reserved_by = p_mark;
$$;

-- What the tool calls: who is this (writing BR3.1) ----------------------------------------------------------

create function public.tool_me()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_editor text := public.editorial_me();
  c editorial.contributors;
begin
  if v_editor is not null then
    return jsonb_build_object('role', 'editor', 'name', v_editor);
  end if;
  c := editorial.current_contributor();
  if c.id is null then
    return jsonb_build_object('role', 'none');
  end if;
  return jsonb_build_object(
    'role', 'contributor', 'contributor_id', c.id, 'name', c.name, 'language', c.message_language);
end;
$$;

-- Everybody who has or has had access (writing BR6.4). Only here does the tool get an e-mail address.
create function public.editorial_access()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'contributor_id', c.id,
          'name', c.name,
          'email', c.email,
          'language', c.message_language,
          'state', editorial.contributor_state(c),
          -- For somebody who is invited: when the e-mail that applies was sent.
          'since', coalesce(c.removed_at, c.accepted_at, newest.sent_at, c.invited_at),
          'was_sent', newest.sent_at is not null
        )
        order by c.name, c.id
      ),
      '[]')
    from editorial.contributors c
    cross join lateral editorial.newest_invitation(c.id) as newest
  );
end;
$$;

-- Helpers: texts ------------------------------------------------------------------------------------------------

create function editorial.contributor_text_json(p_text editorial.contributor_texts)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_text.id,
    'revision', p_text.revision,
    'state', p_text.state,
    'saved_at', p_text.saved_at,
    'content', jsonb_build_object(
      'language', p_text.language,
      'headline', p_text.headline,
      'standfirst', p_text.standfirst,
      'body', p_text.body,
      'suggested_format', p_text.suggested_format,
      'suggested_section', p_text.suggested_section,
      'lead_image_url', p_text.lead_image_url,
      'lead_image_alt', p_text.lead_image_alt,
      'lead_image_credit', p_text.lead_image_credit
    )
  );
$$;

-- An address from a headline, with the same steps as toSlug in src/editorial/slug.ts, or "text" when nothing
-- is left. contributor_writing.test.sql has the same examples as slug.test.ts (writing NFR7.13).
create function editorial.address_from_headline(p_headline text)
returns text
language sql
immutable
set search_path = ''
as $$
  with letters as (
    select replace(replace(replace(replace(
      translate(lower(coalesce(p_headline, '')), 'øðłđ', 'odld'), 'æ', 'ae'), 'œ', 'oe'), 'ß', 'ss'), 'þ', 'th') as t
  ),
  plain as (
    -- Without accents, which NFD makes characters of their own, and without apostrophes.
    select regexp_replace(
      normalize(t, nfd), '[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f''’]', '', 'g') as t
    from letters
  ),
  address as (
    select btrim(regexp_replace(t, '[^a-z0-9]+', '-', 'g'), '-') as t from plain
  )
  select coalesce(
    nullif(
      case
        when char_length(t) <= 80 then t
        -- Cut between words, unless the first word alone is too long.
        when strpos(left(t, 81), '-') > 0 then regexp_replace(left(t, 81), '-[^-]*$', '')
        else left(t, 80)
      end,
      ''),
    'text')
  from address;
$$;

-- What the tool calls: a contributor's texts ----------------------------------------------------------------------

-- The person's own texts without the text itself, the last changed first (writing BR4.11).
create function public.contributor_texts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
begin
  return (
    select coalesce(
      jsonb_agg(editorial.contributor_text_json(t) #- '{content,body}' order by t.saved_at desc, t.id), '[]')
    from editorial.contributor_texts t
    where t.contributor_id = v_contributor
  );
end;
$$;

-- One of the person's own texts, or null, also for one that belongs to somebody else (writing BR4.1).
create function public.contributor_text(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
begin
  return (
    select editorial.contributor_text_json(t)
    from editorial.contributor_texts t
    where t.id = p_id and t.contributor_id = v_contributor
  );
end;
$$;

-- Creates (p_revision is null) or saves a draft (writing W5). Nothing has to be filled in. p_contributor is who
-- the page was opened for: if somebody else has signed in since, also in another tab, the save is refused
-- instead of ending up with that person (writing NFR1.14). Outcomes:
--   saved          with the text. Also when it already was as it is sent: the answer may have been lost.
--   problems       a field is too long, or a choice is not in its list
--   conflict       the text has been changed since, with when
--   state_changed  it is not a draft any more, with the text as it is now
--   not_found      there is no such text, it is somebody else's, or the id is an article's (writing BR4.6)
create function public.contributor_save(p_contributor uuid, p_id uuid, p_revision integer, p_content jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
  t editorial.contributor_texts;
  n editorial.contributor_texts;
  v_problems jsonb;
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  if p_id is null then
    raise exception 'A text needs an id.' using errcode = '22004';
  end if;

  n.language := editorial.line(p_content, 'language');
  n.headline := editorial.line(p_content, 'headline');
  n.standfirst := editorial.line(p_content, 'standfirst');
  n.body := replace(replace(coalesce(p_content ->> 'body', ''), E'\r\n', E'\n'), E'\r', E'\n');
  n.suggested_format := editorial.line(p_content, 'suggested_format');
  n.suggested_section := editorial.line(p_content, 'suggested_section');
  select coalesce(jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', null) order by place), '[]')
  into v_problems
  from (values
    (1, 'language', 'invalid', n.language not in ('sv', 'en')),
    (2, 'suggested_format', 'invalid', n.suggested_format not in ('analysis', 'column', 'explainer', 'interview')),
    (3, 'suggested_section', 'invalid', n.suggested_section not in ('politik', 'eu', 'analys', 'debatt', 'ideer')),
    (4, 'headline', 'too_long', char_length(n.headline) > 300),
    (5, 'standfirst', 'too_long', char_length(n.standfirst) > 2000),
    (6, 'body', 'too_long', char_length(n.body) > 200000)
  ) as checks (place, field, reason, wrong)
  where wrong;

  select * into t from editorial.contributor_texts where id = p_id for update;
  perform editorial.require_contributor(true);

  if t.id is null and p_revision is null and v_problems = '[]' then
    if exists (select 1 from editorial.articles where id = p_id)
      or exists (select 1 from public.articles where id = p_id) then
      return jsonb_build_object('outcome', 'not_found');
    end if;
    insert into editorial.contributor_texts (
      id, contributor_id, language, headline, standfirst, body, suggested_format, suggested_section
    )
    values (
      p_id, v_contributor, n.language, n.headline, n.standfirst, n.body, n.suggested_format, n.suggested_section
    )
    on conflict (id) do nothing
    returning * into t;
    if t.id is not null then
      return jsonb_build_object('outcome', 'saved', 'text', editorial.contributor_text_json(t));
    end if;
    -- The same first save arrived twice at once, and the other one was first: compared below.
    select * into t from editorial.contributor_texts where id = p_id for update;
  end if;

  if t.id is not null and t.contributor_id <> v_contributor then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if t.state <> 'draft' then
    return jsonb_build_object('outcome', 'state_changed', 'text', editorial.contributor_text_json(t));
  end if;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;
  if t.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if (t.language, t.headline, t.standfirst, t.body, t.suggested_format, t.suggested_section)
    is not distinct from (n.language, n.headline, n.standfirst, n.body, n.suggested_format, n.suggested_section) then
    return jsonb_build_object('outcome', 'saved', 'text', editorial.contributor_text_json(t));
  end if;
  if p_revision is distinct from t.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', t.saved_at);
  end if;

  update editorial.contributor_texts set
    language = n.language,
    headline = n.headline,
    standfirst = n.standfirst,
    body = n.body,
    suggested_format = n.suggested_format,
    suggested_section = n.suggested_section,
    revision = revision + 1,
    saved_at = now()
  where id = p_id
  returning * into t;
  return jsonb_build_object('outcome', 'saved', 'text', editorial.contributor_text_json(t));
end;
$$;

-- Submits a saved draft: copies it to an article that editors can see, in one step (writing W6). Outcomes:
--   submitted      with the text. Also when it already was submitted in this version (writing BR5.3).
--   problems       everything that is missing or not allowed, at once. The text is still a draft.
--   conflict, state_changed, not_found as for saving
create function public.contributor_submit(p_contributor uuid, p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
  v_from uuid;
  v_article boolean;
  t editorial.contributor_texts;
  v_problems jsonb;
  v_address text;
  v_free text;
  v_number integer := 1;
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  -- One address is given out at a time, as in editorial.save_article.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  select true, from_contributor into v_article, v_from from editorial.articles where id = p_id for update;
  select * into t from editorial.contributor_texts where id = p_id for update;
  perform editorial.require_contributor(true);

  if t.id is null or t.contributor_id <> v_contributor then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if t.state = 'waiting' and t.revision = p_revision then
    return jsonb_build_object('outcome', 'submitted', 'text', editorial.contributor_text_json(t));
  end if;
  if t.state <> 'draft' then
    return jsonb_build_object('outcome', 'state_changed', 'text', editorial.contributor_text_json(t));
  end if;
  if p_revision is distinct from t.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', t.saved_at);
  end if;

  with problems (place, nth, field, reason, detail) as (
    select 1, 0::bigint, 'language', 'missing', null::text where t.language is null
    union all
    select 2, 0, 'headline', 'missing', null where t.headline is null
    union all
    select 3, 0, 'standfirst', 'missing', null where t.standfirst is null
    union all
    select 4, 0, 'body', 'missing', null where editorial.is_blank(t.body)
    union all
    select 4, found.nth, 'body', found.reason, found.detail
    from editorial.body_problems(t.body) with ordinality as found (reason, detail, nth)
    where found.reason = 'link_invalid'
    union all
    -- No picture is allowed until contributors can add their own (writing BR5.2). One line says it.
    select 5, 0, 'body', 'image_not_allowed', null where t.body ~ '!\[[^\]]*\]\(' or t.body ~ '(^|\n)\s*!\['
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', detail) order by place, nth), '[]')
  into v_problems
  from problems;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  -- A draft has no article, and its id was free when it was first saved. Whatever has it now is not this
  -- text (writing BR5.6). Raised, so that it is in the database's log.
  if v_article or exists (select 1 from public.articles where id = p_id) then
    raise exception 'An article that is not this text has its id.' using errcode = '22023';
  end if;

  v_address := editorial.address_from_headline(t.headline);
  v_free := v_address;
  while editorial.slug_taken(v_free, p_id) loop
    v_number := v_number + 1;
    v_free := v_address || '-' || v_number;
  end loop;

  -- Without a suggestion it is a column: one person's own view (writing BR5.5).
  insert into editorial.articles (
    id, slug, language, headline, standfirst, body, format, sections, origin, lead_image_url, lead_image_alt,
    lead_image_credit, from_contributor
  )
  values (
    t.id, v_free, t.language, t.headline, t.standfirst, t.body, coalesce(t.suggested_format, 'column'),
    case when t.suggested_section is null then '{}' else array[t.suggested_section] end, 'contributor',
    t.lead_image_url, t.lead_image_alt, t.lead_image_credit, v_contributor
  );
  update editorial.contributor_texts set state = 'waiting', saved_at = now() where id = p_id returning * into t;
  insert into editorial.review_records (text_id, kind, actor, revision)
  values (t.id, 'submitted', v_contributor, t.revision);
  return jsonb_build_object('outcome', 'submitted', 'text', editorial.contributor_text_json(t));
end;
$$;

-- What the tool calls: what editors see of it (writing BR6.1, BR6.2) --------------------------------------------------

create function editorial.submitted_at(p_text uuid)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select max(at) from editorial.review_records where text_id = p_text and kind = 'submitted';
$$;

-- How many texts wait, and which, the oldest first.
create function public.editorial_waiting()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    select jsonb_build_object(
      'count', count(*),
      'texts', coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', w.id,
            'contributor_name', c.name,
            'headline', w.headline,
            'language', w.language,
            'submitted_at', submitted.at
          )
          order by submitted.at, w.id
        ),
        '[]')
    )
    from editorial.contributor_texts t
    join editorial.articles w on w.id = t.id
    join editorial.contributors c on c.id = w.from_contributor
    cross join lateral (select editorial.submitted_at(t.id) as at) as submitted
    where t.state = 'waiting'
  );
end;
$$;

-- One text that waits, to read. Outcomes: done, or not_found when it does not wait any more.
create function public.editorial_submission(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return coalesce(
    (
      select jsonb_build_object('outcome', 'done', 'text', jsonb_build_object(
        'id', w.id,
        'contributor_name', c.name,
        'submitted_at', editorial.submitted_at(t.id),
        'language', w.language,
        'headline', w.headline,
        'standfirst', w.standfirst,
        'body', w.body,
        'suggested_format', t.suggested_format,
        'suggested_section', t.suggested_section
      ))
      from editorial.contributor_texts t
      join editorial.articles w on w.id = t.id
      join editorial.contributors c on c.id = w.from_contributor
      where t.id = p_id and t.state = 'waiting'
    ),
    jsonb_build_object('outcome', 'not_found')
  );
end;
$$;

-- Contributors' articles are closed to what editors had before (writing BR6.3) ---------------------------------------

-- Whether an article is there for the editors' ordinary functions. False also when there is none.
create function editorial.is_open(p_article editorial.articles)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_article.id is not null and p_article.from_contributor is null;
$$;

-- As before (20261216090000_editor_tool.sql), but a contributor's article is not found. This closes everything
-- that changes an article by its id: publishing, unpublishing, discarding, archiving, restoring, deleting,
-- reports and corrections.
create or replace function editorial.lock_article(p_id uuid)
returns editorial.articles
language plpgsql
set search_path = ''
as $$
declare
  w editorial.articles;
  p public.articles;
begin
  select a.* into w from editorial.articles a where a.id = p_id and editorial.is_open(a) for update;
  if w.id is null then
    return null;
  end if;
  select * into p from public.articles where id = p_id for update;
  if editorial.state_of(p) = 'published' and (w.first_published_at is null or w.slug <> p.slug) then
    update editorial.articles
    set first_published_at = coalesce(first_published_at, p.published_at), slug = p.slug
    where id = p_id
    returning * into w;
  end if;
  return w;
end;
$$;

-- Saving is unchanged (20261224090000_commons_images.sql). It only moves inside, behind a check that an id does
-- not belong to a contributor's article, which it would otherwise try to make a new article of.
alter function public.editorial_save(uuid, integer, jsonb) set schema editorial;
alter function editorial.editorial_save(uuid, integer, jsonb) rename to save_article;
revoke execute on function editorial.save_article(uuid, integer, jsonb) from anon, authenticated, service_role;
comment on function editorial.save_article(uuid, integer, jsonb) is 'What public.editorial_save does, after its check.';

create function public.editorial_save(p_id uuid, p_revision integer, p_article jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  -- The lock that both saving and submitting take first, so that no text is submitted in between.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  if exists (select 1 from editorial.articles w where w.id = p_id and not editorial.is_open(w)) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  return editorial.save_article(p_id, p_revision, p_article);
end;
$$;

-- What the tool gets of an article is unchanged too (20261224090000_commons_images.sql), and is null for a
-- contributor's.
alter function editorial.article_json(uuid) rename to stored_article_json;

create function editorial.article_json(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select editorial.stored_article_json(w.id) from editorial.articles w where w.id = p_id and editorial.is_open(w);
$$;

-- As before (20261223090000_article_archive.sql), without contributors' articles.
create or replace function editorial.archive_info(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('archived', w.archived_at is not null, 'archived_at', w.archived_at)
  from editorial.articles w
  where w.id = p_id and editorial.is_open(w);
$$;

-- As before (20261223090000_article_archive.sql), without contributors' articles.
create or replace function public.editorial_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', w.id,
          'slug', case when state.name = 'published' then p.slug else w.slug end,
          'headline', w.headline,
          'language', w.language,
          'format', w.format,
          'contributor_name', coalesce(c.name, source.name),
          'state', state.name,
          'has_changes', editorial.has_changes(w, p) or editorial.sources_changed(w, p),
          'published_at', case when state.name <> 'draft' then p.published_at end,
          'changed_at', change.changed_at,
          'flagged', exists (
            select 1
            from editorial.article_analyses l
            join editorial.analyses a on a.id = l.analysis_id
            where l.article_id = w.id and editorial.needs_review(l, a)
          ),
          'written_with_ai', exists (select 1 from editorial.draft_runs r where r.article_id = w.id),
          'archived', w.archived_at is not null
        )
        order by change.changed_at desc, w.id
      ),
      '[]')
    from editorial.articles w
    left join public.articles p on p.id = w.id
    left join public.contributors c on c.id = w.contributor_id
    left join editorial.analyses published_analysis on published_analysis.id = w.analysis_id
    left join editorial.sources source on source.id = published_analysis.source_id
    cross join lateral (select editorial.state_of(p) as name) as state
    cross join lateral editorial.last_change(w) as change
    where editorial.is_open(w)
  );
end;
$$;

-- As before (20261225090000_article_versions.sql), without contributors' articles.
create or replace function public.editorial_versions(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', ev.id,
          'action', ev.action,
          'at', ev.at,
          'publish_at', ev.publish_at,
          'actor', e.name,
          'content', ev.content - 'provenance'
        )
        order by ev.id desc
      ),
      '[]')
    from editorial.article_events ev
    join editorial.articles w on w.id = ev.article_id and editorial.is_open(w)
    left join editorial.editors e on e.user_id = ev.actor
    where ev.article_id = p_id and ev.content is not null
  );
end;
$$;

-- As before (20261218090000_analysis_review.sql), without contributors' articles.
create or replace function editorial.analysis_json(p_analysis editorial.analyses)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_analysis.id,
    'external_id', p_analysis.external_id,
    'source_name', s.name,
    'type', v.content ->> 'type',
    'title_sv', v.content #>> '{languages,sv,title}',
    'title_en', v.content #>> '{languages,en,title}',
    'published_on', p_analysis.published_on,
    'received_at', p_analysis.received_at,
    'status', editorial.analysis_status(p_analysis),
    'withdrawn_at', p_analysis.withdrawn_at,
    'decision', editorial.current_decision(p_analysis),
    'published', exists (
      select 1
      from editorial.articles w
      join public.articles p on p.id = w.id
      where w.analysis_id = p_analysis.id and editorial.state_of(p) = 'published' and editorial.is_open(w)
    )
  )
  from editorial.analysis_versions v
  join editorial.sources s on s.id = p_analysis.source_id
  where v.analysis_id = p_analysis.id and v.version = p_analysis.text_version;
$$;

-- As before (20261219090000_perspective_drafts.sql), without contributors' articles. public.editorial_analysis
-- gives what this gives.
create or replace function editorial.analysis_page(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select editorial.analysis_json(a) || jsonb_build_object(
    'version', a.text_version,
    'content', shown.content,
    'changes', latest.content -> 'changes',
    'articles', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', w.id, 'headline', w.headline, 'state', editorial.state_of(p),
            'flagged', editorial.needs_review(l, a),
            -- Only on an article that publishes this analysis, not on one that builds on it.
            'language', case when w.analysis_id = a.id then w.language end,
            'version', case when w.analysis_id = a.id then w.analysis_version end)
          order by l.linked_at, l.id),
        '[]')
      from editorial.article_analyses l
      join editorial.articles w on w.id = l.article_id and editorial.is_open(w)
      left join public.articles p on p.id = w.id
      where l.analysis_id = a.id and l.removed_at is null
    ),
    'decisions', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'version', d.version, 'decision', d.decision, 'note', d.note,
            'decided_by', e.name, 'decided_at', d.decided_at)
          order by d.id desc),
        '[]')
      from editorial.analysis_decisions d
      join editorial.editors e on e.user_id = d.decided_by
      where d.analysis_id = a.id
    ),
    'marks', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('address', r.address, 'marked_by', e.name, 'marked_at', r.marked_at)
          order by r.marked_at, r.id),
        '[]')
      from editorial.unavailable_references r
      join editorial.editors e on e.user_id = r.marked_by
      where r.analysis_id = a.id and r.removed_at is null
    )
  )
  from editorial.analyses a
  join editorial.analysis_versions shown on shown.analysis_id = a.id and shown.version = a.text_version
  join editorial.analysis_versions latest on latest.analysis_id = a.id and latest.version = a.current_version
  where a.id = p_id;
$$;

-- As before (20261217090000_source_analyses.sql). A contributor's article has none, as one that does not exist.
create or replace function public.editorial_article_analyses(p_article uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return editorial.article_analyses_json(
    (select w.id from editorial.articles w where w.id = p_article and editorial.is_open(w)));
end;
$$;

-- As before (20261219090000_perspective_drafts.sql), but a contributor's article is not found.
create or replace function public.editorial_link_analysis(p_article uuid, p_analysis uuid, p_linked boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
begin
  if p_linked is null then
    raise exception 'Say whether the analysis is to be linked.' using errcode = '22004';
  end if;
  if not exists (select 1 from editorial.articles w where w.id = p_article and editorial.is_open(w))
    or not exists (select 1 from editorial.analyses where id = p_analysis) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if exists (select 1 from editorial.articles where id = p_article and analysis_id is not null)
    or (not p_linked and exists (
      select 1 from editorial.draft_runs where article_id = p_article and analysis_id = p_analysis
    )) then
    return jsonb_build_object('outcome', 'origin_protected');
  end if;
  if p_linked then
    insert into editorial.article_analyses (article_id, analysis_id, linked_by)
    values (p_article, p_analysis, v_editor)
    on conflict (article_id, analysis_id) where removed_at is null do nothing;
  else
    update editorial.article_analyses set removed_by = v_editor, removed_at = now()
    where article_id = p_article and analysis_id = p_analysis and removed_at is null;
  end if;
  return jsonb_build_object('outcome', 'done', 'analyses', editorial.article_analyses_json(p_article));
end;
$$;

-- As before (20261217090000_source_analyses.sql), but a contributor's article is not found.
create or replace function public.editorial_handle_withdrawal(p_article uuid, p_analysis uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
begin
  if not exists (
    select 1
    from editorial.article_analyses l
    join editorial.articles w on w.id = l.article_id and editorial.is_open(w)
    where l.article_id = p_article and l.analysis_id = p_analysis and l.removed_at is null
  ) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  -- Somebody else may have handled it already: their name stays.
  update editorial.article_analyses l set handled_by = v_editor, handled_at = now()
  from editorial.analyses a
  where a.id = l.analysis_id and l.article_id = p_article and l.analysis_id = p_analysis
    and editorial.is_flagged(l, a.withdrawn_at);
  return jsonb_build_object('outcome', 'done', 'analyses', editorial.article_analyses_json(p_article));
end;
$$;

-- As before (20261219090000_perspective_drafts.sql), but a contributor's article is not found.
create or replace function public.editorial_review_draft(p_article uuid, p_version text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  a editorial.analyses;
begin
  select analysis.* into a
  from editorial.draft_runs r
  join editorial.articles w on w.id = r.article_id and editorial.is_open(w)
  join editorial.analyses analysis on analysis.id = r.analysis_id
  where r.article_id = p_article
  for update of analysis;
  if a.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_version is distinct from a.current_version then
    return jsonb_build_object('outcome', 'new_version');
  end if;
  -- Somebody else may have done it already: their name stays.
  update editorial.draft_runs set reviewed_version = p_version, reviewed_by = v_editor, reviewed_at = now()
  where article_id = p_article and version <> p_version and reviewed_version is distinct from p_version;
  update editorial.article_analyses l set handled_by = v_editor, handled_at = now()
  where l.article_id = p_article and l.analysis_id = a.id and editorial.is_flagged(l, a.withdrawn_at);
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_article));
end;
$$;

-- As before (20261226090000_article_translations.sql), but a contributor's article is not found, and is not among
-- those to choose from.
create or replace function public.editorial_translation(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  w editorial.articles;
  v_public public.articles;
  v_translation jsonb;
  v_originals jsonb := '[]';
begin
  perform editorial.require_editor();
  select * into w from editorial.articles where id = p_id;
  if not editorial.is_open(w) then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  select jsonb_build_object(
    'role', case when t.translation_id = p_id then 'translation' else 'original' end,
    'other', jsonb_build_object(
      'id', other.id,
      'headline', other.headline,
      'language', other.language,
      'state', editorial.state_of(other_public),
      'archived', other.archived_at is not null
    ),
    'mark', t.mark,
    'marked_by', e.name,
    'marked_at', t.marked_at,
    'translation_changed', editorial.text_fingerprint(translation) <> t.translation_text,
    'original_changed', editorial.text_fingerprint(original) <> t.original_text
  )
  into v_translation
  from editorial.article_translations t
  join editorial.articles translation on translation.id = t.translation_id
  join editorial.articles original on original.id = t.original_id
  join editorial.articles other
    on other.id = case when t.translation_id = p_id then t.original_id else t.translation_id end
    and editorial.is_open(other)
  left join public.articles other_public on other_public.id = other.id
  join editorial.editors e on e.user_id = t.marked_by
  where p_id in (t.translation_id, t.original_id);

  if v_translation is null and w.archived_at is null and w.origin <> 'external_analysis' then
    select * into v_public from public.articles where id = p_id;
    select coalesce(
      jsonb_agg(
        jsonb_build_object('id', o.id, 'headline', o.headline, 'state', editorial.state_of(o_public))
        order by o.headline, o.id
      ),
      '[]')
    into v_originals
    from editorial.articles o
    left join public.articles o_public on o_public.id = o.id
    where editorial.settled_language(o, o_public) <> editorial.settled_language(w, v_public)
      and editorial.is_open(o)
      and o.archived_at is null
      and o.origin <> 'external_analysis'
      and not exists (
        select 1 from editorial.article_translations t where o.id in (t.translation_id, t.original_id)
      );
  end if;
  return jsonb_build_object('outcome', 'done', 'translation', v_translation, 'originals', v_originals);
end;
$$;

-- As before (20261226090000_article_translations.sql), but a contributor's article is not found.
create or replace function public.editorial_set_translation(p_article uuid, p_original uuid, p_mark text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  o editorial.articles;
  w_public public.articles;
  o_public public.articles;
begin
  -- Always in the same order, so that two editors at once wait for each other instead of locking up.
  -- Every change of an article's language or archive mark takes the same lock.
  perform 1 from editorial.articles where id in (p_article, p_original) order by id for update;
  select * into w from editorial.articles where id = p_article;
  select * into o from editorial.articles where id = p_original;
  if not editorial.is_open(w) or not editorial.is_open(o) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_mark is null or p_mark not in ('machine', 'reviewed', 'author_approved') then
    raise exception 'Say how the translation was made.' using errcode = '22023';
  end if;
  if w.archived_at is not null then
    return jsonb_build_object('outcome', 'archived');
  end if;

  if not exists (
    select 1 from editorial.article_translations where translation_id = p_article and original_id = p_original
  ) then
    if o.archived_at is not null then
      return jsonb_build_object('outcome', 'archived');
    end if;
    if 'external_analysis' in (w.origin, o.origin) then
      return jsonb_build_object('outcome', 'origin_protected');
    end if;
    if exists (
      select 1 from editorial.article_translations
      where translation_id in (p_article, p_original) or original_id in (p_article, p_original)
    ) then
      return jsonb_build_object('outcome', 'already_linked');
    end if;
    select * into w_public from public.articles where id = p_article;
    select * into o_public from public.articles where id = p_original;
    if (editorial.settled_language(w, w_public) <> editorial.settled_language(o, o_public)) is not true then
      return jsonb_build_object('outcome', 'same_language');
    end if;
  end if;

  insert into editorial.article_translations (
    translation_id, original_id, mark, marked_by, translation_text, original_text
  )
  values (
    p_article, p_original, p_mark, v_editor, editorial.text_fingerprint(w), editorial.text_fingerprint(o)
  )
  on conflict (translation_id) do update set
    mark = excluded.mark,
    marked_by = excluded.marked_by,
    marked_at = excluded.marked_at,
    translation_text = excluded.translation_text,
    original_text = excluded.original_text;
  return public.editorial_translation(p_article);
end;
$$;

-- As before (20261226090000_article_translations.sql), but a contributor's article is not found.
create or replace function public.editorial_remove_translation(p_article uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  w editorial.articles;
begin
  perform editorial.require_editor();
  select * into w from editorial.articles where id = p_article for update;
  if not editorial.is_open(w) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if w.archived_at is not null then
    return jsonb_build_object('outcome', 'archived');
  end if;
  delete from editorial.article_translations where p_article in (translation_id, original_id);
  return public.editorial_translation(p_article);
end;
$$;

-- As before (20261228090000_article_corrections.sql), without contributors' articles.
create or replace function editorial.correction_article(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object('id', w.id, 'headline', w.headline, 'slug', w.slug, 'deleted', false)
      from editorial.articles w
      where w.id = p_id and editorial.is_open(w)
    ),
    (
      select jsonb_build_object('id', r.article_id, 'headline', r.headline, 'slug', r.slug, 'deleted', true)
      from editorial.article_removals r
      where r.article_id = p_id and r.action = 'deleted'
      order by r.id desc
      limit 1
    )
  );
$$;

-- As before (20261228090000_article_corrections.sql), without contributors' articles.
create or replace function public.editorial_corrections(p_article uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return jsonb_build_object(
    'reports', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'article', editorial.correction_article(r.article_id),
            'summary', r.summary,
            'received_on', r.received_on,
            'created_by', e.name,
            'created_at', r.created_at,
            'open', coalesce(decided.latest, 'reopened') = 'reopened',
            'decisions', coalesce(decided.rows, '[]')
          )
          order by r.received_on desc, r.created_at desc, r.id
        ),
        '[]')
      from editorial.article_reports r
      join editorial.editors e on e.user_id = r.created_by
      cross join lateral (
        select
          (array_agg(d.outcome order by d.id desc))[1] as latest,
          jsonb_agg(
            jsonb_build_object('outcome', d.outcome, 'note', d.note, 'actor', actor.name, 'at', d.at)
            order by d.id desc
          ) as rows
        from editorial.article_report_decisions d
        join editorial.editors actor on actor.user_id = d.actor
        where d.report_id = r.id
      ) as decided
      where (p_article is null or r.article_id = p_article)
        and not exists (select 1 from editorial.articles w where w.id = r.article_id and not editorial.is_open(w))
    ),
    'corrections', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', c.id,
            'article', editorial.correction_article(c.article_id),
            'report_id', c.report_id,
            'what_changed', c.what_changed,
            'why', c.why,
            'published_by', e.name,
            'published_at', c.published_at,
            'withdrawn_by', withdrawer.name,
            'withdrawn_at', c.withdrawn_at,
            'withdrawal_note', c.withdrawal_note
          )
          order by c.published_at desc, c.id
        ),
        '[]')
      from editorial.article_corrections c
      join editorial.editors e on e.user_id = c.published_by
      left join editorial.editors withdrawer on withdrawer.user_id = c.withdrawn_by
      where (p_article is null or c.article_id = p_article)
        and not exists (select 1 from editorial.articles w where w.id = c.article_id and not editorial.is_open(w))
    )
  );
end;
$$;

-- As before (20261224090000_commons_images.sql), without the headline and introduction of a contributor's.
create or replace function public.commons_caller(p_editor uuid, p_article uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when editorial.is_editor_now(p_editor) then jsonb_build_object(
    'article', (
      select jsonb_build_object('headline', w.headline, 'standfirst', w.standfirst, 'language', w.language)
      from editorial.articles w
      where w.id = p_article and editorial.is_open(w)
    )
  ) end;
$$;

-- One more protection, so that a function that was forgotten cannot write. In this first slice nobody has a
-- reason to change, publish or link a contributor's article, so everybody is refused, and it does not matter
-- who is asking. The part of US-0201 with the editors' decisions opens a way for them.
create function editorial.refuse_contributor_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_articles uuid[];
begin
  if tg_table_schema = 'editorial' and tg_table_name = 'articles' then
    -- Also making an ordinary article a contributor's.
    if old.from_contributor is null and (tg_op = 'DELETE' or new.from_contributor is null) then
      return case when tg_op = 'DELETE' then old else new end;
    end if;
    v_articles := array[old.id];
  elsif tg_table_name = 'articles' then
    v_articles := array[new.id];
  elsif tg_table_name = 'article_translations' then
    v_articles := array[new.translation_id, new.original_id];
  else
    v_articles := array[new.article_id];
  end if;
  if tg_table_schema = 'editorial' and tg_table_name = 'articles'
    or exists (select 1 from editorial.articles where id = any (v_articles) and from_contributor is not null) then
    raise exception 'This article belongs to a contributor and waits for a decision.' using errcode = '22023';
  end if;
  return new;
end;
$$;

comment on function editorial.refuse_contributor_change() is 'Refuses changing, deleting, publishing or linking a contributor''s article (writing BR6.3).';

create trigger articles_contributor_guard
  before update or delete on editorial.articles
  for each row execute function editorial.refuse_contributor_change();

create trigger public_articles_contributor_guard
  before insert or update on public.articles
  for each row execute function editorial.refuse_contributor_change();

create trigger article_analyses_contributor_guard
  before insert on editorial.article_analyses
  for each row execute function editorial.refuse_contributor_change();

create trigger article_translations_contributor_guard
  before insert on editorial.article_translations
  for each row execute function editorial.refuse_contributor_change();

comment on function public.access_invite(uuid, uuid, text, text, text, text) is 'Function "access" only: saves an invited person and a link (writing BR1.1 to BR1.8).';
comment on function public.access_resend(uuid, uuid, text) is 'Function "access" only: a new link for an invited person (writing BR1.7).';
comment on function public.access_sent(text, text) is 'Function "access" only: records that an e-mail was sent, or a code for why not (writing BR1.6).';
comment on function public.access_open(text) is 'Function "access" only: whether a link works (writing BR2.1, BR2.2).';
comment on function public.access_reserve(text, uuid) is 'Function "access" only: takes a link while a password is being set (writing BR2.4 to BR2.7).';
comment on function public.access_finish(text, uuid, uuid) is 'Function "access" only: gives the person access and uses up the link (writing BR2.8).';
comment on function public.access_release(text, uuid) is 'Function "access" only: lets go of a link that was not used (writing BR2.4).';
comment on function public.tool_me() is 'The tool: whether the signed-in person is an editor, a contributor or neither (writing BR3.1).';
comment on function public.contributor_texts() is 'The tool: a contributor''s own texts, without the text itself (writing BR4.11).';
comment on function public.contributor_text(uuid) is 'The tool: one of a contributor''s own texts (writing BR4.1).';
comment on function public.contributor_save(uuid, uuid, integer, jsonb) is 'The tool: creates or saves a contributor''s draft (writing BR4.1 to BR4.7).';
comment on function public.contributor_submit(uuid, uuid, integer) is 'The tool: submits a contributor''s draft to the editors (writing BR5.1 to BR5.6). Nothing becomes public.';
comment on function public.editorial_save(uuid, integer, jsonb) is 'Editor tool: creates or saves a working version (FR3). Nothing becomes public.';
comment on function public.editorial_waiting() is 'Editor tool: the submitted texts that wait for a decision (writing BR6.1).';
comment on function public.editorial_submission(uuid) is 'Editor tool: one submitted text, to read (writing BR6.2).';
comment on function public.editorial_access() is 'Editor tool: who has access as a contributor, with e-mail addresses (writing BR6.4).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. Both are taken away here. The check in each function remains the real guard.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.access_invite(uuid, uuid, text, text, text, text),
  public.access_resend(uuid, uuid, text),
  public.access_sent(text, text),
  public.access_open(text),
  public.access_reserve(text, uuid),
  public.access_finish(text, uuid, uuid),
  public.access_release(text, uuid)
from public, anon, authenticated;

grant execute on function
  public.access_invite(uuid, uuid, text, text, text, text),
  public.access_resend(uuid, uuid, text),
  public.access_sent(text, text),
  public.access_open(text),
  public.access_reserve(text, uuid),
  public.access_finish(text, uuid, uuid),
  public.access_release(text, uuid)
to service_role;

revoke execute on function
  public.tool_me(),
  public.contributor_texts(),
  public.contributor_text(uuid),
  public.contributor_save(uuid, uuid, integer, jsonb),
  public.contributor_submit(uuid, uuid, integer),
  public.editorial_save(uuid, integer, jsonb),
  public.editorial_waiting(),
  public.editorial_submission(uuid),
  public.editorial_access()
from public, anon;

grant execute on function
  public.tool_me(),
  public.contributor_texts(),
  public.contributor_text(uuid),
  public.contributor_save(uuid, uuid, integer, jsonb),
  public.contributor_submit(uuid, uuid, integer),
  public.editorial_save(uuid, integer, jsonb),
  public.editorial_waiting(),
  public.editorial_submission(uuid),
  public.editorial_access()
to authenticated;
