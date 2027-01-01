-- Changing a published text (US-0211): a contributor writes a change to a text that readers can see, and an editor publishes
-- it or sends it back. Ids such as "FR4.2" are those of this work's requirements, "leaving BR3.4" those of
-- 20261231140000_leaving.sql, and "after BR2.1" those of 20261231130000_after_the_decision.sql.
--
-- How it fits together:
--   * A change is a row of its own beside the text, at most one for each text. Neither the contributor's copy, the editors'
--     working version nor the public row is touched until an editor publishes the change. So editors can go on working with the
--     article, and nothing but editorial.release writes what readers see.
--   * What has happened to changes is in a table of its own too. The newest review record of a text decides conflicts, lists and
--     e-mails, and a tool that is already open refuses words that it does not know.
--   * Nothing says "the published text has been changed since": the change holds a fingerprint of what it was started from, and
--     that is compared with the public row.
--   * A published change goes out as an editor's own changes do: the same checks, editorial.release, and a kept copy. Its
--     correction is written in the same step.
--
-- Locks are taken in the usual order: article addresses, the article with its public row, the text, the contributor, and then
-- the change. Whoever changes what readers see has the article first. The queue of e-mails comes last.
--
-- Everything is added, and no answer loses a field, so the tool that is open in a browser keeps working.

-- Tables -------------------------------------------------------------------------------

create table editorial.text_changes (
  text_id uuid primary key references editorial.contributor_texts (id) on delete cascade,
  state text not null default 'draft'
    constraint text_changes_state_check check (state in ('draft', 'waiting', 'returned')),
  headline text,
  standfirst text,
  body text not null default '',
  lead_image_url text,
  lead_image_alt text,
  lead_image_credit text,
  explanation text
    constraint text_changes_explanation_check check (char_length(explanation) <= 2000),
  based_on text not null,
  revision integer not null default 1,
  saved_at timestamptz not null default now(),
  constraint text_changes_waiting_check check (state <> 'waiting' or (headline is not null and explanation is not null))
);

comment on table editorial.text_changes is 'A contributor''s change to a text that is or has been public (US-0211). Readers never see it, and editors only while it waits.';
comment on column editorial.text_changes.explanation is 'What is changed and why, for the editors only (FR2.1).';
comment on column editorial.text_changes.based_on is 'The fingerprint of the public version that the change was started from (FR4.2).';
comment on column editorial.text_changes.revision is 'Goes up by one with every save and every decision but the submission, so that nobody overwrites or publishes what they have not seen.';
comment on column editorial.text_changes.saved_at is 'When somebody last saved it. Later than the submission while it waits: an editor did.';

create table editorial.change_records (
  id bigint generated always as identity primary key,
  text_id uuid not null references editorial.contributor_texts (id) on delete cascade,
  kind text not null
    constraint change_records_kind_check check (kind in ('submitted', 'taken_back', 'returned', 'published', 'closed')),
  actor uuid,
  at timestamptz not null default now(),
  headline text not null,
  comment text,
  constraint change_records_actor_check check (actor is not null or kind = 'taken_back'),
  constraint change_records_comment_check
    check ((kind in ('submitted', 'returned')) = (comment is not null)
      and (comment is null or (btrim(comment) <> '' and char_length(comment) <= 2000)))
);

comment on table editorial.change_records is 'What has happened to the changes of a published text, by whom and when (FR3.7). Rows are only ever added.';
comment on column editorial.change_records.kind is 'closed: the text was taken down while the change waited (FR4.4). taken_back by somebody else than the contributor: the access was removed (FR4.5).';
comment on column editorial.change_records.comment is 'For submitted the contributor''s explanation, for returned the editor''s comment.';

create index change_records_text_idx on editorial.change_records (text_id, id desc);

alter table editorial.text_changes enable row level security;
alter table editorial.change_records enable row level security;

-- Helpers: what a change holds ------------------------------------------------------------------------------

-- What a contributor can change, from a change or from the public row (FR1.2). What is said about a picture goes with it.
create function editorial.changeable(p_row jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'headline', p_row -> 'headline',
    'standfirst', p_row -> 'standfirst',
    'body', p_row -> 'body',
    'lead_image_url', p_row -> 'lead_image_url',
    'lead_image_alt', case when p_row ->> 'lead_image_url' is not null then p_row -> 'lead_image_alt' end,
    'lead_image_credit', case when p_row ->> 'lead_image_url' is not null then p_row -> 'lead_image_credit' end
  );
$$;

create function editorial.fingerprint_of(p_public public.articles)
returns text
language sql
immutable
set search_path = ''
as $$
  select md5(editorial.changeable(to_jsonb(p_public))::text);
$$;

-- What a page sent, tidied as contributor_save does.
create function editorial.change_from(p_content jsonb)
returns editorial.text_changes
language plpgsql
immutable
set search_path = ''
as $$
declare
  n editorial.text_changes;
begin
  n.headline := editorial.line(p_content, 'headline');
  n.standfirst := editorial.line(p_content, 'standfirst');
  n.body := replace(replace(coalesce(p_content ->> 'body', ''), E'\r\n', E'\n'), E'\r', E'\n');
  n.lead_image_url := editorial.line(p_content, 'lead_image_url');
  if n.lead_image_url is not null then
    n.lead_image_alt := editorial.line(p_content, 'lead_image_alt');
    n.lead_image_credit := editorial.line(p_content, 'lead_image_credit');
  end if;
  if not editorial.is_blank(p_content ->> 'explanation') then
    n.explanation := btrim(replace(replace(p_content ->> 'explanation', E'\r\n', E'\n'), E'\r', E'\n'), E' \t\n');
  end if;
  return n;
end;
$$;

-- What stops a save: the limits of a draft (contributor_save), and that of the explanation (FR2.1).
create function editorial.change_too_long(p_change editorial.text_changes)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('field', field, 'reason', 'too_long', 'detail', null) order by place), '[]')
  from (values
    (1, 'headline', p_change.headline, 300),
    (2, 'standfirst', p_change.standfirst, 2000),
    (3, 'body', p_change.body, 200000),
    (4, 'lead_image_url', p_change.lead_image_url, 2000),
    (5, 'lead_image_alt', p_change.lead_image_alt, 1000),
    (6, 'lead_image_credit', p_change.lead_image_credit, 300),
    (7, 'explanation', p_change.explanation, 2000)
  ) as limits (place, field, value, longest)
  where char_length(value) > longest;
$$;

-- What stops a submission: the checks of contributor_submit, and that the explanation is there (FR2.1).
create function editorial.change_problems(
  p_change editorial.text_changes, p_text editorial.contributor_texts, p_public public.articles
)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  w editorial.articles := jsonb_populate_record(null::editorial.articles, editorial.content_of(to_jsonb(p_public)));
  -- Torgny's open storage, which is beside the function `feed` (editorial.set_feed_address). Only editors can add a file there.
  v_open text := (
    select regexp_replace(decrypted_secret, '/functions/v1/feed$', '/storage/v1/object/public/images/')
    from vault.decrypted_secrets
    where name = 'feed_address' and decrypted_secret ~ '/functions/v1/feed$'
  );
begin
  p_text.body := p_change.body;
  p_text.lead_image_url := p_change.lead_image_url;
  p_text.lead_image_alt := p_change.lead_image_alt;
  -- A change that was returned can have pictures that an editor put in it. They are in no other version of the text.
  w.body := concat(w.body, (
    select string_agg(E'\n\n![x](' || v_open || o.name || ')', '')
    from storage.objects o
    where o.bucket_id = 'images' and strpos(to_jsonb(p_change)::text, v_open || o.name) > 0
  ));
  return (
    with problems (place, nth, field, reason, detail) as (
      select 1, 0::bigint, 'headline', 'missing', null::text where p_change.headline is null
      union all
      select 2, 0, 'standfirst', 'missing', null where p_change.standfirst is null
      union all
      select 3, 0, 'body', 'missing', null where editorial.is_blank(p_change.body)
      union all
      select 3, found.nth, 'body', found.reason, found.detail
      from editorial.body_problems(p_change.body) with ordinality as found (reason, detail, nth)
      where found.reason = 'link_invalid'
      union all
      select 4, picture.nth, picture.field, picture.reason, null from editorial.picture_problems(p_text, w) as picture
      union all
      select 5, 0, 'explanation', 'missing', null where p_change.explanation is null
    )
    select coalesce(
      jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', detail) order by place, nth), '[]')
    from problems
  );
end;
$$;

-- Helpers: what has happened ------------------------------------------------------------------------------

create function editorial.newest_change_record(p_text uuid)
returns editorial.change_records
language sql
stable
set search_path = ''
as $$
  select r from editorial.change_records r where r.text_id = p_text order by r.id desc limit 1;
$$;

-- As editorial.record_json. Who it was is for editors only (decisions BR3.2).
create function editorial.change_record_json(p_record editorial.change_records, p_for_editors boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'kind', case when p_record.kind = 'taken_back' and p_record.actor is distinct from t.contributor_id
      then 'access_removed' else p_record.kind end,
    'at', p_record.at,
    'comment', p_record.comment
  ) || case when not p_for_editors then '{}' else jsonb_build_object(
    'id', p_record.id,
    'by', coalesce(
      (select c.name from editorial.contributors c where c.id = p_record.actor),
      (select e.name from editorial.editors e where e.user_id = p_record.actor)),
    'own', coalesce(p_record.actor = (select auth.uid()), false)
  ) end
  from editorial.contributor_texts t
  where t.id = p_record.text_id;
$$;

create function editorial.change_records_json(p_text uuid, p_for_editors boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(editorial.change_record_json(r, p_for_editors) order by r.id), '[]')
  from editorial.change_records r
  where r.text_id = p_text;
$$;

-- When an editor last published a change of their own in a text that is public, or null (FR5.4). A contributor's change is
-- recorded in the same step as it is published, so at the same time.
create function editorial.changed_by_editors_at(p_public public.articles)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select max(ev.at)
  from editorial.article_events ev
  where editorial.state_of(p_public) = 'published'
    and ev.article_id = p_public.id and ev.action = 'changes_published' and ev.at >= p_public.published_at
    and not exists (
      select 1 from editorial.change_records r
      where r.text_id = ev.article_id and r.kind = 'published' and r.at = ev.at
    );
$$;

-- Whether a change stands where it does, and since when, for the contributor's list (FR5.3). "closed": the text was taken down
-- while it waited, and it has not been submitted since.
create function editorial.change_summary(p_text uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'state', ch.state,
    'at', case ch.state when 'draft' then ch.saved_at else r.at end,
    'closed', coalesce(ch.state = 'draft' and r.kind = 'closed', false)
  )
  from editorial.text_changes ch
  cross join lateral editorial.newest_change_record(ch.text_id) as r
  where ch.text_id = p_text;
$$;

-- A change with what both pages need to show it.
create function editorial.change_json(p_change editorial.text_changes, p_public public.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case when p_change.text_id is not null then jsonb_build_object(
    'state', p_change.state,
    'revision', p_change.revision,
    'saved_at', p_change.saved_at,
    'explanation', p_change.explanation,
    'content', editorial.changeable(to_jsonb(p_change)),
    'published_changed', editorial.state_of(p_public) = 'published'
      and p_change.based_on <> editorial.fingerprint_of(p_public),
    -- Only editors save a change that waits, so one that was saved between the submission and what ended it has their words.
    'changed_by_editor', p_change.state <> 'waiting' and exists (
      select 1
      from editorial.newest_change_record(p_change.text_id) as ended
      where ended.kind <> 'submitted' and p_change.saved_at < ended.at
        and p_change.saved_at > (
          select max(r.at) from editorial.change_records r where r.text_id = p_change.text_id and r.kind = 'submitted')
    )
  ) end;
$$;

-- What readers see now, or null when the text is not public.
create function editorial.seen_by_readers(p_public public.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case when editorial.state_of(p_public) = 'published' then jsonb_build_object(
    'language', p_public.language,
    'article_address', '/articles/' || p_public.slug,
    'changed_by_editors_at', editorial.changed_by_editors_at(p_public),
    'content', editorial.changeable(to_jsonb(p_public))
  ) end;
$$;

-- The contributor's answer: the text, what readers see now, the change if there is one, and what has happened to changes.
create function editorial.own_change_json(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'text', editorial.contributor_text_json(t),
    'published', editorial.seen_by_readers(p),
    'change', editorial.change_json(ch, p),
    'records', editorial.change_records_json(t.id, false)
  )
  from editorial.contributor_texts t
  left join public.articles p on p.id = t.id
  left join editorial.text_changes ch on ch.text_id = t.id
  where t.id = p_id;
$$;

-- Helpers: writing ------------------------------------------------------------------------------------

-- The first step of every function where a contributor writes: who is calling, the locks, and whether the text is theirs. A
-- refusal is the whole answer: terms_required or not_found.
create function editorial.lock_own_change(
  p_contributor uuid, p_id uuid,
  out refusal jsonb, out own editorial.contributor_texts, out shown public.articles, out change editorial.text_changes
)
language plpgsql
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  -- Whoever changes what readers see has this lock too, so the public row stays as it is.
  perform 1 from editorial.articles where id = p_id and from_contributor = v_contributor for update;
  select * into own from editorial.contributor_texts where id = p_id and contributor_id = v_contributor for update;
  perform 1 from editorial.contributors where id = v_contributor for update;
  perform editorial.require_contributor(true);
  if (select editorial.terms_missing(c) from editorial.contributors c where c.id = v_contributor) then
    refusal := jsonb_build_object('outcome', 'terms_required');
  elsif own.id is null then
    refusal := jsonb_build_object('outcome', 'not_found');
  else
    select * into shown from public.articles where id = p_id;
    select * into change from editorial.text_changes where text_id = p_id for update;
  end if;
end;
$$;

-- Deletes a change. Pictures that editors put in it and nothing else uses go on the list of files to delete, and the
-- contributor's own follow in the next cleaning of pictures (NFR6).
create function editorial.drop_change(p_text uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  ch editorial.text_changes;
begin
  delete from editorial.text_changes where text_id = p_text returning * into ch;
  insert into editorial.image_deletions (name, article_id)
  select distinct found.name[1], p_text
  from regexp_matches(
    to_jsonb(ch)::text,
    '/storage/v1/object/public/images/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|webp))', 'g') as found (name)
  where not editorial.image_is_used(found.name[1])
  on conflict (name) do nothing;
end;
$$;

-- Ends the waiting: back to the contributor, with a record of why.
create function editorial.hand_back_change(p_text uuid, p_kind text, p_actor uuid, p_comment text)
returns void
language sql
set search_path = ''
as $$
  with back as (
    update editorial.text_changes
    set state = case p_kind when 'returned' then 'returned' else 'draft' end, revision = revision + 1
    where text_id = p_text and state = 'waiting'
    returning text_id, headline
  )
  insert into editorial.change_records (text_id, kind, actor, headline, comment)
  select back.text_id, p_kind, p_actor, coalesce(back.headline, ''), p_comment from back;
$$;

comment on function editorial.hand_back_change(uuid, text, uuid, text) is 'Ends the waiting of a change without publishing it: returned, taken_back or closed. Does nothing to one that does not wait.';

-- What the tool calls: the contributor's change (FR1, FR2) ------------------------------------------------------

-- One's own text with its change, and what readers see now. Outcomes: done, terms_required, and not_found also for a text
-- that belongs to somebody else.
create function public.contributor_change(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
begin
  if (select editorial.terms_missing(c) from editorial.contributors c where c.id = v_contributor) then
    return jsonb_build_object('outcome', 'terms_required');
  end if;
  if not exists (select 1 from editorial.contributor_texts where id = p_id and contributor_id = v_contributor) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  return jsonb_build_object('outcome', 'done') || editorial.own_change_json(p_id);
end;
$$;

-- Starts (p_revision is null) or saves a change (FR1.1 to FR1.4). The published text is not touched. Outcomes:
--   saved          also when it already was as it is sent: the answer may have been lost
--   problems       something is too long, and nothing is saved
--   conflict       it has been changed since, with when
--   state_changed  the text is not public, or the change waits or is gone. With everything as it is now.
--   terms_required, not_found
create function public.contributor_save_change(p_contributor uuid, p_id uuid, p_revision integer, p_content jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  locked record;
  ch editorial.text_changes;
  n editorial.text_changes := editorial.change_from(p_content);
  v_problems jsonb := editorial.change_too_long(n);
begin
  select * into locked from editorial.lock_own_change(p_contributor, p_id);
  if locked.refusal is not null then
    return locked.refusal;
  end if;
  ch := locked.change;
  if editorial.state_of(locked.shown) <> 'published' or ch.state = 'waiting'
    or (ch.text_id is null and p_revision is not null) then
    return jsonb_build_object('outcome', 'state_changed') || editorial.own_change_json(p_id);
  end if;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  if ch.text_id is null then
    insert into editorial.text_changes (
      text_id, headline, standfirst, body, lead_image_url, lead_image_alt, lead_image_credit, explanation, based_on
    )
    values (
      p_id, n.headline, n.standfirst, n.body, n.lead_image_url, n.lead_image_alt, n.lead_image_credit, n.explanation,
      editorial.fingerprint_of(locked.shown)
    );
  elsif editorial.changeable(to_jsonb(ch)) <> editorial.changeable(to_jsonb(n))
    or ch.explanation is distinct from n.explanation then
    if p_revision is distinct from ch.revision then
      return jsonb_build_object('outcome', 'conflict', 'changed_at', ch.saved_at);
    end if;
    update editorial.text_changes set
      headline = n.headline,
      standfirst = n.standfirst,
      body = n.body,
      lead_image_url = n.lead_image_url,
      lead_image_alt = n.lead_image_alt,
      lead_image_credit = n.lead_image_credit,
      explanation = n.explanation,
      revision = revision + 1,
      saved_at = now()
    where text_id = p_id;
  end if;
  return jsonb_build_object('outcome', 'saved') || editorial.own_change_json(p_id);
end;
$$;

-- Sends the saved change to the editors. Outcomes besides those of saving:
--   submitted  also when it already was
--   unchanged  it is the same as what readers see (FR2.2)
create function public.contributor_submit_change(p_contributor uuid, p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  locked record;
  ch editorial.text_changes;
  v_problems jsonb;
begin
  select * into locked from editorial.lock_own_change(p_contributor, p_id);
  if locked.refusal is not null then
    return locked.refusal;
  end if;
  ch := locked.change;
  if ch.state = 'waiting' and ch.revision = p_revision then
    return jsonb_build_object('outcome', 'submitted') || editorial.own_change_json(p_id);
  end if;
  if editorial.state_of(locked.shown) <> 'published' or ch.text_id is null or ch.state = 'waiting' then
    return jsonb_build_object('outcome', 'state_changed') || editorial.own_change_json(p_id);
  end if;
  if p_revision is distinct from ch.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', ch.saved_at);
  end if;
  if editorial.changeable(to_jsonb(ch)) = editorial.changeable(to_jsonb(locked.shown)) then
    return jsonb_build_object('outcome', 'unchanged');
  end if;
  v_problems := editorial.change_problems(ch, locked.own, locked.shown);
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  update editorial.text_changes set state = 'waiting' where text_id = p_id;
  insert into editorial.change_records (text_id, kind, actor, headline, comment)
  values (p_id, 'submitted', p_contributor, ch.headline, ch.explanation);
  return jsonb_build_object('outcome', 'submitted') || editorial.own_change_json(p_id);
end;
$$;

-- Takes back a change that waits, with what editors have saved in it (FR2.3). Outcomes: taken_back, also when it already was;
-- state_changed when it does not wait any more; terms_required; not_found.
create function public.contributor_take_back_change(p_contributor uuid, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  locked record;
  r editorial.change_records;
begin
  select * into locked from editorial.lock_own_change(p_contributor, p_id);
  if locked.refusal is not null then
    return locked.refusal;
  end if;
  r := editorial.newest_change_record(p_id);
  if (locked.change).state = 'waiting' then
    perform editorial.hand_back_change(p_id, 'taken_back', p_contributor, null);
  elsif ((locked.change).state = 'draft' and r.kind = 'taken_back' and r.actor = p_contributor) is not true then
    return jsonb_build_object('outcome', 'state_changed') || editorial.own_change_json(p_id);
  end if;
  return jsonb_build_object('outcome', 'taken_back') || editorial.own_change_json(p_id);
end;
$$;

-- Deletes a change that does not wait (FR1.5), also when the text has been taken down (FR4.4). Outcomes: deleted, also when it
-- is already gone; conflict; state_changed when it waits; terms_required; not_found.
create function public.contributor_delete_change(p_contributor uuid, p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  locked record;
  ch editorial.text_changes;
begin
  select * into locked from editorial.lock_own_change(p_contributor, p_id);
  if locked.refusal is not null then
    return locked.refusal;
  end if;
  ch := locked.change;
  if ch.state = 'waiting' then
    return jsonb_build_object('outcome', 'state_changed') || editorial.own_change_json(p_id);
  end if;
  if ch.text_id is not null then
    if p_revision is distinct from ch.revision then
      return jsonb_build_object('outcome', 'conflict', 'changed_at', ch.saved_at);
    end if;
    perform editorial.drop_change(p_id);
  end if;
  return jsonb_build_object('outcome', 'deleted');
end;
$$;

-- What the tool calls: the editors' decision (FR3) -------------------------------------------------------------

-- One change that waits, beside what readers see now (FR3.2). Outcomes:
--   done
--   state_changed  it does not wait any more, with what happened last. Never what is in it (FR1.6).
--   not_found      no change to that text has ever been submitted
create function public.editorial_change(p_id uuid)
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
      select jsonb_build_object(
        'outcome', case when ch.state = 'waiting' then 'done' else 'state_changed' end,
        'contributor_name', editorial.writer_name(c, w.contributor_id),
        'record', editorial.change_record_json(editorial.newest_change_record(t.id), true)
      ) || case when ch.state is distinct from 'waiting' then '{}' else jsonb_build_object(
        'article_revision', w.revision,
        -- What editors have saved in the article and not published, which a published change replaces (FR4.3).
        'has_changes', editorial.has_changes(w, p),
        'published', editorial.seen_by_readers(p),
        'change', editorial.change_json(ch, p),
        'submitted_at', (select max(r.at) from editorial.change_records r where r.text_id = t.id and r.kind = 'submitted'),
        'records', editorial.change_records_json(t.id, true)
      ) end
      from editorial.contributor_texts t
      join editorial.contributors c on c.id = t.contributor_id
      join editorial.articles w on w.id = t.id
      join public.articles p on p.id = t.id
      left join editorial.text_changes ch on ch.text_id = t.id
      where t.id = p_id and exists (select 1 from editorial.change_records r where r.text_id = t.id)
    ),
    jsonb_build_object('outcome', 'not_found')
  );
end;
$$;

-- The first step of every function where an editor decides about a change: the locks, and whether it still waits. A refusal is
-- the whole answer.
create function editorial.lock_waiting_change(
  p_id uuid, out refusal jsonb, out article editorial.articles, out shown public.articles, out change editorial.text_changes
)
language plpgsql
set search_path = ''
as $$
begin
  article := editorial.lock_article(p_id);
  perform 1 from editorial.contributor_texts where id = p_id for update;
  perform 1 from editorial.contributors where id = article.from_contributor for update;
  select * into change from editorial.text_changes where text_id = p_id for update;
  if article.id is null or change.state is distinct from 'waiting' then
    refusal := public.editorial_change(p_id);
    return;
  end if;
  select * into shown from public.articles where id = p_id;
end;
$$;

-- Alters a change that waits (FR3.3). Outcomes: saved with the same answer as editorial_change, problems, conflict, and the
-- refusals of editorial_change.
create function public.editorial_save_change(p_id uuid, p_revision integer, p_content jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  locked record;
  ch editorial.text_changes;
  n editorial.text_changes := editorial.change_from(p_content - 'explanation');
  v_problems jsonb := editorial.change_too_long(n);
begin
  perform editorial.require_editor();
  select * into locked from editorial.lock_waiting_change(p_id);
  if locked.refusal is not null then
    return locked.refusal;
  end if;
  -- As in editorial.save_article.
  if n.headline is null then
    v_problems := v_problems || jsonb_build_object('field', 'headline', 'reason', 'missing', 'detail', null);
  end if;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;
  ch := locked.change;
  if editorial.changeable(to_jsonb(ch)) <> editorial.changeable(to_jsonb(n)) then
    if p_revision is distinct from ch.revision then
      return jsonb_build_object('outcome', 'conflict', 'changed_at', ch.saved_at);
    end if;
    update editorial.text_changes set
      headline = n.headline,
      standfirst = n.standfirst,
      body = n.body,
      lead_image_url = n.lead_image_url,
      lead_image_alt = n.lead_image_alt,
      lead_image_credit = n.lead_image_credit,
      revision = revision + 1,
      saved_at = now()
    where text_id = p_id;
  end if;
  return public.editorial_change(p_id) || jsonb_build_object('outcome', 'saved');
end;
$$;

-- Sends a change back with a comment (FR3.6). The published text stays as it is. Outcomes: done, also when the same editor has
-- already returned it with the same words; comment_missing, also for one that is too long; conflict; and the refusals of
-- editorial_change.
create function public.editorial_return_change(p_id uuid, p_revision integer, p_comment text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_comment text := btrim(replace(replace(p_comment, E'\r\n', E'\n'), E'\r', E'\n'), E' \t\n');
  locked record;
  r editorial.change_records;
begin
  if editorial.is_blank(v_comment) or char_length(v_comment) > 2000 then
    return jsonb_build_object('outcome', 'comment_missing');
  end if;
  select * into locked from editorial.lock_waiting_change(p_id);
  if locked.refusal is not null then
    r := editorial.newest_change_record(p_id);
    if (r.kind, r.actor, r.comment) is not distinct from ('returned', v_editor, v_comment) then
      return jsonb_build_object('outcome', 'done');
    end if;
    return locked.refusal;
  end if;
  if p_revision is distinct from (locked.change).revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', (locked.change).saved_at);
  end if;
  perform editorial.hand_back_change(p_id, 'returned', v_editor, v_comment);
  return jsonb_build_object('outcome', 'done');
end;
$$;

-- Publishes a change, with its correction if readers need one: both or neither (FR3.4, FR3.5). p_correct is the answer to that
-- question and has no default. p_article_revision is the article that the editor saw beside the change, and p_replace says that
-- what editors have saved in it and not published may go. Outcomes:
--   done
--   no_answer    p_correct is null
--   problems     the same as stop an editor's own publication, or the correction's what_changed or why is missing or too long
--   conflict     the change, or the article, is not the one that the editor saw
--   has_changes  editors have changes that are not published, and p_replace is not true (FR4.3)
--   unchanged    readers already see exactly this
--   and the refusals of editorial_change
create function public.editorial_publish_change(
  p_id uuid, p_revision integer, p_article_revision integer, p_correct boolean, p_what_changed text, p_why text,
  p_replace boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  locked record;
  w editorial.articles;
  p public.articles;
  ch editorial.text_changes;
  v_problems jsonb;
begin
  select * into locked from editorial.lock_waiting_change(p_id);
  if locked.refusal is not null then
    return locked.refusal;
  end if;
  w := locked.article;
  p := locked.shown;
  ch := locked.change;
  if editorial.state_of(p) <> 'published' then
    raise exception 'A change waits for a text that is not public: %', p_id using errcode = '22023';
  end if;
  if p_correct is null then
    return jsonb_build_object('outcome', 'no_answer');
  end if;
  if p_revision is distinct from ch.revision or p_article_revision is distinct from w.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', coalesce(
      case when p_revision is distinct from ch.revision then ch.saved_at end,
      (select change.changed_at from editorial.last_change(w) as change)));
  end if;
  if editorial.changeable(to_jsonb(ch)) = editorial.changeable(to_jsonb(p)) then
    return jsonb_build_object('outcome', 'unchanged');
  end if;
  if editorial.has_changes(w, p) and p_replace is not true then
    return jsonb_build_object('outcome', 'has_changes');
  end if;

  -- What readers see, with the change laid over it. Everything else that editors decide stays as it is in public.
  w := jsonb_populate_record(w, editorial.content_of(to_jsonb(p)) || editorial.changeable(to_jsonb(ch)));
  if w.lead_image_url is distinct from p.lead_image_url then
    w.lead_image_source_url := null;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('field', field, 'reason',
    case when editorial.is_blank(value) then 'missing' else 'too_long' end, 'detail', null)), '[]')
  into v_problems
  from (values ('what_changed', p_what_changed), ('why', p_why)) as correction (field, value)
  where p_correct and (editorial.is_blank(value) or char_length(btrim(value, E' \t\r\n')) > 2000);
  v_problems := editorial.publish_problems(w) || v_problems;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  update editorial.articles set
    slug = w.slug,
    language = w.language,
    headline = w.headline,
    standfirst = w.standfirst,
    body = w.body,
    format = w.format,
    sections = w.sections,
    coverage_area = w.coverage_area,
    topic = w.topic,
    contributor_id = w.contributor_id,
    paired_article_id = w.paired_article_id,
    lead_image_url = w.lead_image_url,
    lead_image_alt = w.lead_image_alt,
    lead_image_credit = w.lead_image_credit,
    lead_image_source_url = w.lead_image_source_url,
    revision = revision + 1,
    saved_by = v_editor,
    saved_at = now()
  where id = p_id;
  perform editorial.release(w, p.published_at);
  select * into p from public.articles where id = p_id;
  insert into editorial.article_events (article_id, action, actor, publish_at, content)
  values (p_id, 'changes_published', v_editor, p.published_at, editorial.published_copy(p));
  -- As when an editor's own changes are published (public.editorial_publish).
  update editorial.contributor_texts set
    headline = p.headline,
    standfirst = p.standfirst,
    body = p.body,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    language = p.language,
    revision = revision + 1
  where id = p_id;
  if p_correct then
    insert into editorial.article_corrections (article_id, what_changed, why, published_by)
    values (p_id, editorial.correction_text(p_what_changed), editorial.correction_text(p_why), v_editor);
  end if;
  perform editorial.drop_change(p_id);
  insert into editorial.change_records (text_id, kind, actor, headline) values (p_id, 'published', v_editor, p.headline);
  return jsonb_build_object('outcome', 'done');
end;
$$;

comment on function public.contributor_change(uuid) is 'A contributor''s own text with its change, and what readers see now (FR1.1, FR5.3).';
comment on function public.editorial_change(uuid) is 'A change that waits for a decision, beside what readers see now (FR3.2).';
comment on function public.editorial_publish_change(uuid, integer, integer, boolean, text, text, boolean) is 'Publishes a contributor''s change and its correction in one step (FR3.4, FR3.5).';

-- The queue of e-mails (FR5.1, FR5.2) ------------------------------------------------------------------------------

alter table editorial.outgoing_mail
  drop constraint outgoing_mail_kind_check,
  add constraint outgoing_mail_kind_check check (kind in (
    'submitted', 'returned', 'declined', 'published', 'time_set', 'time_changed', 'not_published',
    'change_submitted', 'change_returned', 'change_published')),
  drop constraint outgoing_mail_personal_check,
  add constraint outgoing_mail_personal_check check (
    case when sent_at is null and given_up_at is null then
      recipient is not null and headline is not null
        and (contributor_name is not null) = (kind in ('submitted', 'change_submitted'))
        and (article_address is not null) = (kind in ('published', 'change_published'))
        and (publish_at is not null or kind not in ('time_set', 'time_changed'))
    else num_nonnulls(recipient, headline, contributor_name, article_address) = 0 end);

comment on column editorial.outgoing_mail.record_id is 'The review record that it tells of. Empty for an e-mail about a change, and when the text is deleted.';

-- At most one about the text and one about its change wait at a time: neither makes the other untrue.
drop index editorial.outgoing_mail_waiting_idx;
create unique index outgoing_mail_waiting_idx on editorial.outgoing_mail (text_id, starts_with(kind, 'change_'))
  where sent_at is null and given_up_at is null;

-- As editorial.queue_mail, for changes. A new record means that an older e-mail about the change is no longer true.
create function editorial.queue_change_mail()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to_us boolean := new.kind = 'submitted';
  c editorial.contributors;
begin
  perform editorial.finish_mail(m.id, false)
  from editorial.outgoing_mail m
  where m.text_id = new.text_id and starts_with(m.kind, 'change_');

  select owner.* into c
  from editorial.contributor_texts t
  join editorial.contributors owner on owner.id = t.contributor_id
  where t.id = new.text_id;
  if new.kind not in ('submitted', 'returned', 'published') or (not v_to_us and c.removed_at is not null) then
    return null;
  end if;

  insert into editorial.outgoing_mail (
    text_id, contributor_id, kind, language, recipient, headline, contributor_name, article_address
  )
  values (
    new.text_id, c.id, 'change_' || new.kind,
    case when v_to_us then 'sv' else c.message_language end,
    -- Torgny's mailbox, as in editorial.queue_mail.
    case when v_to_us then 'torgny-magasin@auctum.se' else c.email end,
    new.headline,
    case when v_to_us then c.name end,
    case when new.kind = 'published' then (select '/articles/' || p.slug from public.articles p where p.id = new.text_id) end
  );
  perform editorial.start_mail('send');
  return null;
end;
$$;

create trigger change_records_mail
  after insert on editorial.change_records
  for each row execute function editorial.queue_change_mail();

comment on function editorial.queue_change_mail() is 'Puts the e-mail about what happened to a change in the queue, in the same step as the record (FR5.1).';

-- Existing functions: changes beside texts -----------------------------------------------------------------------------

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

-- An e-mail about the text leaves one about its change, unless the text is no longer public.
select pg_temp.change('editorial.queue_mail()', $w$where m.text_id = new.text_id;$w$,
  $w$where m.text_id = new.text_id
    and (not starts_with(m.kind, 'change_') or new.kind in ('taken_down', 'time_cancelled'));$w$);

-- A submitted change counts as a submitted text in every limit (FR5.2), and is the other kind that goes to Torgny.
select pg_temp.change('public.mail_next()', words, new_words)
from (values
  ($w$o.kind <> 'submitted'$w$, $w$o.kind not in ('submitted', 'change_submitted')$w$),
  ($w$o.kind = 'submitted'$w$, $w$o.kind in ('submitted', 'change_submitted')$w$),
  ($w$other.kind = 'submitted'$w$, $w$other.kind in ('submitted', 'change_submitted')$w$)
) as changed (words, new_words);

-- The contributor sees whether there is a change, and when editors last changed what readers see (FR5.3, FR5.4).
select pg_temp.change('editorial.contributor_text_json(editorial.contributor_texts)',
  $w$    'take_down_unseen', p_text.take_down_unseen,
$w$, $w$    'take_down_unseen', p_text.take_down_unseen,
    'change', editorial.change_summary(p_text.id),
    'changed_by_editors_at', case when p_text.state = 'accepted' then editorial.changed_by_editors_at(p) end,
$w$);

-- Changes that wait, the oldest first, in a list of their own. "count" is still only the texts, which an open tool shows (C1).
select pg_temp.change('public.editorial_waiting()', $w$      'count', count(*),
$w$, $w$      'count', count(*),
      'changes', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', ch.text_id,
              'contributor_name', owner.name,
              'headline', ch.headline,
              'language', p.language,
              'submitted_at', sent.at,
              'submitted_before', sent.times > 1
            )
            order by sent.at, ch.text_id
          ),
          '[]')
        from editorial.text_changes ch
        join editorial.contributor_texts own on own.id = ch.text_id
        join editorial.contributors owner on owner.id = own.contributor_id
        join public.articles p on p.id = ch.text_id
        -- Since the last change that was published: an earlier one is another change.
        cross join lateral (
          select max(r.at) as at, count(*) as times
          from editorial.change_records r
          where r.text_id = ch.text_id and r.kind = 'submitted' and r.id > coalesce((
            select max(done.id) from editorial.change_records done
            where done.text_id = ch.text_id and done.kind = 'published'), 0)
        ) as sent
        where ch.state = 'waiting'
      ),
$w$);

select pg_temp.change('editorial.any_article_json(uuid)', $w$'records', editorial.records_json(t.id)$w$,
  $w$'records', editorial.records_json(t.id),
      'changes', editorial.change_records_json(t.id, true)$w$);
select pg_temp.change('public.editorial_records(uuid)', $w$'records', editorial.records_json(t.id)$w$,
  $w$'records', editorial.records_json(t.id),
        'changes', editorial.change_records_json(t.id, true)$w$);

-- A text that is taken down or archived has no change that waits (FR4.4). The contributor keeps it.
select pg_temp.change('editorial.take_down(editorial.articles, uuid)', $w$  insert into editorial.review_records$w$,
  $w$  perform editorial.hand_back_change(p.id, 'closed', p_editor, null);
  insert into editorial.review_records$w$);

-- Removing access takes back changes that wait (FR4.5).
select pg_temp.change('editorial.remove_access(uuid, uuid, timestamp with time zone)', words, new_words)
from (values
  ($w$  perform editorial.finish_mail(m.id, false)
$w$, $w$  perform editorial.hand_back_change(ch.text_id, 'taken_back', p_editor, null)
  from editorial.text_changes ch
  join editorial.contributor_texts t on t.id = ch.text_id
  where t.contributor_id = p_contributor and ch.state = 'waiting';
  perform editorial.finish_mail(m.id, false)
$w$),
  ($w$m.kind <> 'submitted'$w$, $w$m.kind not in ('submitted', 'change_submitted')$w$)
) as changed (words, new_words);

select pg_temp.change('public.editorial_removal_preview(uuid)', $w$      'terms_accepted',$w$,
  $w$      -- Deleted on delete_on, whether they wait or not. The published texts stay.
      'changes', (
        select count(*)
        from editorial.text_changes ch
        join editorial.contributor_texts own on own.id = ch.text_id
        where own.contributor_id = c.id
      ),
      'terms_accepted',$w$);

-- The nights (FR4.5): a change goes when the unpublished texts go (leaving BR3.2). Looked at again with the locks, since the
-- access may have been given back meanwhile.
create function editorial.clean_change(p_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  t editorial.contributor_texts;
begin
  perform 1 from editorial.articles where id = p_id for update;
  select * into t from editorial.contributor_texts where id = p_id for update;
  perform 1 from editorial.contributors where id = t.contributor_id for update;
  if not exists (
    select 1 from editorial.contributors c
    where c.id = t.contributor_id and editorial.texts_end(c.removed_at) <= now()
  ) or not exists (select 1 from editorial.text_changes where text_id = p_id) then
    return false;
  end if;
  perform editorial.drop_change(p_id);
  return true;
end;
$$;

select pg_temp.change('editorial.clean_one(text, uuid)', $w$    when 'person' then$w$,
  $w$    when 'change' then return editorial.clean_change(p_id);
    when 'person' then$w$);

-- After the texts: one that is deleted takes its change along.
select pg_temp.change('editorial.due(text, timestamp with time zone)', $w$    union all
    select 'person', c.id,$w$, $w$    union all
    select 'change', ch.text_id, 3, c.removed_at
    from editorial.text_changes ch
    join editorial.contributor_texts t on t.id = ch.text_id
    join editorial.contributors c on c.id = t.contributor_id
    where p_step = 'texts' and editorial.texts_end(c.removed_at) <= p_at
    union all
    select 'person', c.id,$w$);

-- A person's data goes with everything they have written to the editors about a change.
select pg_temp.change('editorial.erase_person(uuid)', $w$  delete from editorial.review_records r
$w$, $w$  perform editorial.drop_change(t.id) from editorial.contributor_texts t where t.contributor_id = p_id;
  delete from editorial.change_records r
  using editorial.contributor_texts t
  where t.id = r.text_id and t.contributor_id = p_id;
  delete from editorial.review_records r
$w$);

-- Pictures (FR1.3, NFR6) -------------------------------------------------------------------------------------

-- A change that is being written can have new pictures, within the limits of its text.
select pg_temp.change('editorial.picture_room(editorial.contributors, uuid)',
  $w$when t.state not in ('draft', 'returned') then 'state_changed'$w$,
  $w$when t.state not in ('draft', 'returned') and not exists (
      select 1
      from editorial.text_changes ch
      join public.articles p on p.id = ch.text_id
      where ch.text_id = t.id and ch.state <> 'waiting' and editorial.state_of(p) = 'published'
    ) then 'state_changed'$w$);

-- Editors can open a change's pictures only while it waits. Readers never can: public_picture looks in the public row alone.
select pg_temp.change('editorial.may_open_picture(text)', $w$      union all
      select editorial.pictures_in(p.body, p.lead_image_url) from public.articles p where p.id = w.id
$w$, $w$      union all
      select editorial.pictures_in(p.body, p.lead_image_url) from public.articles p where p.id = w.id
      union all
      select editorial.pictures_in(ch.body, ch.lead_image_url)
      from editorial.text_changes ch
      where ch.text_id = w.id and ch.state = 'waiting'
$w$);

select pg_temp.change('editorial.image_is_used(text, uuid)',
  $w$    or exists (select 1 from public.contributors c$w$,
  $w$    or exists (
      select 1 from editorial.text_changes ch
      where ch.text_id is distinct from p_except and strpos(to_jsonb(ch)::text, p_name) > 0
    )
    or exists (select 1 from public.contributors c$w$);

select pg_temp.change('editorial.list_unused_images(uuid, uuid)',
  $w$      select to_jsonb(t)::text from editorial.contributor_texts t where t.id = p_article
$w$, $w$      select to_jsonb(t)::text from editorial.contributor_texts t where t.id = p_article
      union all
      select to_jsonb(ch)::text from editorial.text_changes ch where ch.text_id = p_article
$w$);

select pg_temp.change('public.pictures_to_delete()', $w$            and not exists (
              select 1 from editorial.articles w
$w$, $w$            and not exists (
              select 1 from editorial.text_changes ch
              where ch.text_id::text = part.text_id and strpos(to_jsonb(ch)::text, part.file) > 0
            )
            and not exists (
              select 1 from editorial.articles w
$w$);

drop function pg_temp.change(regprocedure, text, text);

-- Who may call what ------------------------------------------------------------------------------------------

-- Functions that are replaced keep their rights. Those that are new get none by themselves.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.contributor_change(uuid),
  public.contributor_save_change(uuid, uuid, integer, jsonb),
  public.contributor_submit_change(uuid, uuid, integer),
  public.contributor_take_back_change(uuid, uuid),
  public.contributor_delete_change(uuid, uuid, integer),
  public.editorial_change(uuid),
  public.editorial_save_change(uuid, integer, jsonb),
  public.editorial_return_change(uuid, integer, text),
  public.editorial_publish_change(uuid, integer, integer, boolean, text, text, boolean)
from public, anon;

grant execute on function
  public.contributor_change(uuid),
  public.contributor_save_change(uuid, uuid, integer, jsonb),
  public.contributor_submit_change(uuid, uuid, integer),
  public.contributor_take_back_change(uuid, uuid),
  public.contributor_delete_change(uuid, uuid, integer),
  public.editorial_change(uuid),
  public.editorial_save_change(uuid, integer, jsonb),
  public.editorial_return_change(uuid, integer, text),
  public.editorial_publish_change(uuid, integer, integer, boolean, text, text, boolean)
to authenticated;
