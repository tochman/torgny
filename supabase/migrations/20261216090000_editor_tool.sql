-- The editor tool: sign-in role, working versions, publishing, scheduling, contributors,
-- images and a record of what was done (US-0603, US-0401, US-0605, US-0609).
--
-- How it is kept safe (NFR1):
--   * Everything that is not public lives in the schema `editorial`, which Supabase's API does
--     not expose. No role has access to its tables, and they have row security without policies.
--   * The tool calls the functions public.editorial_*. They run with the owner's rights, and the
--     first thing each of them does is to check that the caller is an editor right now.
--   * public.articles only receives a text when it is published or scheduled. A scheduled article
--     is stored as published with a future published_at, which the read rule hides.
--
-- No existing row in public.articles or public.contributors is changed, and the site and the
-- `articles` function that are live before the release keep working (NFR7).

create schema editorial;
comment on schema editorial is 'What the editor tool stores: editors, working versions and a record of publications. Never exposed through the API.';

-- Tables -------------------------------------------------------------------------------

create table editorial.editors (
  -- The id in auth.users. No foreign key: the row stays when the account is deleted, so that the
  -- record still says who did what (FR9.1).
  user_id uuid primary key,
  name text not null
    constraint editors_name_check check (btrim(name) <> ''),
  added_at timestamptz not null default now(),
  removed_at timestamptz
);

comment on table editorial.editors is 'Who may use the editor tool (FR1.4 to FR1.6). Managed with editorial.add_editor and editorial.remove_editor. The e-mail address is only in auth.users.';

create table editorial.articles (
  -- The same id as in public.articles once the article has been published or scheduled.
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint articles_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  language text
    constraint articles_language_check check (language in ('sv', 'en')),
  headline text not null,
  standfirst text,
  body text not null default '',
  -- Keep the allowed values in step with public.articles (checked in editor_tool.test.sql).
  format text not null default 'editorial'
    constraint articles_format_check
      check (format in (
        'analysis', 'notice', 'eu_monitor', 'big_question', 'opposing_view', 'editorial',
        'daily_briefing', 'explainer', 'interview', 'column', 'series'
      )),
  sections text[] not null default '{}'
    constraint articles_sections_check
      check (sections <@ array['politik', 'eu', 'analys', 'debatt', 'ideer']::text[]),
  coverage_area text
    constraint articles_coverage_area_check
      check (coverage_area in ('europa', 'sverige', 'varlden')),
  topic text,
  contributor_id uuid references public.contributors (id),
  origin text not null default 'editorial'
    constraint articles_origin_check
      check (origin in ('editorial', 'contributor', 'external_analysis', 'sponsored')),
  paired_article_id uuid references public.articles (id) on delete set null,
  lead_image_url text,
  lead_image_alt text,
  lead_image_credit text,
  -- Goes up by one with every change, so that nobody overwrites what somebody else did (FR3.8).
  revision integer not null default 1,
  -- When the article first became public. From then on the address is locked (FR3.4).
  first_published_at timestamptz,
  -- Empty for articles that were entered before the tool existed.
  created_by uuid references editorial.editors (user_id),
  created_at timestamptz not null default now(),
  saved_by uuid references editorial.editors (user_id),
  saved_at timestamptz not null default now(),
  constraint articles_pair_only_for_opposing_view
    check (paired_article_id is null or (format = 'opposing_view' and paired_article_id <> id))
);

comment on table editorial.articles is 'The working version of every article (FR3.1, FR7.6). What readers see is in public.articles.';

create table editorial.article_events (
  id bigint generated always as identity primary key,
  article_id uuid not null references editorial.articles (id),
  action text not null
    constraint article_events_action_check
      check (action in (
        'imported', 'published', 'scheduled', 'changes_published', 'unscheduled', 'unpublished',
        'changes_discarded'
      )),
  actor uuid references editorial.editors (user_id),
  at timestamptz not null default now(),
  publish_at timestamptz,
  content jsonb
);

comment on table editorial.article_events is 'Who published, scheduled or took down an article, and when, with a copy of every published version (FR9.1, FR9.2). Rows are only ever added.';

create index article_events_article_idx on editorial.article_events (article_id, id desc);

alter table editorial.editors enable row level security;
alter table editorial.articles enable row level security;
alter table editorial.article_events enable row level security;

-- Editors --------------------------------------------------------------------------------

-- A token stays valid for up to an hour after its user is removed, blocked or deleted, so every
-- request looks at the tables and never at the token alone (FR1.6).
create function editorial.is_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from editorial.editors e
    join auth.users u on u.id = e.user_id
    where e.user_id = (select auth.uid())
      and e.removed_at is null
      and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
  );
$$;

comment on function editorial.is_editor() is 'Whether the signed-in user is an editor right now.';

-- The first line of every function that the tool calls. 42501 becomes HTTP 403 (401 without sign-in).
create function editorial.require_editor()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
begin
  if editorial.is_editor() is not true then
    raise exception 'Only editors may do this.' using errcode = '42501';
  end if;
  return auth.uid();
end;
$$;

-- Run by an administrator in Supabase's SQL editor, after the account has been created there (FR1.5):
--   select editorial.add_editor('namn@example.org', 'Förnamn Efternamn');
create function editorial.add_editor(p_email text, p_name text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_user uuid;
  v_confirmed timestamptz;
  v_created timestamptz;
begin
  select id, email_confirmed_at, created_at into v_user, v_confirmed, v_created from auth.users
  where lower(email) = lower(btrim(p_email)) and deleted_at is null;
  if v_user is null then
    raise exception 'There is no account with that e-mail address. Create it first under Authentication.';
  end if;
  -- Somebody else may have signed up with this address, and then knows the password.
  if v_confirmed is null then
    raise exception 'That account is not confirmed. If you did not create it yourself, delete it and create a new one.';
  end if;
  insert into editorial.editors (user_id, name) values (v_user, btrim(p_name))
  on conflict (user_id) do update set name = excluded.name, removed_at = null;
  return format('%s is an editor. The account was created %s. If that was not you, remove it at once.',
    btrim(p_name), to_char(v_created at time zone 'Europe/Stockholm', 'YYYY-MM-DD HH24:MI'));
end;
$$;

create function editorial.remove_editor(p_email text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_name text;
begin
  update editorial.editors e set removed_at = coalesce(e.removed_at, now())
  from auth.users u
  where u.id = e.user_id and lower(u.email) = lower(btrim(p_email))
  returning e.name into v_name;
  if v_name is null then
    raise exception 'There is no editor with that e-mail address.';
  end if;
  return v_name || ' is no longer an editor.';
end;
$$;

-- Helpers: text ------------------------------------------------------------------------------

-- Blank in the same sense as JavaScript's trim(), which the site uses: a headline of only
-- non-breaking spaces would otherwise pass here and take down a whole list there (FR7.2).
create function editorial.is_blank(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_text, '') !~ '[^\s   -     　﻿]';
$$;

-- A one-line field from the tool: control characters and line breaks become spaces, blank is null.
create function editorial.line(p_values jsonb, p_key text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when editorial.is_blank(value) then null
    else btrim(regexp_replace(value, '[[:cntrl:]]+', ' ', 'g')) end
  from (select p_values ->> p_key as value) as field;
$$;

-- Image addresses: a page on Torgny or https, as on the site, but never "//host" (FR7.1).
create function editorial.is_image_address(p_address text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_address ~ '^(https://|/)[^\s/\\"<>][^\s\\"<>]*$', false);
$$;

-- Link addresses (FR4.3): the web, a page on Torgny, or an e-mail address. Keep in step with
-- isLinkAddress in src/domain/articleBody.ts.
create function editorial.is_link_address(p_address text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    p_address ~* '^(https?://[^\s/\\"<>][^\s\\"<>]*|/([^\s/\\"<>][^\s\\"<>]*)?|mailto:[^\s@\\"<>]+@[^\s@\\"<>]+)$',
    false);
$$;

-- Everything in a text that stops a publication (FR5.3, FR7.1), in the order it stands there.
-- Splits the text as parseArticleBody does, and finds the same as src/editorial/publishCheck.ts.
create function editorial.body_problems(p_body text)
returns table (reason text, detail text)
language sql
immutable
set search_path = ''
as $$
  with blocks as (
    select place, regexp_replace(block, '^\s+|\s+$', '', 'g') as block
    from regexp_split_to_table(p_body, '\n\s*\n') with ordinality as part (block, place)
  ),
  parts as (
    select place, block,
      regexp_match(block, '^!\[([^\]]*)\]\(([^\s)]+)\)') as image,
      -- What is left when an image at the start of the block is taken away.
      regexp_replace(regexp_replace(block, '^!\[[^\]]*\]\([^)]*\)', ''), '\s*\n\s*', ' ', 'g') as rest
    from blocks
  ),
  problems as (
    select place, 1 as kind, 0::bigint as nth, 'image_invalid' as reason, left(block, 100) as detail
    from parts
    where block ~ '^!\[' and (image is null or not editorial.is_image_address(image[2]))
    union all
    select place, 1, 0, 'image_alt_missing', image[2]
    from parts
    where editorial.is_image_address(image[2]) and editorial.is_blank(image[1])
    union all
    -- An image inside a paragraph is shown as written, so the editor has to know.
    select place, 2, 0, 'image_misplaced', substring(rest from '!\[[^\]]*\]\([^)]*\)')
    from parts
    where rest ~ '!\[[^\]]*\]\('
    union all
    select place, 3, link.nth, 'link_invalid', left(link.found[2], 100)
    from parts
    cross join lateral regexp_matches(
      regexp_replace(rest, '!\[[^\]]*\]\([^)]*\)', '', 'g'),
      '\[([^\[\]]+)\]\(((?:[^()]|\([^()]*\))*)\)', 'g'
    ) with ordinality as link (found, nth)
    where not editorial.is_link_address(link.found[2])
  )
  select problems.reason, problems.detail from problems order by place, kind, nth;
$$;

-- Helpers: articles ----------------------------------------------------------------------------

-- What readers see of an article right now. A scheduled one becomes public by time alone (FR7.4).
create function editorial.state_of(p_public public.articles)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_public.status is distinct from 'published' then 'draft'
    when p_public.published_at > now() then 'scheduled'
    else 'published'
  end;
$$;

-- The part of a row that an editor writes, from either table. Used to compare the two versions
-- and as the copy that is kept. Sections are tags, so their order means nothing.
create function editorial.content_of(p_row jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_object_agg(
    key,
    case key
      when 'sections' then (select coalesce(jsonb_agg(tag order by tag), '[]') from jsonb_array_elements_text(value) as tag)
      else value
    end
  )
  from jsonb_each(p_row)
  where key in (
    'slug', 'language', 'headline', 'standfirst', 'body', 'format', 'sections', 'coverage_area', 'topic',
    'contributor_id', 'origin', 'paired_article_id', 'lead_image_url', 'lead_image_alt', 'lead_image_credit'
  );
$$;

-- Whether the working version differs from the one that is published or scheduled. Once an article
-- is public its address is the public one, whatever an earlier working version says.
create function editorial.has_changes(p_working editorial.articles, p_public public.articles)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case editorial.state_of(p_public)
    when 'draft' then false
    when 'scheduled' then
      editorial.content_of(to_jsonb(p_working)) is distinct from editorial.content_of(to_jsonb(p_public))
    else
      editorial.content_of(to_jsonb(p_working)) - 'slug'
        is distinct from editorial.content_of(to_jsonb(p_public)) - 'slug'
  end;
$$;

-- The last time anybody changed, published or took down an article, and who.
create function editorial.last_change(p_working editorial.articles)
returns table (changed_at timestamptz, changed_by text)
language sql
stable
set search_path = ''
as $$
  select change.at, e.name
  from (
    select p_working.saved_at as at, p_working.saved_by as actor, 0::bigint as id
    union all
    select ev.at, ev.actor, ev.id
    from editorial.article_events ev
    where ev.article_id = p_working.id and ev.action <> 'imported'
  ) as change
  left join editorial.editors e on e.user_id = change.actor
  order by change.at desc, change.id desc
  limit 1;
$$;

-- One article as the writing page needs it.
create function editorial.article_json(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', w.id,
    'revision', w.revision,
    'state', state.name,
    'has_changes', editorial.has_changes(w, p),
    'published_at', case when state.name <> 'draft' then p.published_at end,
    'slug', case when state.name = 'published' then p.slug else w.slug end,
    'slug_locked', state.name = 'published' or w.first_published_at is not null,
    'language', w.language,
    'headline', w.headline,
    'standfirst', w.standfirst,
    'body', w.body,
    'format', w.format,
    'sections', w.sections,
    'coverage_area', w.coverage_area,
    'topic', w.topic,
    'contributor_id', w.contributor_id,
    'origin', w.origin,
    'paired_article_id', w.paired_article_id,
    'lead_image_url', w.lead_image_url,
    'lead_image_alt', w.lead_image_alt,
    'lead_image_credit', w.lead_image_credit,
    'created_at', w.created_at,
    'created_by', creator.name,
    'saved_at', w.saved_at,
    'saved_by', saver.name,
    'released_at', release.at,
    'released_by', release.name
  )
  from editorial.articles w
  left join public.articles p on p.id = w.id
  cross join lateral (select editorial.state_of(p) as name) as state
  left join editorial.editors creator on creator.user_id = w.created_by
  left join editorial.editors saver on saver.user_id = w.saved_by
  -- Who published or scheduled the version that readers see or will see.
  left join lateral (
    select ev.at, e.name
    from editorial.article_events ev
    left join editorial.editors e on e.user_id = ev.actor
    where ev.article_id = w.id and state.name <> 'draft'
      and ev.action in ('published', 'scheduled', 'changes_published')
    order by ev.id desc
    limit 1
  ) as release on true
  where w.id = p_id;
$$;

-- Takes the row for one change, so that two changes at once wait for each other. If a scheduled
-- article has become public since the last change, that is written down here, before anything
-- overwrites its date: it locks the address (FR3.4).
create function editorial.lock_article(p_id uuid)
returns editorial.articles
language plpgsql
set search_path = ''
as $$
declare
  w editorial.articles;
  p public.articles;
begin
  select * into w from editorial.articles where id = p_id for update;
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

-- The answer when the caller's copy is older than what is stored (FR3.8).
create function editorial.conflict(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('outcome', 'conflict', 'changed_at', change.changed_at, 'changed_by', change.changed_by)
  from editorial.last_change(p_working) as change;
$$;

-- A slug is taken when any other article has it, in either table.
create function editorial.slug_taken(p_slug text, p_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from editorial.articles where slug = p_slug and id <> p_id)
    or exists (select 1 from public.articles where slug = p_slug and id <> p_id);
$$;

-- Everything that stops a publication, all at once, as field and reason (FR5.3, FR7.1, FR7.2).
-- Field names, reasons and order are the same as in src/editorial/publishCheck.ts.
create function editorial.publish_problems(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with problems (place, nth, field, reason, detail) as (
    select 1, 0::bigint, 'headline', 'missing', null::text where editorial.is_blank(p_working.headline)
    union all
    select 2, 0, 'body', 'missing', null where editorial.is_blank(p_working.body)
    union all
    select 2, found.nth, 'body', found.reason, found.detail
    from editorial.body_problems(p_working.body) with ordinality as found (reason, detail, nth)
    union all
    select 3, 0, 'language', 'missing', null where p_working.language is null
    union all
    select 4, 0, 'contributor_id', 'missing', null where p_working.contributor_id is null
    union all
    select 5, 0, 'sections', 'missing', null where cardinality(p_working.sections) = 0
    union all
    -- The label was set directly in the database after the working version was made (FR3.5).
    select 6, 0, 'origin', 'protected', null
    from public.articles p
    where p.id = p_working.id and p.origin in ('sponsored', 'external_analysis') and p.origin <> p_working.origin
    union all
    select 7, 0, 'lead_image_url', 'image_invalid', left(p_working.lead_image_url, 100)
    where p_working.lead_image_url is not null and not editorial.is_image_address(p_working.lead_image_url)
    union all
    select 8, 0, 'lead_image_alt', 'missing', null
    where p_working.lead_image_url is not null and editorial.is_blank(p_working.lead_image_alt)
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', detail) order by place, nth),
    '[]')
  from problems;
$$;

-- Copies the working version to public.articles, which is what makes it public (or scheduled).
create function editorial.release(p_working editorial.articles, p_published_at timestamptz)
returns void
language sql
set search_path = ''
as $$
  insert into public.articles as target (
    id, slug, language, headline, standfirst, body, format, sections, coverage_area, topic, contributor_id,
    origin, paired_article_id, lead_image_url, lead_image_alt, lead_image_credit, status, published_at
  )
  values (
    p_working.id, p_working.slug, p_working.language, p_working.headline, p_working.standfirst, p_working.body,
    p_working.format, p_working.sections, p_working.coverage_area, p_working.topic, p_working.contributor_id,
    p_working.origin, p_working.paired_article_id, p_working.lead_image_url, p_working.lead_image_alt,
    p_working.lead_image_credit, 'published', p_published_at
  )
  on conflict (id) do update set
    slug = excluded.slug,
    language = excluded.language,
    headline = excluded.headline,
    standfirst = excluded.standfirst,
    body = excluded.body,
    format = excluded.format,
    sections = excluded.sections,
    coverage_area = excluded.coverage_area,
    topic = excluded.topic,
    contributor_id = excluded.contributor_id,
    origin = excluded.origin,
    paired_article_id = excluded.paired_article_id,
    lead_image_url = excluded.lead_image_url,
    lead_image_alt = excluded.lead_image_alt,
    lead_image_credit = excluded.lead_image_credit,
    status = excluded.status,
    published_at = excluded.published_at;
$$;

-- Makes a working version, and a first copy for the record, of every public article that has none.
-- Run below, by seed.sql for local rows, and by an administrator after entering an article
-- directly in the database. Safe to run again.
create function editorial.import_articles()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  with imported as (
    insert into editorial.articles (
      id, slug, language, headline, standfirst, body, format, sections, coverage_area, topic, contributor_id,
      origin, paired_article_id, lead_image_url, lead_image_alt, lead_image_credit,
      first_published_at, created_at, saved_at
    )
    select
      p.id, p.slug, p.language, p.headline, p.standfirst, p.body, p.format, p.sections, p.coverage_area, p.topic,
      p.contributor_id, p.origin, p.paired_article_id, p.lead_image_url, p.lead_image_alt, p.lead_image_credit,
      case when editorial.state_of(p) = 'published' then p.published_at end, p.created_at, p.updated_at
    from public.articles p
    where not exists (select 1 from editorial.articles w where w.id = p.id)
    returning *
  )
  insert into editorial.article_events (article_id, action, publish_at, content)
  select i.id, 'imported', p.published_at, editorial.content_of(to_jsonb(i))
  from imported i
  join public.articles p on p.id = i.id;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- What the tool calls: articles --------------------------------------------------------------------

-- The editor's name, or nothing for anyone else (FR1.4).
create function public.editorial_me()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select name from editorial.editors where user_id = auth.uid() and editorial.is_editor();
$$;

-- Every article, the most recently changed first (FR2). One JSON value, because the API cuts
-- off long lists of rows.
create function public.editorial_list()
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
          'contributor_name', c.name,
          'state', state.name,
          'has_changes', editorial.has_changes(w, p),
          'published_at', case when state.name <> 'draft' then p.published_at end,
          'changed_at', change.changed_at
        )
        order by change.changed_at desc, w.id
      ),
      '[]')
    from editorial.articles w
    left join public.articles p on p.id = w.id
    left join public.contributors c on c.id = w.contributor_id
    cross join lateral (select editorial.state_of(p) as name) as state
    cross join lateral editorial.last_change(w) as change
  );
end;
$$;

-- One working version, or null when there is none with that id.
create function public.editorial_get(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return editorial.article_json(p_id);
end;
$$;

-- Creates (p_revision is null) or saves a working version (FR3). The tool chooses the id of a new
-- article, so that trying again after a lost answer cannot create it twice.
-- "slug_proposed" says that the address comes from the headline: then "-2" and so on is added when
-- it is taken. An address that the editor has written is never changed without saying so.
create function public.editorial_save(p_id uuid, p_revision integer, p_article jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  n editorial.articles;
  v_slug text := p_article ->> 'slug';
  v_free text;
  v_number integer := 1;
  v_problems jsonb;
begin
  if p_id is null then
    raise exception 'An article needs an id.' using errcode = '22004';
  end if;
  -- One address is given out at a time, also between the two tables.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    if p_revision is not null then
      return jsonb_build_object('outcome', 'not_found');
    end if;
    if exists (select 1 from public.articles where id = p_id) then
      raise exception 'That article has no working version. Run editorial.import_articles().' using errcode = '22023';
    end if;
  end if;

  n.id := p_id;
  n.headline := editorial.line(p_article, 'headline');
  n.standfirst := editorial.line(p_article, 'standfirst');
  n.body := replace(replace(coalesce(p_article ->> 'body', ''), E'\r\n', E'\n'), E'\r', E'\n');
  n.language := editorial.line(p_article, 'language');
  n.format := coalesce(editorial.line(p_article, 'format'), 'editorial');
  n.sections := array(
    select distinct tag from jsonb_array_elements_text(coalesce(p_article -> 'sections', '[]')) as tag order by tag);
  n.coverage_area := editorial.line(p_article, 'coverage_area');
  n.topic := editorial.line(p_article, 'topic');
  n.contributor_id := (p_article ->> 'contributor_id')::uuid;
  n.origin := coalesce(editorial.line(p_article, 'origin'), 'editorial');
  -- The other side belongs to the format: another format has none.
  n.paired_article_id := case when n.format = 'opposing_view' then (p_article ->> 'paired_article_id')::uuid end;
  n.lead_image_url := editorial.line(p_article, 'lead_image_url');
  n.lead_image_alt := editorial.line(p_article, 'lead_image_alt');
  n.lead_image_credit := editorial.line(p_article, 'lead_image_credit');

  -- The only thing that a draft needs is a headline (FR3.3). The limits stop mistakes such as a
  -- whole document pasted in the wrong field.
  select coalesce(jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', null) order by place), '[]')
  into v_problems
  from (
    select 0 as place, 'headline' as field, 'missing' as reason where n.headline is null
    union all
    select place, field, 'too_long'
    from (values
      (1, 'headline', n.headline, 300), (2, 'standfirst', n.standfirst, 2000), (3, 'body', n.body, 200000),
      (4, 'topic', n.topic, 200), (5, 'lead_image_url', n.lead_image_url, 2000),
      (6, 'lead_image_alt', n.lead_image_alt, 1000), (7, 'lead_image_credit', n.lead_image_credit, 300)
    ) as limits (place, field, value, longest)
    where char_length(value) > longest
    union all
    select 8, 'slug', 'invalid'
    where w.first_published_at is null
      and (v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) > 200)
  ) as found;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  -- Somebody else has changed the article since it was opened (FR3.8). The same editor's own last
  -- save is looked at again below: its answer may never have arrived, and it is now sent again.
  if w.id is not null and p_revision is distinct from w.revision
    and (w.saved_by = v_editor and w.revision = coalesce(p_revision, 0) + 1) is not true then
    return editorial.conflict(w);
  end if;

  -- The address (FR3.4).
  if w.first_published_at is not null then
    if v_slug is distinct from w.slug then
      return jsonb_build_object('outcome', 'slug_locked', 'slug', w.slug);
    end if;
    v_free := w.slug;
  else
    v_free := v_slug;
    while editorial.slug_taken(v_free, p_id) loop
      if (p_article ->> 'slug_proposed')::boolean is not true then
        return jsonb_build_object('outcome', 'slug_taken');
      end if;
      v_number := v_number + 1;
      v_free := rtrim(left(v_slug, 190), '-') || '-' || v_number;
    end loop;
  end if;
  n.slug := v_free;

  if w.id is not null and p_revision is distinct from w.revision then
    if editorial.content_of(to_jsonb(n)) = editorial.content_of(to_jsonb(w)) then
      return jsonb_build_object('outcome', 'saved', 'article', editorial.article_json(p_id));
    end if;
    return editorial.conflict(w);
  end if;

  -- The tool can neither set nor remove the labels for sponsored and external content (FR3.5).
  if n.origin is distinct from coalesce(w.origin, 'editorial')
    and (n.origin not in ('editorial', 'contributor') or w.origin in ('sponsored', 'external_analysis')) then
    return jsonb_build_object('outcome', 'origin_protected');
  end if;

  -- The other side must be published or scheduled when it is chosen.
  if n.paired_article_id is distinct from w.paired_article_id and n.paired_article_id is not null
    and not exists (
      select 1 from public.articles
      where id = n.paired_article_id and id <> p_id and status = 'published'
    ) then
    return jsonb_build_object('outcome', 'problems', 'problems', jsonb_build_array(
      jsonb_build_object('field', 'paired_article_id', 'reason', 'invalid', 'detail', null)));
  end if;

  begin
    if w.id is null then
      insert into editorial.articles (
        id, slug, language, headline, standfirst, body, format, sections, coverage_area, topic, contributor_id,
        origin, paired_article_id, lead_image_url, lead_image_alt, lead_image_credit, created_by, saved_by
      )
      values (
        n.id, n.slug, n.language, n.headline, n.standfirst, n.body, n.format, n.sections, n.coverage_area, n.topic,
        n.contributor_id, n.origin, n.paired_article_id, n.lead_image_url, n.lead_image_alt, n.lead_image_credit,
        v_editor, v_editor
      );
    else
      update editorial.articles set
        slug = n.slug,
        language = n.language,
        headline = n.headline,
        standfirst = n.standfirst,
        body = n.body,
        format = n.format,
        sections = n.sections,
        coverage_area = n.coverage_area,
        topic = n.topic,
        contributor_id = n.contributor_id,
        origin = n.origin,
        paired_article_id = n.paired_article_id,
        lead_image_url = n.lead_image_url,
        lead_image_alt = n.lead_image_alt,
        lead_image_credit = n.lead_image_credit,
        revision = revision + 1,
        saved_by = v_editor,
        saved_at = now()
      where id = p_id;
    end if;
  exception when check_violation then
    -- The database's own message holds the whole text of the draft, and would end up in its log.
    raise exception 'A field has a value that is not allowed.' using errcode = '22023';
  end;
  return jsonb_build_object('outcome', 'saved', 'article', editorial.article_json(p_id));
end;
$$;

-- Makes the saved working version public, now or later (FR7). p_action:
--   publish     now; for a draft or a scheduled article
--   schedule    at p_publish_at; for a draft
--   reschedule  a new time for a scheduled article; its text stays as it was
--   update      replaces the published or scheduled text; the date stays (FR7.7)
-- An action that does not fit the article's state changes nothing. So a time can never be given
-- to an article that readers see now, which would hide it.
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
  p public.articles;
  v_state text;
  v_at timestamptz;
  v_problems jsonb;
begin
  if p_action is null or p_action not in ('publish', 'schedule', 'reschedule', 'update') then
    raise exception 'Unknown action.' using errcode = '22023';
  end if;
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;

  select * into p from public.articles where id = p_id;
  v_state := editorial.state_of(p);
  if not (case p_action
    when 'publish' then v_state in ('draft', 'scheduled')
    when 'schedule' then v_state = 'draft'
    when 'reschedule' then v_state = 'scheduled'
    else v_state in ('published', 'scheduled')
  end) then
    return jsonb_build_object('outcome', 'state_changed');
  end if;

  if p_action in ('schedule', 'reschedule') then
    -- Ten years: further away is a mistyped year.
    if p_publish_at is null or p_publish_at > now() + interval '10 years' then
      return jsonb_build_object('outcome', 'time_invalid');
    end if;
    -- Never published at once by mistake (FR7.3).
    if p_publish_at <= now() then
      return jsonb_build_object('outcome', 'time_passed');
    end if;
  end if;

  if p_action = 'reschedule' then
    update public.articles set published_at = p_publish_at where id = p_id;
    insert into editorial.article_events (article_id, action, actor, publish_at, content)
    values (p_id, 'scheduled', v_editor, p_publish_at, editorial.content_of(to_jsonb(p)));
  else
    v_problems := editorial.publish_problems(w);
    if v_problems <> '[]' then
      return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
    end if;
    v_at := case p_action when 'publish' then now() when 'schedule' then p_publish_at else p.published_at end;
    perform editorial.release(w, v_at);
    insert into editorial.article_events (article_id, action, actor, publish_at, content)
    values (
      p_id,
      case when p_action = 'publish' then 'published'
        when v_state = 'published' then 'changes_published'
        else 'scheduled' end,
      v_editor, v_at, editorial.content_of(to_jsonb(w))
    );
  end if;

  update editorial.articles set
    revision = revision + 1,
    first_published_at = case when p_action = 'publish' then coalesce(first_published_at, now()) else first_published_at end
  where id = p_id;
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

-- Takes a published article down, or returns a scheduled one to draft (FR7.5, FR7.8). Its address
-- then answers like an unknown one, and the working version is untouched.
create function public.editorial_unpublish(p_id uuid, p_revision integer)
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
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  select * into p from public.articles where id = p_id;
  v_state := editorial.state_of(p);
  if v_state = 'draft' then
    return jsonb_build_object('outcome', 'state_changed');
  end if;

  update public.articles set status = 'draft', published_at = null where id = p_id;
  insert into editorial.article_events (article_id, action, actor, publish_at)
  values (p_id, case v_state when 'scheduled' then 'unscheduled' else 'unpublished' end, v_editor, p.published_at);
  update editorial.articles set revision = revision + 1 where id = p_id;
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

-- Replaces the working version with the published or scheduled one (FR7.6).
create function public.editorial_discard(p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  p public.articles;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  select * into p from public.articles where id = p_id;
  if editorial.state_of(p) = 'draft' then
    return jsonb_build_object('outcome', 'state_changed');
  end if;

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
    origin = p.origin,
    paired_article_id = p.paired_article_id,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    revision = revision + 1,
    saved_by = v_editor,
    saved_at = now()
  where id = p_id;
  insert into editorial.article_events (article_id, action, actor) values (p_id, 'changes_discarded', v_editor);
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

-- What the tool calls: contributors --------------------------------------------------------------------

create function editorial.contributor_json(p_contributor public.contributors)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select to_jsonb(p_contributor) - 'created_at';
$$;

create function public.editorial_contributors()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (select coalesce(jsonb_agg(editorial.contributor_json(c) order by c.name, c.id), '[]') from public.contributors c);
end;
$$;

-- Adds (p_updated_at is null) or changes a contributor. It is public at once (FR8.2). The address is
-- set when the contributor is added, and is not among the fields that are changed (FR8.3).
-- p_updated_at is the value the editor opened: another one means that somebody else has saved since.
create function public.editorial_save_contributor(p_id uuid, p_updated_at timestamptz, p_contributor jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.contributors;
  n public.contributors;
  v_slug text := p_contributor ->> 'slug';
  v_number integer := 1;
  v_problems jsonb;
begin
  perform editorial.require_editor();
  if p_id is null then
    raise exception 'A contributor needs an id.' using errcode = '22004';
  end if;
  select * into c from public.contributors where id = p_id for update;
  if c.id is null and p_updated_at is not null then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  n.name := editorial.line(p_contributor, 'name');
  n.role := editorial.line(p_contributor, 'role');
  n.language := editorial.line(p_contributor, 'language');
  n.bio := editorial.line(p_contributor, 'bio');
  n.topics := array(
    select topic.value
    from jsonb_array_elements(coalesce(p_contributor -> 'topics', '[]')) with ordinality as item (entry, place)
    cross join lateral (select editorial.line(jsonb_build_object('topic', item.entry), 'topic') as value) as topic
    where topic.value is not null
    order by item.place
  );
  n.portrait_url := editorial.line(p_contributor, 'portrait_url');
  n.portrait_alt := case when n.portrait_url is not null then editorial.line(p_contributor, 'portrait_alt') end;

  -- The site shows every contributor, and cannot show one that lacks a name, role or text.
  select coalesce(jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', null) order by place), '[]')
  into v_problems
  from (
    select place, field, 'missing' as reason
    from (values (1, 'name', n.name), (2, 'role', n.role), (3, 'language', n.language), (4, 'bio', n.bio))
      as required (place, field, value)
    where value is null
    union all
    select place, field, 'too_long'
    from (values (1, 'name', n.name, 200), (2, 'role', n.role, 200), (4, 'bio', n.bio, 5000), (7, 'portrait_alt', n.portrait_alt, 1000))
      as limits (place, field, value, longest)
    where char_length(value) > longest
    union all
    select 5, 'topics', 'too_long'
    where cardinality(n.topics) > 20 or exists (select 1 from unnest(n.topics) as topic where char_length(topic) > 200)
    union all
    select 6, 'portrait_url', 'image_invalid'
    where n.portrait_url is not null
      and (not editorial.is_image_address(n.portrait_url) or char_length(n.portrait_url) > 2000)
    union all
    select 7, 'portrait_alt', 'missing' where n.portrait_url is not null and n.portrait_alt is null
    union all
    select 8, 'slug', 'invalid'
    where c.id is null and (v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) > 200)
  ) as found;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  if c.id is null then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.contributor_slug'));
    n.slug := v_slug;
    while exists (select 1 from public.contributors where slug = n.slug) loop
      v_number := v_number + 1;
      n.slug := rtrim(left(v_slug, 190), '-') || '-' || v_number;
    end loop;
    insert into public.contributors (id, slug, name, role, language, bio, topics, portrait_url, portrait_alt)
    values (p_id, n.slug, n.name, n.role, n.language, n.bio, n.topics, n.portrait_url, n.portrait_alt)
    returning * into c;
    return jsonb_build_object('outcome', 'saved', 'contributor', editorial.contributor_json(c));
  end if;

  if p_updated_at is distinct from c.updated_at then
    -- The same save again, after an answer that never arrived, is no conflict.
    if (c.name, c.role, c.language, c.bio, c.topics, c.portrait_url, c.portrait_alt)
      is not distinct from (n.name, n.role, n.language, n.bio, n.topics, n.portrait_url, n.portrait_alt) then
      return jsonb_build_object('outcome', 'saved', 'contributor', editorial.contributor_json(c));
    end if;
    return jsonb_build_object('outcome', 'conflict', 'changed_at', c.updated_at, 'changed_by', null);
  end if;
  update public.contributors set
    name = n.name,
    role = n.role,
    language = n.language,
    bio = n.bio,
    topics = n.topics,
    portrait_url = n.portrait_url,
    portrait_alt = n.portrait_alt
  where id = p_id
  returning * into c;
  return jsonb_build_object('outcome', 'saved', 'contributor', editorial.contributor_json(c));
end;
$$;

comment on function public.editorial_me() is 'Editor tool: the name of the signed-in editor, or null.';
comment on function public.editorial_list() is 'Editor tool: every article with its state (FR2).';
comment on function public.editorial_get(uuid) is 'Editor tool: one working version.';
comment on function public.editorial_save(uuid, integer, jsonb) is 'Editor tool: creates or saves a working version (FR3). Nothing becomes public.';
comment on function public.editorial_publish(uuid, integer, text, timestamptz) is 'Editor tool: publishes, schedules, changes the time, or publishes changes (FR7).';
comment on function public.editorial_unpublish(uuid, integer) is 'Editor tool: takes an article down, or returns a scheduled one to draft (FR7.5, FR7.8).';
comment on function public.editorial_discard(uuid, integer) is 'Editor tool: replaces the working version with the public one (FR7.6).';
comment on function public.editorial_contributors() is 'Editor tool: contributors with their ids.';
comment on function public.editorial_save_contributor(uuid, timestamptz, jsonb) is 'Editor tool: adds or changes a contributor (FR8).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public`
-- to its roles by name. Both are taken away here. The check in each function remains the real guard.
revoke execute on all functions in schema editorial from public;
grant usage on schema editorial to authenticated;
grant execute on function editorial.is_editor() to authenticated;

revoke execute on function
  public.editorial_me(),
  public.editorial_list(),
  public.editorial_get(uuid),
  public.editorial_save(uuid, integer, jsonb),
  public.editorial_publish(uuid, integer, text, timestamptz),
  public.editorial_unpublish(uuid, integer),
  public.editorial_discard(uuid, integer),
  public.editorial_contributors(),
  public.editorial_save_contributor(uuid, timestamptz, jsonb)
from public, anon;

grant execute on function
  public.editorial_me(),
  public.editorial_list(),
  public.editorial_get(uuid),
  public.editorial_save(uuid, integer, jsonb),
  public.editorial_publish(uuid, integer, text, timestamptz),
  public.editorial_unpublish(uuid, integer),
  public.editorial_discard(uuid, integer),
  public.editorial_contributors(),
  public.editorial_save_contributor(uuid, timestamptz, jsonb)
to authenticated;

-- A scheduled article is hidden until its time (FR7.4) -----------------------------------------------------------

-- Lists, search, filters, counts, related content and direct access all go through this rule.
alter policy articles_public_read
  on public.articles
  using (status = 'published' and published_at <= now());

comment on table public.articles is 'What readers see. Only published rows whose published_at has passed are readable by anon/authenticated (RLS). Written by the editor tool (public.editorial_*); working versions are in editorial.articles.';

-- Images (FR5) -----------------------------------------------------------------------------------------------------

-- Public addresses, and only what the tool produces: scaled JPEG and WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Editors can add files with a random name. There is no rule for listing, replacing or deleting,
-- so nobody can do that through the API.
create policy editorial_images_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'images'
    and name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|webp)$'
    and (select editorial.is_editor())
  );

-- The articles that exist today ---------------------------------------------------------------------------------------

select editorial.import_articles();
