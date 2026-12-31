-- Editors decide about contributors' texts (US-0201, the third part): they change a submitted text, publish it
-- or set a time, return it or decline it, and the contributor can take it back until then. A contributor's
-- profile becomes public together with their first text. Ids such as "decisions BR2.4" are those of this
-- part's rules, "writing BR2.4" those of 20261231090000_contributor_writing.sql, and "entry BR1.2" those of
-- 20261231100000_contributor_entry.sql.
--
-- How it fits together:
--   * A text has two copies with one id: the contributor's in editorial.contributor_texts and the editors' in
--     editorial.articles. Only the one who holds the text can change it (held_by), and it is copied when it
--     changes hands. A declined one is held by nobody: the contributor's copy only refuses changes.
--   * Three questions are asked about an article, and each has a function: do editors hold it (is_open), is it
--     in the ordinary list (is_listed), and is it Torgny's own (is_own).
--   * There is one way to publish. When it is a contributor's text that is published, it is also accepted.
--   * public.contributors.visible_from says from when readers can see a profile. Empty means hidden.
--
-- Below the functions, triggers check every write to a contributor's article, whoever makes it.
--
-- Locks are taken in the order that 20261231090000_contributor_writing.sql has, with two more: the public row of
-- an article together with the article, and a profile after its contributor. Somebody who has waited for the
-- article looks at it again, and says what was done meanwhile instead of that it does not exist.
--
-- Two kinds of older functions change. Those with new steps get a new version or a wrapper here. Those where
-- only one word changes are changed in place, at "Existing functions: another question".

-- Tables -------------------------------------------------------------------------------

alter table editorial.contributor_texts
  add column changed_by_editor boolean not null default false;

comment on column editorial.contributor_texts.changed_by_editor is 'Whether an editor''s saved changes came with the text when it last came back (decisions BR1.2).';

create index contributor_texts_state_idx on editorial.contributor_texts (state);

alter table editorial.review_records
  drop constraint review_records_kind_check,
  add constraint review_records_kind_check
    check (kind in ('submitted', 'taken_back', 'returned', 'declined', 'accepted', 'time_changed')),
  add column headline text,
  add column comment text,
  add column publish_at timestamptz,
  add constraint review_records_comment_check
    check ((kind in ('returned', 'declined')) = (comment is not null)
      and (comment is null or (btrim(comment) <> '' and char_length(comment) <= 2000))),
  add constraint review_records_publish_at_check
    check ((kind in ('accepted', 'time_changed')) = (publish_at is not null));

update editorial.review_records r set headline = coalesce(t.headline, '')
from editorial.contributor_texts t
where t.id = r.text_id;
alter table editorial.review_records alter column headline set not null;

comment on column editorial.review_records.headline is 'As it was then, so that a list can show it when the text cannot be opened (decisions BR3.3).';
comment on column editorial.review_records.publish_at is 'When the text becomes or became public.';

-- The newest record is the last one that was added. Its time is when the call began, which may be before that of
-- a call it waited for, so the time alone does not say it.
create index review_records_newest_idx on editorial.review_records (text_id, id desc);
create index review_records_left_idx on editorial.review_records (at desc, id desc)
  where kind in ('returned', 'declined', 'taken_back');

alter table editorial.articles add column accepted_at timestamptz;

comment on column editorial.articles.accepted_at is 'The first time a contributor''s article was published or given a time. Until then it is not among the editors'' articles (decisions BR3.4).';

create index articles_from_contributor_idx on editorial.articles (from_contributor) where from_contributor is not null;

alter table editorial.contributors
  add column profile_id uuid unique references public.contributors (id);

comment on column editorial.contributors.profile_id is 'The public profile, which is the byline of the person''s texts (decisions BR4.4).';

-- The default makes everybody who exists visible, and everybody who is added in the ordinary way (decisions BR4.2).
alter table public.contributors add column visible_from timestamptz default now();

comment on column public.contributors.visible_from is 'From when readers can see the profile. Empty means hidden (decisions BR4.1).';

drop policy contributors_public_read on public.contributors;
create policy contributors_public_read
  on public.contributors
  for select
  to anon, authenticated
  using (visible_from <= now());

-- The form for a profile compares when it was last changed. Another time to become visible is no change of the
-- profile, so an editor who has the form open gets no conflict.
drop trigger contributors_set_updated_at on public.contributors;
create trigger contributors_set_updated_at
  before update on public.contributors
  for each row
  when (new.visible_from is not distinct from old.visible_from)
  execute function public.set_updated_at();

-- Helpers: the three questions ------------------------------------------------------------------------------

-- Whether editors hold an article: their own, one that waits, or one that is accepted. False also when there is
-- none. Asked by what reads and changes an article.
create or replace function editorial.is_open(p_article editorial.articles)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_article.id is not null and p_article.held_by = 'editors';
$$;

-- Whether an article is in the ordinary list: the editors' own, or an accepted one (decisions BR3.4). Asked by
-- the list and everything else where an editor chooses among articles, and by what only makes sense for an
-- article that has been released: corrections, reports and translations.
create function editorial.is_listed(p_article editorial.articles)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select editorial.is_open(p_article) and (p_article.from_contributor is null or p_article.accepted_at is not null);
$$;

-- Whether an article is Torgny's own. Asked by what is about analyses: a contributor's text is one person's own,
-- and is never built on one.
create function editorial.is_own(p_article editorial.articles)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_article.id is not null and p_article.from_contributor is null;
$$;

-- Helpers: records ------------------------------------------------------------------------------------------

-- What happened last to a text, or a row of nulls.
create function editorial.newest_record(p_text uuid)
returns editorial.review_records
language sql
stable
set search_path = ''
as $$
  select r from editorial.review_records r where r.text_id = p_text order by r.id desc limit 1;
$$;

-- A record as an editor gets it. "own" is whether it is the editor's own decision, so that a page whose answer was
-- lost can tell it from somebody else's.
create function editorial.record_json(p_record editorial.review_records)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case when p_record.id is not null then jsonb_build_object(
    'id', p_record.id,
    'kind', p_record.kind,
    'at', p_record.at,
    'by', case
      when p_record.kind in ('submitted', 'taken_back') then
        (select c.name from editorial.contributors c where c.id = p_record.actor)
      else (select e.name from editorial.editors e where e.user_id = p_record.actor)
    end,
    'own', p_record.actor = (select auth.uid()),
    'comment', p_record.comment,
    'publish_at', p_record.publish_at
  ) end;
$$;

-- Every record of a text, the oldest first, for editors.
create function editorial.records_json(p_text uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(editorial.record_json(r) order by r.id), '[]')
  from editorial.review_records r
  where r.text_id = p_text;
$$;

-- The answer when an article cannot be used: state_changed with what happened last when it is a contributor's that
-- is not in the ordinary list, and not_found for everything else (decisions BR1.3).
create function editorial.not_there(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    (
      select jsonb_build_object(
        'outcome', 'state_changed', 'record', editorial.record_json(editorial.newest_record(w.id)))
      from editorial.articles w
      where w.id = p_id and w.from_contributor is not null and not editorial.is_listed(w)
    ),
    jsonb_build_object('outcome', 'not_found')
  );
$$;

-- As before (20261216090000_editor_tool.sql). For a contributor's article also what happened last, since the page
-- can otherwise not tell another editor's decision from another editor's save.
create or replace function editorial.conflict(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('outcome', 'conflict', 'changed_at', change.changed_at, 'changed_by', change.changed_by)
    || case
      when p_working.from_contributor is null then '{}'
      else jsonb_build_object('record', editorial.record_json(editorial.newest_record(p_working.id)))
    end
  from editorial.last_change(p_working) as change;
$$;

-- Helpers: profiles -----------------------------------------------------------------------------------------

create function editorial.is_hidden_profile(p_profile uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.contributors c where c.id = p_profile and (c.visible_from <= now()) is not true);
$$;

-- Torgny's own profiles, which are nobody's (decisions BR4.4).
create function editorial.is_desk(p_profile public.contributors)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_profile.slug in ('torgnys-redaktion', 'torgny-eu-monitor');
$$;

-- Works out from when readers can see a contributor's profile: the earliest among their texts that are public or
-- have a time, and never when there are none (decisions BR4.3). A time that has passed is never changed.
create function editorial.set_visible_from(p_contributor uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_profile uuid;
  v_first timestamptz;
begin
  -- For itself alone, so that two texts that are released at the same moment see each other's time.
  select profile_id into v_profile from editorial.contributors where id = p_contributor for update;
  select min(p.published_at) into v_first
  from editorial.articles w
  join public.articles p on p.id = w.id
  where w.from_contributor = p_contributor and p.status = 'published';
  update public.contributors set visible_from = v_first
  where id = v_profile and (visible_from <= now()) is not true and visible_from is distinct from v_first;
end;
$$;

-- In a trigger, so that no function can forget it, also not one that is written later.
create function editorial.public_article_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid;
begin
  select from_contributor into v_contributor from editorial.articles where id = new.id;
  if v_contributor is not null then
    perform editorial.set_visible_from(v_contributor);
  end if;
  return null;
end;
$$;

create trigger public_articles_profile_time
  after insert or update on public.articles
  for each row execute function editorial.public_article_changed();

-- The protection in the database -------------------------------------------------------------------------------

-- Checks every write to a contributor's article, whoever makes it, so that a function with a fault in it cannot do
-- what no function may. It replaces the first slice's, which refused everything (writing BR6.3).
--   * Whose it is and its label never change, and no article becomes a contributor's afterwards.
--   * The byline is empty or the contributor's own profile.
--   * While the contributor holds it, nothing else changes but in the write that hands it to the editors, and
--     nothing is published. The byline may still be set, which connecting a profile does.
--   * The other side of a pair can always be emptied: the database does that itself when that one is deleted.
--   * It is not deleted, never linked to an analysis, and marked as a translation only when it is accepted.
create or replace function editorial.refuse_contributor_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_from uuid;
  v_held_by text;
  v_refused boolean := false;
begin
  if tg_table_name = 'articles' then
    v_id := case when tg_op = 'DELETE' then old.id else new.id end;
  end if;

  if tg_table_schema = 'editorial' and tg_table_name = 'articles' then
    v_from := case when tg_op = 'INSERT' then new.from_contributor else old.from_contributor end;
    if tg_op = 'UPDATE' then
      v_refused := new.from_contributor is distinct from old.from_contributor
        or (v_from is not null and new.origin <> old.origin)
        or (v_from is not null and old.held_by = 'contributor' and new.held_by = 'contributor' and (
          to_jsonb(new) - '{contributor_id,paired_article_id}'::text[]
            is distinct from to_jsonb(old) - '{contributor_id,paired_article_id}'::text[]
          or (new.paired_article_id is not null and new.paired_article_id is distinct from old.paired_article_id)));
    elsif tg_op = 'DELETE' then
      v_refused := v_from is not null;
    end if;
  elsif tg_table_name = 'articles' then
    select from_contributor, held_by into v_from, v_held_by from editorial.articles where id = v_id;
    if v_from is null then
      v_refused := false;
    elsif tg_op = 'DELETE' then
      v_refused := true;
    elsif tg_op = 'UPDATE' and new.paired_article_id is null
      and editorial.content_of(to_jsonb(new)) - 'paired_article_id' = editorial.content_of(to_jsonb(old)) - 'paired_article_id'
      and (new.status, new.published_at) is not distinct from (old.status, old.published_at) then
      return new;
    else
      v_refused := v_held_by <> 'editors' or new.origin <> 'contributor';
    end if;
  elsif tg_table_name = 'article_translations' then
    select w.id into v_id
    from editorial.articles w
    where w.id in (new.translation_id, new.original_id) and not editorial.is_listed(w);
    v_refused := v_id is not null;
  else
    v_id := new.article_id;
    v_refused := exists (select 1 from editorial.articles where id = v_id and from_contributor is not null);
  end if;

  -- On its own, since the other tables have no byline.
  if tg_table_name = 'articles' and v_from is not null and not v_refused and tg_op <> 'DELETE' then
    v_refused := new.contributor_id is not null and not exists (
      select 1 from editorial.contributors c where c.id = v_from and c.profile_id = new.contributor_id);
  end if;
  if v_refused then
    raise exception 'A contributor''s article cannot be changed like this: %', v_id using errcode = '22023';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

comment on function editorial.refuse_contributor_change() is 'Refuses what nobody may do with a contributor''s article (decisions NFR1.32).';

drop trigger articles_contributor_guard on editorial.articles;
create trigger articles_contributor_guard
  before insert or update or delete on editorial.articles
  for each row execute function editorial.refuse_contributor_change();

drop trigger public_articles_contributor_guard on public.articles;
create trigger public_articles_contributor_guard
  before insert or update or delete on public.articles
  for each row execute function editorial.refuse_contributor_change();

-- Helpers: a text that changes hands ------------------------------------------------------------------------------

-- Whether what editors have saved differs from what the contributor wrote (decisions BR1.2).
create function editorial.text_differs(p_text editorial.contributor_texts, p_article editorial.articles)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (p_text.language, p_text.headline, p_text.standfirst, p_text.body, p_text.lead_image_url,
      p_text.lead_image_alt, p_text.lead_image_credit)
    is distinct from (p_article.language, p_article.headline, p_article.standfirst, p_article.body,
      p_article.lead_image_url, p_article.lead_image_alt, p_article.lead_image_credit);
$$;

-- Gives a waiting text back with what editors have saved in it, closes the article and records it, in one step
-- (decisions BR1.2, BR3.1). The caller holds the locks and has looked at the state. p_kind is also the new state,
-- but for a text that is taken back, which is a draft.
create function editorial.hand_back(p_article editorial.articles, p_kind text, p_actor uuid, p_comment text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_revision integer;
begin
  update editorial.contributor_texts t set
    changed_by_editor = editorial.text_differs(t, p_article),
    language = p_article.language,
    headline = p_article.headline,
    standfirst = p_article.standfirst,
    body = p_article.body,
    lead_image_url = p_article.lead_image_url,
    lead_image_alt = p_article.lead_image_alt,
    lead_image_credit = p_article.lead_image_credit,
    state = case p_kind when 'taken_back' then 'draft' else p_kind end,
    revision = t.revision + 1,
    saved_at = now()
  where t.id = p_article.id
  returning t.revision into v_revision;
  update editorial.articles set held_by = 'contributor', revision = revision + 1 where id = p_article.id;
  insert into editorial.review_records (text_id, kind, actor, revision, headline, comment)
  values (p_article.id, p_kind, p_actor, v_revision, p_article.headline, p_comment);
end;
$$;

-- What the tool calls: returning and declining ---------------------------------------------------------------------

-- Both do the same but for the state that the text gets. Outcomes:
--   done             also when it already was done by the same editor with the same comment (decisions BR1.4)
--   comment_missing  the comment is empty, or longer than 2,000 characters (decisions BR2.2)
--   state_changed    the text does not wait any more, with what was done
--   conflict         the text has been changed since it was opened (decisions BR2.3)
--   not_found        there is no such text, or it is Torgny's own article
create function editorial.refuse_text(p_kind text, p_id uuid, p_revision integer, p_comment text)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_comment text := btrim(replace(replace(p_comment, E'\r\n', E'\n'), E'\r', E'\n'), E' \t\n');
  w editorial.articles;
  t editorial.contributor_texts;
  r editorial.review_records;
begin
  if editorial.is_blank(v_comment) or char_length(v_comment) > 2000 then
    return jsonb_build_object('outcome', 'comment_missing');
  end if;
  select * into w from editorial.articles where id = p_id and from_contributor is not null for update;
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  select * into t from editorial.contributor_texts where id = p_id for update;
  perform 1 from editorial.contributors where id = w.from_contributor for update;
  r := editorial.newest_record(p_id);

  if t.state = p_kind and (r.kind, r.actor, r.comment) is not distinct from (p_kind, v_editor, v_comment) then
    return jsonb_build_object('outcome', 'done');
  end if;
  if t.state <> 'waiting' then
    return jsonb_build_object('outcome', 'state_changed', 'record', editorial.record_json(r));
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  perform editorial.hand_back(w, p_kind, v_editor, v_comment);
  return jsonb_build_object('outcome', 'done');
end;
$$;

create function public.editorial_return(p_id uuid, p_revision integer, p_comment text)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select editorial.refuse_text('returned', p_id, p_revision, p_comment);
$$;

create function public.editorial_decline(p_id uuid, p_revision integer, p_comment text)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select editorial.refuse_text('declined', p_id, p_revision, p_comment);
$$;

-- What the tool calls: a contributor's texts ----------------------------------------------------------------------

-- As before (20261231090000_contributor_writing.sql), and what happened last, without who it was
-- (decisions BR3.2). An accepted text is scheduled or published, which only its time says. Nothing says that an
-- editor has changed a text that still waits (decisions NFR1.36).
create or replace function editorial.contributor_text_json(p_text editorial.contributor_texts)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_text.id,
    'revision', p_text.revision,
    'state', case when p_text.state = 'accepted' then editorial.state_of(p) else p_text.state end,
    'saved_at', p_text.saved_at,
    'changed_by_editor', p_text.changed_by_editor and p_text.state in ('draft', 'returned', 'declined'),
    'publish_at', case when p_text.state = 'accepted' then p.published_at end,
    'record', case when r.id is not null then jsonb_build_object(
      'kind', r.kind,
      'at', r.at,
      'comment', case when p_text.state in ('returned', 'declined') then r.comment end,
      'publish_at', r.publish_at
    ) end,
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
  )
  from editorial.newest_record(p_text.id) as r
  left join public.articles p on p.id = p_text.id;
$$;

-- Takes back a text that waits, with what editors have saved in it (decisions BR3.5). Without a revision, since
-- nothing is lost, and without the newest terms, since nothing is given to Torgny. Outcomes:
--   taken_back     with the text. Also when it already was: the answer may have been lost.
--   state_changed  it does not wait, with the text as it is now and what was decided
--   not_found      there is no such text, or it is somebody else's
create function public.contributor_take_back(p_contributor uuid, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
  w editorial.articles;
  t editorial.contributor_texts;
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  select * into w from editorial.articles where id = p_id and from_contributor = v_contributor for update;
  select * into t from editorial.contributor_texts where id = p_id and contributor_id = v_contributor for update;
  perform 1 from editorial.contributors where id = v_contributor for update;
  perform editorial.require_contributor(true);

  if t.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if t.state = 'draft' and (editorial.newest_record(p_id)).kind = 'taken_back' then
    return jsonb_build_object('outcome', 'taken_back', 'text', editorial.contributor_text_json(t));
  end if;
  if t.state <> 'waiting' then
    return jsonb_build_object('outcome', 'state_changed', 'text', editorial.contributor_text_json(t));
  end if;
  perform editorial.hand_back(w, 'taken_back', v_contributor, null);
  select * into t from editorial.contributor_texts where id = p_id;
  return jsonb_build_object('outcome', 'taken_back', 'text', editorial.contributor_text_json(t));
end;
$$;

-- As before (20261231100000_contributor_entry.sql), and also for a returned text. One that has been submitted
-- before goes into the article it has (decisions BR1.5): the content is replaced, and the address, the format, the
-- sections and what else editors have chosen stay. The byline is the person's profile, if there is one
-- (decisions BR4.5). A picture that editors had put in the article is not refused (decisions NFR7.42).
create or replace function public.contributor_submit(p_contributor uuid, p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
  v_profile uuid;
  w editorial.articles;
  t editorial.contributor_texts;
  v_body text;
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
  select * into w from editorial.articles where id = p_id for update;
  select * into t from editorial.contributor_texts where id = p_id for update;
  -- For itself alone, since the profile is read below.
  select profile_id into v_profile from editorial.contributors where id = v_contributor for update;
  perform editorial.require_contributor(true);
  if (select editorial.terms_missing(c) from editorial.contributors c where c.id = v_contributor) then
    return jsonb_build_object('outcome', 'terms_required');
  end if;

  if t.id is null or t.contributor_id <> v_contributor then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if t.state = 'waiting' and t.revision = p_revision then
    return jsonb_build_object('outcome', 'submitted', 'text', editorial.contributor_text_json(t));
  end if;
  if t.state not in ('draft', 'returned') then
    return jsonb_build_object('outcome', 'state_changed', 'text', editorial.contributor_text_json(t));
  end if;
  if p_revision is distinct from t.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', t.saved_at);
  end if;

  -- The text without the pictures that the article already has.
  select coalesce(string_agg(
    case
      when part.found[1] is not null
        and part.found[1] in (
          select known.found[1] from regexp_matches(w.body, '!\[[^\]]*\]\(([^\s)]+)\)', 'g') as known (found)
          union all
          select w.lead_image_url
        ) then ''
      else part.piece
    end, '' order by part.place), '')
  into v_body
  from (
    -- Pieces that each begin with a picture, but for the first one.
    select place, piece, regexp_match(piece, '^!\[[^\]]*\]\(([^\s)]+)\)') as found
    from regexp_split_to_table(t.body, '(?=!\[)') with ordinality as split (piece, place)
  ) as part;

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
    -- No other picture is allowed until contributors can add their own (writing BR5.2). One line says it.
    select 5, 0, 'body', 'image_not_allowed', null where v_body ~ '!\[[^\]]*\]\(' or v_body ~ '(^|\n)\s*!\['
    union all
    select 6, 0, 'lead_image_url', 'image_not_allowed', null
    where t.lead_image_url is not null and t.lead_image_url is distinct from w.lead_image_url
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', detail) order by place, nth), '[]')
  into v_problems
  from problems;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  -- Whatever has the id of a text and is not its article is something else (writing BR5.6). Raised, so that it is
  -- in the database's log.
  if (w.id is not null and w.from_contributor is distinct from v_contributor)
    or (w.id is null and exists (select 1 from public.articles where id = p_id)) then
    raise exception 'An article that is not this text has its id.' using errcode = '22023';
  end if;

  if w.id is not null then
    update editorial.articles set
      language = t.language,
      headline = t.headline,
      standfirst = t.standfirst,
      body = t.body,
      lead_image_url = t.lead_image_url,
      lead_image_alt = t.lead_image_alt,
      lead_image_credit = t.lead_image_credit,
      -- The page it came from belongs to the picture (decisions NFR7.43).
      lead_image_source_url = case when t.lead_image_url = lead_image_url then lead_image_source_url end,
      contributor_id = v_profile,
      held_by = 'editors',
      revision = revision + 1,
      -- No editor's: the last save by one of them is not in it any more.
      saved_by = null,
      saved_at = now()
    where id = p_id;
  else
    v_address := editorial.address_from_headline(t.headline);
    v_free := v_address;
    while editorial.slug_taken(v_free, p_id) loop
      v_number := v_number + 1;
      v_free := v_address || '-' || v_number;
    end loop;
    -- Without a suggestion it is a column: one person's own view (writing BR5.5).
    insert into editorial.articles (
      id, slug, language, headline, standfirst, body, format, sections, origin, contributor_id, lead_image_url,
      lead_image_alt, lead_image_credit, from_contributor
    )
    values (
      t.id, v_free, t.language, t.headline, t.standfirst, t.body, coalesce(t.suggested_format, 'column'),
      case when t.suggested_section is null then '{}' else array[t.suggested_section] end, 'contributor', v_profile,
      t.lead_image_url, t.lead_image_alt, t.lead_image_credit, v_contributor
    );
  end if;
  update editorial.contributor_texts set state = 'waiting', changed_by_editor = false, saved_at = now()
  where id = p_id
  returning * into t;
  insert into editorial.review_records (text_id, kind, actor, revision, headline)
  values (t.id, 'submitted', v_contributor, t.revision, t.headline);
  return jsonb_build_object('outcome', 'submitted', 'text', editorial.contributor_text_json(t));
end;
$$;

-- What the tool calls: Inkommet ------------------------------------------------------------------------------------

-- As before (20261231090000_contributor_writing.sql), and whether a text has been submitted before, and whether the
-- contributor lacks a profile (decisions BR1.6).
create or replace function public.editorial_waiting()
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
            'submitted_at', submitted.at,
            'submitted_before', submitted.times > 1,
            'profile_missing', c.profile_id is null
          )
          order by submitted.at, w.id
        ),
        '[]')
    )
    from editorial.contributor_texts t
    join editorial.articles w on w.id = t.id
    join editorial.contributors c on c.id = w.from_contributor
    cross join lateral (
      select max(r.at) as at, count(*) as times
      from editorial.review_records r
      where r.text_id = t.id and r.kind = 'submitted'
    ) as submitted
    where t.state = 'waiting'
  );
end;
$$;

-- The texts that have left Inkommet without being published in the last 12 months, the newest first, 20 at a time,
-- and never what is in them (decisions BR3.3). The next 20 are asked for with the time and record of the last one.
create function public.editorial_past_submissions(p_before_at timestamptz default null, p_before_id bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    with found as (
      select r.id, r.text_id, r.kind, r.at, r.headline, t.contributor_id
      from editorial.review_records r
      join editorial.contributor_texts t on t.id = r.text_id
      where r.kind in ('returned', 'declined', 'taken_back')
        and r.at > now() - interval '12 months'
        and (p_before_at is null or (r.at, r.id) < (p_before_at, coalesce(p_before_id, 0)))
        and not exists (
          select 1 from editorial.review_records newer where newer.text_id = r.text_id and newer.id > r.id
        )
      order by r.at desc, r.id desc
      limit 21
    ),
    shown as (
      select * from found order by at desc, id desc limit 20
    )
    select jsonb_build_object(
      'texts', coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', s.text_id,
            'record_id', s.id,
            'contributor_name', c.name,
            'headline', s.headline,
            'kind', s.kind,
            'at', s.at
          )
          order by s.at desc, s.id desc
        ),
        '[]'),
      'more', (select count(*) > 20 from found)
    )
    from shown s
    join editorial.contributors c on c.id = s.contributor_id
  );
end;
$$;

-- What has been decided about a text, whoever holds it, and never what is in it (decisions BR3.3). Outcomes: done, or
-- not_found, also for one that has never been submitted.
create function public.editorial_records(p_id uuid)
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
        'outcome', 'done',
        'headline', newest.headline,
        'contributor_name', c.name,
        'state', t.state,
        'records', editorial.records_json(t.id)
      )
      from editorial.contributor_texts t
      join editorial.contributors c on c.id = t.contributor_id
      cross join lateral editorial.newest_record(t.id) as newest
      where t.id = p_id and newest.id is not null
    ),
    jsonb_build_object('outcome', 'not_found')
  );
end;
$$;

-- The page for an article takes its place.
drop function public.editorial_submission(uuid);
drop function editorial.submitted_at(uuid);

-- What the tool calls: an article ------------------------------------------------------------------------------------

-- As before (20261231090000_contributor_writing.sql), and what is known about a contributor's text: whose it is, what
-- was suggested and what has been decided. Empty for Torgny's own (decisions NFR7.40).
create or replace function editorial.article_json(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select editorial.stored_article_json(w.id) || jsonb_build_object('submission', (
    select jsonb_build_object(
      'contributor_id', c.id,
      'contributor_name', c.name,
      'state', t.state,
      'submitted_at', (
        select max(r.at) from editorial.review_records r where r.text_id = t.id and r.kind = 'submitted'
      ),
      'suggested_format', t.suggested_format,
      'suggested_section', t.suggested_section,
      'profile_missing', c.profile_id is null,
      -- Whether anything would go along if the text went back now.
      'changed', t.state = 'waiting' and editorial.text_differs(t, w),
      'records', editorial.records_json(t.id)
    )
    from editorial.contributor_texts t
    join editorial.contributors c on c.id = t.contributor_id
    where t.id = w.id and w.from_contributor is not null
  ))
  from editorial.articles w
  where w.id = p_id and editorial.is_open(w);
$$;

-- As before (20261216090000_editor_tool.sql), but the row is locked whoever holds the article, and looked at after
-- that. With the question in the search itself, somebody who had waited for a return would find nothing.
create or replace function editorial.lock_article(p_id uuid)
returns editorial.articles
language plpgsql
set search_path = ''
as $$
declare
  w editorial.articles;
  p public.articles;
begin
  select * into w from editorial.articles where id = p_id for update;
  if not editorial.is_open(w) then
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

-- The same for what is only done with an article in the ordinary list.
create function editorial.lock_listed_article(p_id uuid)
returns editorial.articles
language plpgsql
set search_path = ''
as $$
declare
  w editorial.articles := editorial.lock_article(p_id);
begin
  if not editorial.is_listed(w) then
    return null;
  end if;
  return w;
end;
$$;

-- As before (20261231090000_contributor_writing.sql), with two more rules:
--   * The byline and the label of a contributor's article are put in here. What the page sends for them is not used
--     and is no error (decisions NFR1.34).
--   * A hidden profile cannot be the byline of any other article (decisions BR4.6).
create or replace function public.editorial_save(p_id uuid, p_revision integer, p_article jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  w editorial.articles;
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
  elsif editorial.is_hidden_profile((p_article ->> 'contributor_id')::uuid) then
    return editorial.hidden_byline();
  end if;
  return editorial.save_article(p_id, p_revision, p_article);
end;
$$;

create function editorial.hidden_byline()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object('outcome', 'problems', 'problems', jsonb_build_array(
    jsonb_build_object('field', 'contributor_id', 'reason', 'hidden', 'detail', null)));
$$;

-- Publishing is unchanged (20261219090000_perspective_drafts.sql). It moves inside, as saving did.
alter function public.editorial_publish(uuid, integer, text, timestamptz) set schema editorial;
alter function editorial.editorial_publish(uuid, integer, text, timestamptz) rename to publish_article;
revoke execute on function editorial.publish_article(uuid, integer, text, timestamptz)
  from anon, authenticated, service_role;
comment on function editorial.publish_article(uuid, integer, text, timestamptz) is 'What public.editorial_publish does with every article.';

-- For p_action see 20261216090000_editor_tool.sql. A contributor's text is also accepted the first time, in the same
-- step, and the contributor gets the version that is published (decisions BR2.7 to BR2.9). When their profile becomes
-- visible is worked out by the trigger on public.articles.
create function public.editorial_publish(
  p_id uuid, p_revision integer, p_action text, p_publish_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  t editorial.contributor_texts;
  p public.articles;
  v_answer jsonb;
begin
  -- Whose an article is never changes, so this finds the row also after waiting for it.
  select * into w from editorial.articles where id = p_id and from_contributor is not null for update;
  if w.id is null then
    if exists (
      select 1 from editorial.articles own where own.id = p_id and editorial.is_hidden_profile(own.contributor_id)
    ) then
      return editorial.hidden_byline();
    end if;
    return editorial.publish_article(p_id, p_revision, p_action, p_publish_at);
  end if;
  if not editorial.is_open(w) then
    return editorial.not_there(p_id);
  end if;
  select * into t from editorial.contributor_texts where id = p_id for update;
  perform 1 from editorial.contributors where id = w.from_contributor for update;

  v_answer := editorial.publish_article(p_id, p_revision, p_action, p_publish_at);
  if v_answer ->> 'outcome' = 'state_changed' then
    return v_answer || jsonb_build_object('record', editorial.record_json(editorial.newest_record(p_id)));
  end if;
  if v_answer ->> 'outcome' <> 'done' then
    return v_answer;
  end if;

  select * into p from public.articles where id = p_id;
  update editorial.articles set accepted_at = coalesce(accepted_at, now()) where id = p_id;
  update editorial.contributor_texts set
    language = p.language,
    headline = p.headline,
    standfirst = p.standfirst,
    body = p.body,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    state = 'accepted',
    changed_by_editor = false,
    revision = revision + 1,
    saved_at = case when p_action = 'update' then saved_at else now() end
  where id = p_id
  returning revision into t.revision;
  -- Changes that are published later are no new decision.
  if p_action <> 'update' then
    insert into editorial.review_records (text_id, kind, actor, revision, headline, publish_at)
    values (p_id, case t.state when 'waiting' then 'accepted' else 'time_changed' end, v_editor, t.revision, p.headline,
      p.published_at);
  end if;
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

-- Existing functions: another question --------------------------------------------------------------------------------

-- Changes a function where only a few words are different, instead of repeating all of it here. It stops the
-- migration when the words are not there, so that nothing is left as it was by mistake.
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

-- A returned text can be saved too, and stays returned until it is submitted.
select pg_temp.change('public.contributor_save(uuid, uuid, integer, jsonb)',
  't.state <> ''draft''', 't.state not in (''draft'', ''returned'')');

-- These ask whether the article is in the ordinary list.
select pg_temp.change(name::regprocedure, 'editorial.is_open(', 'editorial.is_listed(')
from unnest(array[
  'public.editorial_list()', 'public.editorial_translation(uuid)', 'public.editorial_set_translation(uuid, uuid, text)',
  'public.editorial_remove_translation(uuid)', 'editorial.correction_article(uuid)', 'public.editorial_corrections(uuid)'
]) as name;
select pg_temp.change(name::regprocedure, 'editorial.lock_article(', 'editorial.lock_listed_article(')
from unnest(array[
  'public.editorial_discard(uuid, integer)', 'public.editorial_add_report(uuid, text, date)',
  'public.editorial_publish_correction(uuid, text, text, uuid)'
]) as name;

-- These ask whether it is Torgny's own.
select pg_temp.change(name::regprocedure, 'editorial.is_open(', 'editorial.is_own(')
from unnest(array[
  'editorial.analysis_json(editorial.analyses)', 'editorial.analysis_page(uuid)', 'public.editorial_article_analyses(uuid)',
  'public.editorial_link_analysis(uuid, uuid, boolean)', 'public.editorial_handle_withdrawal(uuid, uuid)',
  'public.editorial_review_draft(uuid, text)'
]) as name;

-- Those that change something say what was done with a contributor's text that is not there any more.
select pg_temp.change(name::regprocedure, 'jsonb_build_object(''outcome'', ''not_found'')', 'editorial.not_there(' || argument || ')')
from (values
  ('public.editorial_discard(uuid, integer)', 'p_id'),
  ('public.editorial_add_report(uuid, text, date)', 'p_article'),
  ('public.editorial_publish_correction(uuid, text, text, uuid)', 'p_article'),
  ('public.editorial_set_translation(uuid, uuid, text)', 'p_article'),
  ('public.editorial_remove_translation(uuid)', 'p_article'),
  ('public.editorial_link_analysis(uuid, uuid, boolean)', 'p_article'),
  ('public.editorial_handle_withdrawal(uuid, uuid)', 'p_article'),
  ('public.editorial_review_draft(uuid, text)', 'p_article')
) as changed (name, argument);

-- Taking down, archiving and deleting a contributor's article is not possible until the part of US-0201 that says
-- what then happens to the contributor's copy (decisions BR2.10). It replaces this before anything is released.
select pg_temp.change(name::regprocedure, '  w := editorial.lock_article(p_id);',
  '  if exists (select 1 from editorial.articles where id = p_id and from_contributor is not null) then
    return jsonb_build_object(''outcome'', ''not_yet'');
  end if;
  w := editorial.lock_article(p_id);')
from unnest(array[
  'public.editorial_unpublish(uuid, integer)', 'public.editorial_archive(uuid, integer, text)',
  'public.editorial_restore(uuid, integer, text)', 'public.editorial_delete(uuid, integer, text)'
]) as name;

drop function pg_temp.change(regprocedure, text, text);

-- What the tool calls: profiles ------------------------------------------------------------------------------------

-- As before (20261216090000_editor_tool.sql), and whether readers can see the profile, whose it is, and whether a
-- contributor can get it (decisions NFR7.45).
create or replace function editorial.contributor_json(p_contributor public.contributors)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select to_jsonb(p_contributor) - '{created_at,visible_from}'::text[] || jsonb_build_object(
    'hidden', (p_contributor.visible_from <= now()) is not true,
    'belongs_to', owner.name,
    'free', owner.id is null and not editorial.is_desk(p_contributor)
  )
  from (select 1) as one
  left join editorial.contributors owner on owner.profile_id = p_contributor.id;
$$;

-- As before (20261231090000_contributor_writing.sql), with the person's profile.
create or replace function public.editorial_access()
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
          'was_sent', newest.sent_at is not null,
          'profile_id', c.profile_id
        )
        order by c.name, c.id
      ),
      '[]')
    from editorial.contributors c
    cross join lateral editorial.newest_invitation(c.id) as newest
  );
end;
$$;

-- Takes the locks that giving somebody a profile needs, and gives the person, or a row of nulls. The addresses first,
-- so that no new text is submitted in between, and every article before the person, as when an editor decides.
create function editorial.lock_for_profile(p_contributor uuid)
returns editorial.contributors
language plpgsql
set search_path = ''
as $$
declare
  c editorial.contributors;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  perform 1 from editorial.articles where from_contributor = p_contributor order by id for update;
  select * into c from editorial.contributors where id = p_contributor for update;
  return c;
end;
$$;

-- Whether a person has another profile that readers have met, or will meet, as the writer of a text.
create function editorial.has_accepted_texts(p_contributor uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from editorial.articles where from_contributor = p_contributor and accepted_at is not null);
$$;

-- Gives a person a profile, and the byline to every text of theirs that is not accepted, whoever holds it
-- (decisions BR4.5). It is no new version of the text, so an editor who has it open can still save
-- (decisions NFR7.41). The caller holds the locks.
create function editorial.connect_profile(p_contributor uuid, p_profile uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update editorial.contributors set profile_id = p_profile where id = p_contributor;
  update editorial.articles set contributor_id = p_profile where from_contributor = p_contributor and accepted_at is null;
  perform editorial.set_visible_from(p_contributor);
end;
$$;

-- Connects a contributor to a profile that exists (decisions BR4.4). The profile's earlier articles, its address and
-- when it became visible stay as they are. Outcomes:
--   done           also when it already was so
--   profile_taken  it is another contributor's, or Torgny's own
--   has_texts      a text has been accepted with the person's other profile, which readers would see change
--   not_found      there is no such contributor or profile
create function public.editorial_connect_profile(p_contributor uuid, p_profile uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c editorial.contributors;
  v_profile public.contributors;
begin
  perform editorial.require_editor();
  c := editorial.lock_for_profile(p_contributor);
  select * into v_profile from public.contributors where id = p_profile for update;
  if c.id is null or v_profile.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if c.profile_id = p_profile then
    return jsonb_build_object('outcome', 'done');
  end if;
  if editorial.is_desk(v_profile) or exists (select 1 from editorial.contributors where profile_id = p_profile) then
    return jsonb_build_object('outcome', 'profile_taken');
  end if;
  if editorial.has_accepted_texts(p_contributor) then
    return jsonb_build_object('outcome', 'has_texts');
  end if;
  perform editorial.connect_profile(p_contributor, p_profile);
  return jsonb_build_object('outcome', 'done');
end;
$$;

-- Writes a new profile for a contributor (p_updated_at is null), hidden and connected in the same step, or changes the
-- one they have (decisions BR4.2). Outcomes: those of editorial_save_contributor, which checks and saves the
-- content, has_texts as for editorial_connect_profile, and not_found also when the profile is not this person's.
create function public.editorial_save_profile(p_contributor uuid, p_id uuid, p_updated_at timestamptz, p_profile jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c editorial.contributors;
  v_new boolean;
  v_answer jsonb;
begin
  perform editorial.require_editor();
  c := editorial.lock_for_profile(p_contributor);
  v_new := p_updated_at is null and not exists (select 1 from public.contributors where id = p_id);
  if c.id is null or (not v_new and c.profile_id is distinct from p_id) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if v_new and editorial.has_accepted_texts(p_contributor) then
    return jsonb_build_object('outcome', 'has_texts');
  end if;
  v_answer := public.editorial_save_contributor(p_id, p_updated_at, p_profile);
  if not v_new or v_answer ->> 'outcome' <> 'saved' then
    return v_answer;
  end if;
  update public.contributors set visible_from = null where id = p_id;
  perform editorial.connect_profile(p_contributor, p_id);
  return jsonb_build_object('outcome', 'saved', 'contributor', (
    select editorial.contributor_json(saved) from public.contributors saved where saved.id = p_id
  ));
end;
$$;

comment on function public.contributor_take_back(uuid, uuid) is 'The tool: a contributor takes back a text that waits (decisions BR3.5).';
comment on function public.editorial_return(uuid, integer, text) is 'Editor tool: gives a submitted text back to the contributor, with a comment (decisions BR2.4).';
comment on function public.editorial_decline(uuid, integer, text) is 'Editor tool: declines a submitted text for good, with a comment (decisions BR2.5).';
comment on function public.editorial_records(uuid) is 'Editor tool: what has been decided about a submitted text, without the text (decisions BR3.3).';
comment on function public.editorial_past_submissions(timestamptz, bigint) is 'Editor tool: the texts that were returned, declined or taken back, 20 at a time (decisions BR3.3).';
comment on function public.editorial_publish(uuid, integer, text, timestamptz) is 'Editor tool: publishes, schedules, changes the time, or publishes changes (FR7). Accepts a contributor''s text (decisions BR2.7).';
comment on function public.editorial_connect_profile(uuid, uuid) is 'Editor tool: connects a contributor to a profile that exists (decisions BR4.4).';
comment on function public.editorial_save_profile(uuid, uuid, timestamptz, jsonb) is 'Editor tool: writes or changes a contributor''s profile. A new one is hidden (decisions BR4.2).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Functions that are replaced keep their rights. Those that are new get none by themselves.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.contributor_take_back(uuid, uuid),
  public.editorial_return(uuid, integer, text),
  public.editorial_decline(uuid, integer, text),
  public.editorial_records(uuid),
  public.editorial_past_submissions(timestamptz, bigint),
  public.editorial_publish(uuid, integer, text, timestamptz),
  public.editorial_connect_profile(uuid, uuid),
  public.editorial_save_profile(uuid, uuid, timestamptz, jsonb)
from public, anon;

grant execute on function
  public.contributor_take_back(uuid, uuid),
  public.editorial_return(uuid, integer, text),
  public.editorial_decline(uuid, integer, text),
  public.editorial_records(uuid),
  public.editorial_past_submissions(timestamptz, bigint),
  public.editorial_publish(uuid, integer, text, timestamptz),
  public.editorial_connect_profile(uuid, uuid),
  public.editorial_save_profile(uuid, uuid, timestamptz, jsonb)
to authenticated;
