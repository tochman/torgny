-- After the decision (US-0201, the fifth part): e-mails about contributors' texts, and what happens when a text is
-- taken down, loses its time, is archived or is deleted. Ids such as "after BR2.4" are those of this part's rules,
-- "decisions BR…" those of 20261231110000_contributor_decisions.sql, "pictures BR…" those of
-- 20261231120000_contributor_pictures.sql, "archive FR…" those of 20261223090000_article_archive.sql.
--
-- How it fits together:
--   * Every record of what happened to a text puts an e-mail in the queue, in the same step: a trigger on
--     editorial.review_records does it, so no function has to remember it. A new record always means that an older
--     e-mail about the text is no longer true, and that one is given up.
--   * The function `mail` takes one e-mail at a time (public.mail_next), sends it and says how it went. All limits are
--     in public.mail_next.
--   * A text that was taken down is a draft again while editors still hold its article (held_by). It is the only state
--     in which both can act: until the contributor saves a change, an editor can change it and publish it again. The
--     contributor's first saved change moves the article to them, and every question that exists then answers no.
--   * An article that is deleted for good takes the contributor's text with it, whoever deletes it.
--
-- Locks are taken in the usual order: article addresses, the article with its public row, the text, the contributor.
-- The queue comes last.

-- Tables -------------------------------------------------------------------------------

alter table editorial.review_records
  drop constraint review_records_kind_check,
  add constraint review_records_kind_check check (kind in (
    'submitted', 'taken_back', 'returned', 'declined', 'accepted', 'time_changed', 'taken_down', 'time_cancelled')),
  drop constraint review_records_publish_at_check,
  add constraint review_records_publish_at_check
    check ((kind in ('accepted', 'time_changed', 'taken_down', 'time_cancelled')) = (publish_at is not null));

comment on column editorial.review_records.publish_at is 'When the text becomes or became public. For taken_down and time_cancelled the time that no longer applies (after BR3.1, BR3.2).';

alter table editorial.contributor_texts
  add column take_down_unseen boolean not null default false;

comment on column editorial.contributor_texts.take_down_unseen is 'Whether the message that the text was taken down is still to be shown to the contributor (after BR3.6).';

-- What the contributor holds is not in the editors' archive (after BR4.4).
alter table editorial.articles
  add constraint articles_archived_held_check check (held_by = 'editors' or archived_at is null);

-- Without an editor it was the contributor who went on with the text (after BR4.4).
alter table editorial.article_removals
  alter column actor drop not null,
  add constraint article_removals_actor_check check (actor is not null or action = 'restored');

comment on column editorial.article_removals.actor is 'The editor. Empty when a contributor went on with an archived text, which then left the archive (after BR4.4).';

alter table editorial.image_deletions alter column requested_by drop not null;

comment on table editorial.image_deletions is 'Image files that a deleted article left without use. An administrator may remove them through Supabase Storage right away (archive FR4.6, NFR1), and the function "pictures" removes what is left at night (after BR5.3).';
comment on column editorial.image_deletions.requested_by is 'The administrator who deleted the article. Empty when a contributor deleted their text (after BR5.3).';

create table editorial.outgoing_mail (
  -- Together with the kind also what lets the mail service refuse a second copy (after BR2.4).
  id uuid primary key default gen_random_uuid(),
  -- Both are emptied when the text is deleted. The row stays, so that deleting does not give room for more.
  record_id bigint unique references editorial.review_records (id) on delete set null,
  text_id uuid references editorial.contributor_texts (id) on delete set null,
  -- Whose text it is about. No name or address: only what the limit for each contributor is counted by.
  contributor_id uuid references editorial.contributors (id) on delete set null,
  kind text not null
    constraint outgoing_mail_kind_check check (kind in (
      'submitted', 'returned', 'declined', 'published', 'time_set', 'time_changed', 'not_published')),
  language text not null
    constraint outgoing_mail_language_check check (language in ('sv', 'en')),
  recipient text,
  headline text,
  contributor_name text,
  publish_at timestamptz,
  article_address text,
  created_at timestamptz not null default now(),
  -- When the latest attempt began. One whose function stopped halfway is then also tried again.
  tried_at timestamptz,
  sent_at timestamptz,
  given_up_at timestamptz,
  -- Why the latest attempt failed, or why it was never made. Only ever a code.
  failure text
    constraint outgoing_mail_failure_check check (failure ~ '^[a-z0-9_]{1,40}$'),
  constraint outgoing_mail_finished_check check (sent_at is null or given_up_at is null),
  -- Personal data only while it waits (after BR2.7), and then everything that the words are made from.
  constraint outgoing_mail_personal_check check (
    case when sent_at is null and given_up_at is null then
      recipient is not null and headline is not null
        and (contributor_name is not null) = (kind = 'submitted')
        and (article_address is not null) = (kind = 'published')
        and (publish_at is not null or kind not in ('time_set', 'time_changed'))
    else num_nonnulls(recipient, headline, contributor_name, article_address) = 0 end)
);

comment on table editorial.outgoing_mail is 'E-mails about contributors'' texts: waiting, sent or given up (after BR2.1). Holds personal data only while an e-mail waits. Rows are deleted 30 days after they were finished.';

-- At most one waits for each text. It also finds those that wait, however many rows there are.
create unique index outgoing_mail_waiting_idx on editorial.outgoing_mail (text_id)
  where sent_at is null and given_up_at is null;

alter table editorial.outgoing_mail enable row level security;

-- The queue: helpers ------------------------------------------------------------------------

create function editorial.mail_waits(p_mail editorial.outgoing_mail)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_mail.sent_at is null and p_mail.given_up_at is null;
$$;

-- Whether an e-mail is to be tried now (after BR2.3). An attempt takes seconds, so one that began 50 minutes ago is over.
create function editorial.mail_is_due(p_mail editorial.outgoing_mail)
returns boolean
language sql
stable
set search_path = ''
as $$
  select editorial.mail_waits(p_mail)
    and (p_mail.tried_at is null or p_mail.tried_at < now() - interval '50 minutes')
    and p_mail.created_at > now() - interval '71 hours';
$$;

-- Whether an e-mail counts toward the limits for 24 hours (after BR2.6): it was sent, is on its way, or got no answer, which
-- may mean that it arrived. Also when it was given up or its text was deleted after that.
create function editorial.mail_counts(p_mail editorial.outgoing_mail)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(p_mail.tried_at > now() - interval '24 hours', false)
    and coalesce(p_mail.failure, 'unreachable') = 'unreachable';
$$;

-- Ends an e-mail that waits: sent, or given up. The only place that does, so that the personal fields always go in the same
-- write (after BR2.7). Without a new code the latest one is kept. Does nothing to one that is already finished.
create function editorial.finish_mail(p_id uuid, p_sent boolean, p_failure text default null)
returns void
language sql
set search_path = ''
as $$
  update editorial.outgoing_mail m set
    sent_at = case when p_sent then now() end,
    given_up_at = case when not p_sent then now() end,
    failure = case when not p_sent then coalesce(p_failure, m.failure) end,
    recipient = null,
    headline = null,
    contributor_name = null,
    article_address = null
  where m.id = p_id and editorial.mail_waits(m);
$$;

-- Asks the function `mail`, which is beside the function `feed`, whose address every release writes
-- (editorial.set_feed_address). Without that address, as on a developer's computer, nothing happens. The request is only
-- noted here, and sent when the step is saved, so nobody waits for it (after BR2.2).
create function editorial.start_mail(p_action text)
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
  perform net.http_post(
    url := regexp_replace(v_address, '/feed$', '/mail'),
    body := jsonb_build_object('action', p_action),
    headers := jsonb_build_object('Content-Type', 'application/json'),
    timeout_milliseconds := 30000
  );
end;
$$;

-- Turns a record of what happened to a text into an e-mail (after BR1.1 to BR1.5, BR2.1, BR2.5). Taking back gives none, but
-- the e-mail that said that the text waits is no longer true.
create function editorial.queue_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_public boolean := new.publish_at <= now();
  v_kind text := case new.kind
    when 'submitted' then 'submitted'
    when 'returned' then 'returned'
    when 'declined' then 'declined'
    when 'accepted' then case when v_public then 'published' else 'time_set' end
    when 'time_changed' then case when v_public then 'published' else 'time_changed' end
    when 'taken_down' then 'not_published'
    when 'time_cancelled' then 'not_published'
  end;
  v_to_us boolean := new.kind = 'submitted';
  c editorial.contributors;
begin
  perform editorial.finish_mail(m.id, false) from editorial.outgoing_mail m where m.text_id = new.text_id;

  select owner.* into c
  from editorial.contributor_texts t
  join editorial.contributors owner on owner.id = t.contributor_id
  where t.id = new.text_id;
  if v_kind is null or (not v_to_us and c.removed_at is not null) then
    return null;
  end if;

  insert into editorial.outgoing_mail (
    record_id, text_id, contributor_id, kind, language, recipient, headline, contributor_name, publish_at, article_address
  )
  values (
    new.id, new.text_id, c.id, v_kind,
    case when v_to_us then 'sv' else c.message_language end,
    -- Torgny's mailbox, which the site also shows (src/app/contact.ts).
    case when v_to_us then 'torgny-magasin@auctum.se' else c.email end,
    new.headline,
    case when v_to_us then c.name end,
    case when v_kind in ('time_set', 'time_changed') then new.publish_at end,
    case when v_kind = 'published' then (select '/articles/' || p.slug from public.articles p where p.id = new.text_id) end
  );
  perform editorial.start_mail('send');
  return null;
end;
$$;

create trigger review_records_mail
  after insert on editorial.review_records
  for each row execute function editorial.queue_mail();

comment on function editorial.queue_mail() is 'Puts the e-mail about a record in the queue, in the same step as the record (after BR2.1).';

-- The queue: function "mail" only -------------------------------------------------------------------------

-- Takes the next e-mail to send, or answers null. One call at a time counts and picks, so two callers never get the same
-- one and never pass a limit together (after BR2.4, BR2.6). The limits, for 24 hours:
--   * 20 e-mails about texts in all.
--   * 10 of them about submitted texts, the only kind that a contributor causes. The other 10 are always left for what
--     editors decide. What is over waits until there is room.
--   * 3 about submitted texts for each contributor. What is over is given up with the code person_limit, and does not wait:
--     the text is in Inkommet anyway. The page for writing, Inkommet (src/editorial/texts.ts) and the e-mail itself
--     (supabase/functions/_shared/textMail.ts) name the same number. Change it there too.
-- An e-mail does not count itself, so one that got no answer does not stop its own new attempt.
create function public.mail_next()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_all constant integer := 20;
  c_submitted constant integer := 10;
  c_submitted_by_one constant integer := 3;
  m editorial.outgoing_mail;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.mail'));

  -- Nobody without access gets an e-mail about a text (after BR1.5).
  perform editorial.finish_mail(o.id, false)
  from editorial.outgoing_mail o
  join editorial.contributors c on c.id = o.contributor_id
  where editorial.mail_waits(o) and o.kind <> 'submitted' and c.removed_at is not null;

  perform editorial.finish_mail(o.id, false, 'person_limit')
  from editorial.outgoing_mail o
  where editorial.mail_is_due(o) and o.kind = 'submitted' and (
    select count(*) from editorial.outgoing_mail other
    where other.id <> o.id and other.kind = 'submitted' and other.contributor_id = o.contributor_id
      and editorial.mail_counts(other)
  ) >= c_submitted_by_one;

  -- Those never tried first, then the one that has waited longest since its latest attempt, so that one that always fails
  -- stops nobody. One that a decision is changing right now is passed over: it is being replaced.
  select o.* into m
  from editorial.outgoing_mail o
  cross join lateral (
    select count(*) as every, count(*) filter (where other.kind = 'submitted') as submitted
    from editorial.outgoing_mail other
    where other.id <> o.id and editorial.mail_counts(other)
  ) as day
  where editorial.mail_is_due(o) and day.every < c_all and (o.kind <> 'submitted' or day.submitted < c_submitted)
  order by o.tried_at nulls first, o.created_at, o.id
  limit 1
  for update of o skip locked;
  if m.id is null then
    return null;
  end if;

  -- An e-mail about a time that has passed says that the text is published instead, which is what is true now. With another
  -- kind it is another e-mail for the mail service too.
  if m.kind in ('time_set', 'time_changed') and m.publish_at <= now() then
    m.kind := 'published';
    m.article_address := (select '/articles/' || p.slug from public.articles p where p.id = m.text_id);
  end if;
  update editorial.outgoing_mail
  set kind = m.kind, article_address = m.article_address, tried_at = now(), failure = null
  where id = m.id;

  return jsonb_build_object(
    'id', m.id,
    'kind', m.kind,
    'text_id', m.text_id,
    'language', m.language,
    'recipient', m.recipient,
    'headline', m.headline,
    'contributor_name', m.contributor_name,
    'publish_at', m.publish_at,
    'article_address', m.article_address
  );
end;
$$;

-- How an attempt went. Without a failure the e-mail is sent. Changes nothing when the e-mail was given up meanwhile.
create function public.mail_result(p_id uuid, p_failure text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_failure is null then
    perform editorial.finish_mail(p_id, true);
  else
    update editorial.outgoing_mail m set failure = p_failure where m.id = p_id and editorial.mail_waits(m);
  end if;
end;
$$;

-- Whether somebody has to look: an e-mail has waited for more than two hours, also for a limit (after BR2.9).
create function public.mail_waiting()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from editorial.outgoing_mail m
    where editorial.mail_waits(m) and m.created_at < now() - interval '2 hours'
  );
$$;

comment on function public.mail_next() is 'Function "mail" only: takes the next e-mail about a text, within the limits (after BR2.4, BR2.6).';
comment on function public.mail_result(uuid, text) is 'Function "mail" only: records that an e-mail was sent, or a code for why not (after BR2.3).';
comment on function public.mail_waiting() is 'Function "mail" only: whether an e-mail about a text has waited for more than two hours (after BR2.9).';

-- The jobs ---------------------------------------------------------------------------------------------

-- What is 71 hours old is given up here, so that it happens also when the function `mail` is down (after BR2.3). The privacy
-- policy promises that an address is gone within three days, and this runs once an hour, so the last hour is for waiting for
-- the next run. The same time is in editorial.mail_is_due.
create function editorial.retry_mail()
returns void
language plpgsql
set search_path = ''
as $$
begin
  perform editorial.finish_mail(m.id, false)
  from editorial.outgoing_mail m
  where editorial.mail_waits(m) and m.created_at <= now() - interval '71 hours';
  if exists (select 1 from editorial.outgoing_mail m where editorial.mail_is_due(m)) then
    perform editorial.start_mail('send');
  end if;
end;
$$;

comment on function editorial.retry_mail() is 'Run once an hour by the job "mail-retry": gives up what is too old, and asks the function "mail" to send what is still waiting (after BR2.3).';

select cron.schedule('mail-retry', '52 * * * *', 'select editorial.retry_mail()');

-- After BR2.8.
select cron.schedule(
  'mail-delete',
  '29 2 * * *',
  $$ delete from editorial.outgoing_mail where coalesce(sent_at, given_up_at) < now() - interval '30 days' $$
);

-- Who has the text ----------------------------------------------------------------------------------------

-- Who has a contributor's text, for editors (after BR4.7). Empty for Torgny's own articles, for an accepted text, and for
-- one that was taken down when the person has no access: it is then an ordinary draft (after BR3.7).
--   unchanged  taken down, and the contributor has not saved a change. Editors still hold it.
--   working    the contributor holds it
--   waiting, returned, declined
create function editorial.held_state(p_article editorial.articles)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when t.state <> 'draft' then nullif(t.state, 'accepted')
    when p_article.held_by = 'contributor' then 'working'
    when c.removed_at is null then 'unchanged'
  end
  from editorial.contributor_texts t
  join editorial.contributors c on c.id = t.contributor_id
  where t.id = p_article.id and p_article.from_contributor is not null;
$$;

-- The answer when something cannot be done to an article any more. For a contributor's also what happened last and who has
-- the text now.
create function editorial.state_changed_json(p_article editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('outcome', 'state_changed') || case
    when p_article.from_contributor is null then '{}'
    else jsonb_build_object(
      'record', editorial.record_json(editorial.newest_record(p_article.id)),
      'contributor_state', editorial.held_state(p_article))
  end;
$$;

-- As before (20261231110000_contributor_decisions.sql), and who has the text.
create or replace function editorial.not_there(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (
      select editorial.state_changed_json(w)
      from editorial.articles w
      where w.id = p_id and w.from_contributor is not null and not editorial.is_listed(w)
    ),
    jsonb_build_object('outcome', 'not_found')
  );
$$;

-- Taking down ---------------------------------------------------------------------------------------------------

-- Takes a contributor's text off the site, or its time away, and gives it back as a draft (after BR3.1, BR3.2). In one step:
-- the first time of publication is filled in, changes that were never published go (after BR3.4), the public row becomes a
-- draft, and the contributor's copy gets the version that was public or accepted. Editors still hold the article. The caller
-- holds the locks for the addresses and the article, and has seen that the article is public or has a time.
-- Answers taken_down, or time_cancelled when the time had not passed. That is asked of the clock and not of when the call
-- began, since it may have waited for somebody else (after BR3.3).
create function editorial.take_down(p_article editorial.articles, p_editor uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  p public.articles;
  v_public boolean;
  v_kind text;
  v_revision integer;
begin
  perform 1 from editorial.contributor_texts where id = p_article.id for update;
  perform 1 from editorial.contributors where id = p_article.from_contributor for update;
  select * into p from public.articles where id = p_article.id;
  v_public := p.published_at <= clock_timestamp();
  v_kind := case when v_public then 'taken_down' else 'time_cancelled' end;

  update editorial.articles set
    slug = p.slug,
    language = p.language,
    headline = p.headline,
    standfirst = p.standfirst,
    body = p.body,
    format = p.format,
    sections = p.sections,
    coverage_area = p.coverage_area,
    topic = p.topic,
    contributor_id = p.contributor_id,
    paired_article_id = p.paired_article_id,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    lead_image_source_url = p.lead_image_source_url,
    first_published_at = coalesce(first_published_at, case when v_public then p.published_at end),
    revision = revision + 1
  where id = p.id;
  update public.articles set status = 'draft', published_at = null where id = p.id;
  insert into editorial.article_events (article_id, action, actor, publish_at)
  values (p.id, case when v_public then 'unpublished' else 'unscheduled' end, p_editor, p.published_at);

  update editorial.contributor_texts set
    language = p.language,
    headline = p.headline,
    standfirst = p.standfirst,
    body = p.body,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    state = 'draft',
    changed_by_editor = false,
    take_down_unseen = true,
    revision = revision + 1,
    saved_at = now()
  where id = p.id
  returning revision into v_revision;
  insert into editorial.review_records (text_id, kind, actor, revision, headline, publish_at)
  values (p.id, v_kind, p_editor, v_revision, p.headline, p.published_at);
  return v_kind;
end;
$$;

comment on function editorial.take_down(editorial.articles, uuid) is 'Takes a contributor''s text off the site and gives it back as a draft (after BR3.1, BR3.2). The caller decides whether it may be done.';

-- As before (20261216090000_editor_tool.sql), also for a contributor's text, and says whether the article had been public: a
-- time can pass while the question is open (after BR3.3). Outcomes: done with was_public, not_found, conflict, state_changed.
create or replace function public.editorial_unpublish(p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  p public.articles;
  v_state text;
begin
  -- A contributor's text gets its public address back.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    return editorial.not_there(p_id);
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  select * into p from public.articles where id = p_id;
  v_state := editorial.state_of(p);
  if v_state = 'draft' then
    return editorial.state_changed_json(w);
  end if;

  if w.from_contributor is not null then
    v_state := case editorial.take_down(w, v_editor) when 'taken_down' then 'published' else 'scheduled' end;
  else
    update public.articles set status = 'draft', published_at = null where id = p_id;
    insert into editorial.article_events (article_id, action, actor, publish_at)
    values (p_id, case v_state when 'scheduled' then 'unscheduled' else 'unpublished' end, v_editor, p.published_at);
    update editorial.articles set revision = revision + 1 where id = p_id;
  end if;
  return jsonb_build_object(
    'outcome', 'done', 'was_public', v_state = 'published', 'article', editorial.article_json(p_id));
end;
$$;

-- As before (20261223090000_article_archive.sql). A contributor's text that is public or has a time is taken down in the same
-- step. One that waits is returned or declined instead, and one that was already taken down is archived without a new record,
-- since nothing changes for the contributor (after BR3.5). Outcomes as before, and state_changed.
create or replace function public.editorial_archive(p_id uuid, p_revision integer, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_reason text := editorial.removal_reason(p_reason);
  w editorial.articles;
  p public.articles;
  v_state text;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    return editorial.not_there(p_id);
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  if w.archived_at is not null then
    return jsonb_build_object('outcome', 'already_archived');
  end if;
  -- Whoever changes the state of a text that editors hold has the article first, so it cannot change after this.
  if exists (select 1 from editorial.contributor_texts where id = p_id and state = 'waiting') then
    return editorial.state_changed_json(w);
  end if;

  select * into p from public.articles where id = p_id;
  v_state := editorial.state_of(p);
  if v_state <> 'draft' and w.from_contributor is not null then
    perform editorial.take_down(w, v_editor);
  elsif v_state <> 'draft' then
    update public.articles set status = 'draft', published_at = null where id = p_id;
    insert into editorial.article_events (article_id, action, actor, publish_at)
    values (p_id, case v_state when 'scheduled' then 'unscheduled' else 'unpublished' end, v_editor, p.published_at);
  end if;
  update editorial.articles set archived_at = now(), revision = revision + 1 where id = p_id returning * into w;
  insert into editorial.article_removals (article_id, action, slug, headline, actor, reason)
  values (p_id, 'archived', w.slug, w.headline, v_editor, v_reason);
  return jsonb_build_object('outcome', 'done', 'article', public.editorial_get(p_id));
end;
$$;

-- Deleting ----------------------------------------------------------------------------------------------------------

-- Whether something uses an image file from Torgny's open storage: a working version, a public one, a kept one, a
-- contributor's text, a profile or an ad (archive FR4.6, after BR5.3). p_except is an article that does not count.
create function editorial.image_is_used(p_name text, p_except uuid default null)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
      select 1 from editorial.articles o where o.id is distinct from p_except and strpos(to_jsonb(o)::text, p_name) > 0
    )
    or exists (
      select 1 from public.articles o where o.id is distinct from p_except and strpos(to_jsonb(o)::text, p_name) > 0
    )
    or exists (
      select 1 from editorial.article_events ev
      where ev.article_id is distinct from p_except and strpos(coalesce(ev.content::text, ''), p_name) > 0
    )
    or exists (
      select 1 from editorial.contributor_texts t
      where t.id is distinct from p_except and strpos(to_jsonb(t)::text, p_name) > 0
    )
    or exists (select 1 from public.contributors c where strpos(coalesce(c.portrait_url, ''), p_name) > 0)
    or exists (select 1 from public.ads ad where strpos(coalesce(ad.image_url, ''), p_name) > 0);
$$;

-- Puts the image files that only this article uses on the list of files to delete, and gives their names. Run before the
-- article is deleted. A rare action: searching every address is acceptable (archive A3).
create function editorial.list_unused_images(p_article uuid, p_editor uuid)
returns text[]
language plpgsql
set search_path = ''
as $$
declare
  v_images text[];
begin
  select coalesce(array_agg(distinct found.name order by found.name), '{}')
  into v_images
  from (
    select m[1] as name
    from (
      select to_jsonb(w)::text as t from editorial.articles w where w.id = p_article
      union all
      select to_jsonb(p)::text from public.articles p where p.id = p_article
      union all
      select ev.content::text from editorial.article_events ev where ev.article_id = p_article and ev.content is not null
      union all
      select to_jsonb(t)::text from editorial.contributor_texts t where t.id = p_article
    ) as source
    cross join lateral regexp_matches(
      source.t,
      '/storage/v1/object/public/images/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|webp))',
      'g') as m
  ) as found
  where not editorial.image_is_used(found.name, p_article);

  insert into editorial.image_deletions (name, article_id, requested_by)
  select name, p_article, p_editor from unnest(v_images) as name
  on conflict (name) do nothing;
  return v_images;
end;
$$;

-- As before (20261231120000_contributor_pictures.sql), and the e-mails: one that waits is given up, and all of them forget the
-- text and the record (the foreign keys do that), but still count toward the limits.
create or replace function editorial.delete_text(p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from editorial.article_translations where p_id in (translation_id, original_id);
  delete from editorial.article_events where article_id = p_id;
  delete from public.articles where id = p_id;
  perform editorial.finish_mail(m.id, false) from editorial.outgoing_mail m where m.text_id = p_id;
  delete from editorial.review_records where text_id = p_id;
  delete from editorial.articles where id = p_id;
  delete from editorial.contributor_texts where id = p_id;
end;
$$;

-- What the guard lets be deleted (after BR5.1, BR5.2): a draft or returned text that has never been public, whoever holds it,
-- and a draft that editors hold and that is archived. That the last one needs an administrator is checked by the function
-- that deletes it, as for every article.
create or replace function editorial.may_be_deleted(p_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from editorial.articles w
    join editorial.contributor_texts t on t.id = w.id
    where w.id = p_id and (
      (t.state in ('draft', 'returned') and not editorial.once_public(p_id))
      or (t.state = 'draft' and w.held_by = 'editors' and w.archived_at is not null))
  );
$$;

-- As before (20261223090000_article_archive.sql). A contributor's article takes their text, its records and the e-mail that
-- waits with it (after BR5.1). Outcomes as before, and state_changed when the contributor holds the text.
create or replace function public.editorial_delete(p_id uuid, p_revision integer, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_reason text := editorial.removal_reason(p_reason);
  w editorial.articles;
  p public.articles;
  v_images text[];
begin
  if not editorial.is_admin_now() then
    return jsonb_build_object('outcome', 'not_allowed');
  end if;
  -- The address is given up under the same lock as it is given out.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    return editorial.not_there(p_id);
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  if w.archived_at is null then
    return jsonb_build_object('outcome', 'not_archived');
  end if;
  select * into p from public.articles where id = p_id;
  if w.from_contributor is not null then
    perform 1 from editorial.contributor_texts where id = p_id for update;
    perform 1 from editorial.contributors where id = w.from_contributor for update;
  end if;

  -- 1. The files that nothing else uses, which the tool may then remove (archive FR4.6).
  v_images := editorial.list_unused_images(p_id, v_editor);

  -- 2. The record, which outlives the article (archive FR5.2), and the address, which is never given out
  --    again (archive FR4.7).
  insert into editorial.article_removals (article_id, action, slug, headline, actor, reason)
  values (p_id, 'deleted', w.slug, w.headline, v_editor, v_reason);
  insert into editorial.deleted_slugs (slug)
  select distinct s from unnest(array[w.slug, p.slug]) as s where s is not null
  on conflict (slug) do nothing;

  -- 3. Everything about it. The other side of a pair is unpaired by "on delete set null" (archive FR4.4).
  if w.from_contributor is not null then
    perform editorial.delete_text(p_id);
  else
    -- A draft run stays, with its cost, but without the article's text (archive FR4.5).
    update editorial.draft_runs set deleted_article_id = article_id, article_id = null, claims = null
    where article_id = p_id;
    -- The links, the record of publications with its copies, the public row and the working version (archive FR4.3).
    delete from editorial.article_analyses where article_id = p_id;
    delete from editorial.article_events where article_id = p_id;
    delete from public.articles where id = p_id;
    delete from editorial.articles where id = p_id;
  end if;
  return jsonb_build_object('outcome', 'done', 'images', to_jsonb(v_images));
end;
$$;

-- Going on with a text --------------------------------------------------------------------------------------------------

-- Records that an archived text left the archive because its contributor went on with it (after BR4.4). Without an editor.
create function editorial.record_left_archive(p_article editorial.articles)
returns void
language sql
set search_path = ''
as $$
  insert into editorial.article_removals (article_id, action, slug, headline)
  select p_article.id, 'restored', p_article.slug, p_article.headline
  where p_article.archived_at is not null;
$$;

-- As before (20261231110000_contributor_decisions.sql). What an editor saves in a text that was taken down also reaches the
-- contributor's draft, as a new version, when it changes something that is theirs (after BR4.2).
create or replace function public.editorial_save(p_id uuid, p_revision integer, p_article jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  w editorial.articles;
  t editorial.contributor_texts;
  v_answer jsonb;
begin
  perform editorial.require_editor();
  -- The lock that both saving and submitting take first, so that no text is submitted in between.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  select * into w from editorial.articles where id = p_id for update;
  if w.id is not null and not editorial.is_open(w) then
    return editorial.not_there(p_id);
  end if;
  if w.from_contributor is not null then
    p_article := p_article || jsonb_build_object('contributor_id', w.contributor_id, 'origin', 'contributor');
    -- The public row belongs to the article, and comes before the text.
    perform 1 from public.articles where id = p_id for update;
    select * into t from editorial.contributor_texts where id = p_id for update;
    perform 1 from editorial.contributors where id = w.from_contributor for update;
  elsif editorial.is_hidden_profile((p_article ->> 'contributor_id')::uuid) then
    return editorial.hidden_byline();
  end if;
  v_answer := editorial.save_article(p_id, p_revision, p_article);
  if v_answer ->> 'outcome' <> 'saved' or t.state is distinct from 'draft' then
    return v_answer;
  end if;

  select * into w from editorial.articles where id = p_id;
  update editorial.contributor_texts c set
    language = w.language,
    headline = w.headline,
    standfirst = w.standfirst,
    body = w.body,
    lead_image_url = w.lead_image_url,
    lead_image_alt = w.lead_image_alt,
    lead_image_credit = w.lead_image_credit,
    changed_by_editor = true,
    revision = c.revision + 1,
    saved_at = now()
  where c.id = p_id and editorial.text_differs(c, w);
  return v_answer;
end;
$$;

-- What the tool calls: the message about a text that was taken down has been seen (after BR3.6). It is no change of the text:
-- its version and time stay. Outcomes: done, also when there was no message, or not_found.
create function public.contributor_opened(p_contributor uuid, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  update editorial.contributor_texts set take_down_unseen = false where id = p_id and contributor_id = v_contributor;
  return jsonb_build_object('outcome', case when found then 'done' else 'not_found' end);
end;
$$;

comment on function public.contributor_opened(uuid, uuid) is 'The tool: a contributor has opened a text, so the message that it was taken down is not shown any more (after BR3.6).';

-- Existing functions: a few words -------------------------------------------------------------------------------------

-- As in 20261231110000_contributor_decisions.sql: changes a function where only a few words are different, and stops the
-- migration when the words are not there.
create function pg_temp.change(p_function regprocedure, p_from text, p_to text)
returns void
language plpgsql
as $$
declare
  v_definition text := pg_catalog.pg_get_functiondef(p_function);
begin
  if strpos(v_definition, p_from) = 0 then
    raise exception 'The function % does not have the words to change.', p_function;
  end if;
  execute replace(v_definition, p_from, p_to);
end;
$$;

-- A contributor's text is restored like every article, until the contributor holds it (after BR4.4).
select pg_temp.change('public.editorial_restore(uuid, integer, text)', words, new_words)
from (values
  ($w$  if exists (select 1 from editorial.articles where id = p_id and from_contributor is not null) then
    return jsonb_build_object('outcome', 'not_yet');
  end if;
$w$, ''),
  ($w$jsonb_build_object('outcome', 'not_found')$w$, 'editorial.not_there(p_id)')
) as changed (words, new_words);

-- A text that was taken down is accepted again when it is published or gets a time (after BR4.1), and then has no message.
select pg_temp.change('public.editorial_publish(uuid, integer, text, timestamptz)', words, new_words)
from (values
  ($w$case t.state when 'waiting' then 'accepted' else 'time_changed' end$w$,
   $w$case when t.state in ('waiting', 'draft') then 'accepted' else 'time_changed' end$w$),
  ($w$    changed_by_editor = false,
$w$, $w$    changed_by_editor = false,
    take_down_unseen = false,
$w$),
  ($w$v_answer || jsonb_build_object('record', editorial.record_json(editorial.newest_record(p_id)))$w$,
   'editorial.state_changed_json(w)')
) as changed (words, new_words);

-- The list has every text that has been accepted, whoever has it now, with the headline that editors last had
-- (after BR4.7). Nothing else asks this: an article is still chosen among those that editors hold.
select pg_temp.change('public.editorial_list()', words, new_words)
from (values
  ('editorial.is_listed(w)', '(w.from_contributor is null or w.accepted_at is not null)'),
  ($w$'archived', w.archived_at is not null$w$, $w$'archived', w.archived_at is not null,
          'contributor_state', editorial.held_state(w)$w$)
) as changed (words, new_words);

-- The page for an article gets who has the text, whether the person can still write, and whether it has been public.
select pg_temp.change('editorial.article_json(uuid)', $w$      'profile_missing', c.profile_id is null,
$w$, $w$      'profile_missing', c.profile_id is null,
      'contributor_state', editorial.held_state(w),
      'has_access', c.removed_at is null,
      'once_public', editorial.once_public(w.id),
$w$);

-- So does the page for a text that its contributor holds, with the headline that editors last had (after BR4.8).
select pg_temp.change('public.editorial_records(uuid)', words, new_words)
from (values
  ($w$'headline', newest.headline$w$, $w$'headline', w.headline$w$),
  ($w$'state', t.state,$w$, $w$'state', t.state,
        'contributor_state', editorial.held_state(w),$w$),
  ($w$      join editorial.contributors c on c.id = t.contributor_id
$w$, $w$      join editorial.contributors c on c.id = t.contributor_id
      join editorial.articles w on w.id = t.id
$w$)
) as changed (words, new_words);

-- A contributor sees when a text was taken down, and whether they have seen the message. The record says which of the two it
-- was, and the time that no longer applies.
select pg_temp.change('editorial.contributor_text_json(editorial.contributor_texts)',
  $w$    'once_public', editorial.once_public(p_text.id),$w$, $w$    'once_public', editorial.once_public(p_text.id),
    'taken_down_at', case when r.kind in ('taken_down', 'time_cancelled') then r.at end,
    'take_down_unseen', p_text.take_down_unseen,$w$);

-- The contributor saves (after BR4.3, BR4.5): the article is locked first, and the first change moves it to the contributor and
-- out of the archive. A save without changes has answered before that. The function is checked after each change, so the
-- variable goes first.
select pg_temp.change('public.contributor_save(uuid, uuid, integer, jsonb)', words, new_words)
from (values
  ($w$  v_problems jsonb;
begin$w$, $w$  v_problems jsonb;
  w editorial.articles;
begin$w$),
  ($w$  select * into t from editorial.contributor_texts where id = p_id for update;
  perform editorial.require_contributor(true);$w$,
   $w$  select * into w from editorial.articles where id = p_id and from_contributor = v_contributor for update;
  select * into t from editorial.contributor_texts where id = p_id for update;
  perform editorial.require_contributor(true);$w$),
  ($w$    lead_image_credit = n.lead_image_credit,
$w$, $w$    lead_image_credit = n.lead_image_credit,
    take_down_unseen = false,
$w$),
  ($w$  where id = p_id
  returning * into t;
  return jsonb_build_object('outcome', 'saved',$w$, $w$  where id = p_id
  returning * into t;
  if editorial.is_open(w) then
    update editorial.articles set held_by = 'contributor', archived_at = null, revision = revision + 1 where id = p_id;
    perform editorial.record_left_archive(w);
  end if;
  return jsonb_build_object('outcome', 'saved',$w$)
) as changed (words, new_words);

-- Submitting a text that was taken down, also without a change, takes it out of the archive too (after BR4.4).
select pg_temp.change('public.contributor_submit(uuid, uuid, integer)', words, new_words)
from (values
  ($w$      held_by = 'editors',
$w$, $w$      held_by = 'editors',
      archived_at = null,
$w$),
  ($w$    where id = p_id;
  else$w$, $w$    where id = p_id;
    perform editorial.record_left_archive(w);
  else$w$),
  ($w$set state = 'waiting', changed_by_editor = false,$w$, $w$set state = 'waiting', changed_by_editor = false, take_down_unseen = false,$w$)
) as changed (words, new_words);

-- A contributor deletes their text: editors' pictures go on the list of files to delete, and nothing about the text is left,
-- also not that it was in the archive (after BR5.2, BR5.3).
select pg_temp.change('public.contributor_delete(uuid, uuid, integer)', $w$  perform editorial.delete_text(p_id);
$w$, $w$  perform editorial.list_unused_images(p_id, null);
  delete from editorial.article_removals where article_id = p_id;
  perform editorial.delete_text(p_id);
$w$);

-- The cleaning also gives the files in Torgny's open storage that a deleted text left, in a field of their own, "images"
-- (after BR5.3). They come from the list only: nothing searches the storage. A row is at least an hour old, so that an
-- administrator's page can finish first. It leaves the list when something uses the file after all, or when the file is gone.
select pg_temp.change('public.pictures_to_delete()', $w$  return jsonb_build_object('run', v_run, 'names', ($w$,
  $w$  delete from editorial.image_deletions d
  where d.requested_at < now() - interval '1 hour' and (
    editorial.image_is_used(d.name)
    or not exists (select 1 from storage.objects o where o.bucket_id = 'images' and o.name = d.name));
  return jsonb_build_object('run', v_run, 'images', (
    select coalesce(jsonb_agg(due.name order by due.name), '[]')
    from (
      select d.name from editorial.image_deletions d
      where d.requested_at < now() - interval '1 hour'
      order by d.requested_at
      limit 1000
    ) as due
  ), 'names', ($w$);

drop function pg_temp.change(regprocedure, text, text);

-- Who may call what ------------------------------------------------------------------------------------------

-- Functions that are replaced keep their rights. Those that are new get none by themselves.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.mail_next(),
  public.mail_result(uuid, text),
  public.mail_waiting()
from public, anon, authenticated;

grant execute on function
  public.mail_next(),
  public.mail_result(uuid, text),
  public.mail_waiting()
to service_role;

revoke execute on function public.contributor_opened(uuid, uuid) from public, anon;

grant execute on function public.contributor_opened(uuid, uuid) to authenticated;
