-- Analyses from other sites, first from Riksdagsmonitor: what they published, every version of it,
-- and which Torgny articles build on it (US-0710, US-0701).
--
-- How it is kept safe (NFR1):
--   * The tables are in the closed schema `editorial`. No role has access to them, and they have
--     row security without policies.
--   * The function `feed` is the only one that stores anything, through public.feed_*. Those can be
--     run by the service role alone.
--   * Editors read, link and handle through public.editorial_*, which first check that the caller
--     is an editor right now.
--   * Nothing here writes to an article (FR3.5).
--
-- The site, the tool and the functions that are live before this release keep working: the only
-- existing function that changes is editorial_list, which gets one more field (NFR7).
--
-- How to add a source (FR7.1). Its feed must have the format in supabase/functions/_shared/feedFormat.ts.
--   1. Run in Supabase's SQL editor, with no slash at the end of the address:
--        insert into editorial.sources (id, name, feed_url)
--        values ('eu-parliament-monitor', 'EU Parliament Monitor', 'https://example.org/feed/v1');
--      From then on the hourly read fetches from it.
--   2. To receive its notifications as well, choose a random secret of at least 32 characters. Set it
--      under Edge Functions > Secrets in Supabase, and give the same one to the source. The name is
--      FEED_SECRET_ and the id in capitals with "_" for "-": FEED_SECRET_EU_PARLIAMENT_MONITOR.
--   For Riksdagsmonitor only the second step is left: FEED_SECRET_RIKSDAGSMONITOR. To change a
--   secret, set the new one in both places; notifications in between are refused, and the hourly
--   read catches up. Never write a secret in the database, the code or a log (NFR3).

-- Tables -------------------------------------------------------------------------------

create table editorial.sources (
  -- What the source calls itself in X-Feed-Source.
  id text primary key
    constraint sources_id_format check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 50),
  name text not null
    constraint sources_name_check check (btrim(name) <> ''),
  -- The only address that is ever fetched from for this source (FR2.1).
  feed_url text not null
    constraint sources_feed_url_check check (feed_url ~ '^https://[^\s/?#@]+(/[^\s/?#]+)*$'),
  read_at timestamptz,
  failed_at timestamptz,
  failure text,
  failure_detail text
);

comment on table editorial.sources is 'Where analyses come from (FR7.1). read_at is the last successful read of the index (FR4.5); failed_at, failure and failure_detail are about the last read if that one failed (FR2.5).';

create table editorial.analyses (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references editorial.sources (id),
  external_id text not null
    constraint analyses_external_id_format check (external_id ~ '^[A-Za-z0-9][A-Za-z0-9-]{0,199}$'),
  published_on date not null,
  -- What the source says now. A version does not say anything about order.
  current_version text not null,
  -- The latest one with text, which is the one that editors read (FR5.4).
  text_version text not null,
  withdrawn_at timestamptz,
  received_at timestamptz not null default now(),
  constraint analyses_source_external_id_key unique (source_id, external_id)
);

comment on table editorial.analyses is 'One row for each received analysis (FR3.1). Receiving one never changes an article (FR3.5).';

create table editorial.analysis_versions (
  analysis_id uuid not null references editorial.analyses (id),
  version text not null
    constraint analysis_versions_version_format check (version ~ '^[0-9a-f]{16}$'),
  status text not null
    constraint analysis_versions_status_check check (status in ('published', 'withdrawn')),
  content jsonb not null
    constraint analysis_versions_content_check check (jsonb_typeof(content) = 'object'),
  received_at timestamptz not null default now(),
  primary key (analysis_id, version)
);

comment on table editorial.analysis_versions is 'Everything the source gave, version by version (FR3.1 to FR3.3). Rows are only ever added.';

create table editorial.feed_failures (
  source_id text not null references editorial.sources (id),
  -- For an entry in the index without a usable id: its place there.
  external_id text not null
    constraint feed_failures_external_id_check check (char_length(external_id) between 1 and 200),
  reason text not null
    constraint feed_failures_reason_check
      check (reason in ('unreachable', 'status', 'too_large', 'format', 'wrong_id', 'no_text', 'not_stored')),
  detail text,
  failed_at timestamptz not null default now(),
  primary key (source_id, external_id)
);

comment on table editorial.feed_failures is 'Analyses that could not be fetched, until a fetch succeeds (FR2.5, FR4.4).';

create table editorial.article_analyses (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references editorial.articles (id),
  analysis_id uuid not null references editorial.analyses (id),
  linked_by uuid not null references editorial.editors (user_id),
  linked_at timestamptz not null default now(),
  handled_by uuid references editorial.editors (user_id),
  handled_at timestamptz,
  removed_by uuid references editorial.editors (user_id),
  removed_at timestamptz,
  constraint article_analyses_handled_check check ((handled_by is null) = (handled_at is null)),
  constraint article_analyses_removed_check check ((removed_by is null) = (removed_at is null))
);

comment on table editorial.article_analyses is 'Which analyses an article builds on (FR6). A removed link is kept as a record (FR6.4). Readers never see this (FR6.6).';

create unique index article_analyses_active_key
  on editorial.article_analyses (article_id, analysis_id) where removed_at is null;
create index article_analyses_analysis_idx
  on editorial.article_analyses (analysis_id) where removed_at is null;

alter table editorial.sources enable row level security;
alter table editorial.analyses enable row level security;
alter table editorial.analysis_versions enable row level security;
alter table editorial.feed_failures enable row level security;
alter table editorial.article_analyses enable row level security;

insert into editorial.sources (id, name, feed_url)
values ('riksdagsmonitor', 'Riksdagsmonitor', 'https://riksdagsmonitor.netlify.app/feed/v1');

-- Receiving: what the function `feed` calls -------------------------------------------------------

create function public.feed_sources()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'feed_url', s.feed_url) order by s.id), '[]')
  from editorial.sources s;
$$;

-- Which version of each analysis the source had the last time, and which failed then. The one that
-- was tried longest ago is first, so that each of them gets its turn.
create function public.feed_known(p_source text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'analyses', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('id', a.external_id, 'version', a.current_version, 'withdrawn', a.withdrawn_at is not null)
          order by a.external_id),
        '[]')
      from editorial.analyses a
      where a.source_id = p_source
    ),
    'failed', (
      select coalesce(jsonb_agg(f.external_id order by f.failed_at, f.external_id), '[]')
      from editorial.feed_failures f
      where f.source_id = p_source
    )
  );
$$;

-- Stores one version that the function has fetched and checked (FR3). Outcomes:
--   stored     it is now the analysis's current version. One that was received before is shown
--              again, and is not stored twice
--   unchanged  it already was
--   ignored    a withdrawal of something Torgny never received
create function public.feed_store(p_source text, p_content jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  a editorial.analyses;
  v_external_id text := p_content ->> 'id';
  v_version text := p_content ->> 'version';
  v_status text := p_content ->> 'status';
  v_published_on date := (p_content ->> 'publishedOn')::date;
begin
  if v_external_id is null or v_version is null or v_status is null or v_published_on is null then
    raise exception 'An analysis needs an id, a version, a status and a date.' using errcode = '22004';
  end if;
  -- A notification and the hourly read may bring the same analysis at the same time.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('editorial.analyses'), pg_catalog.hashtext(p_source || '/' || v_external_id));
  select * into a from editorial.analyses where source_id = p_source and external_id = v_external_id for update;

  delete from editorial.feed_failures where source_id = p_source and external_id = v_external_id;
  if a.id is null and v_status = 'withdrawn' then
    return 'ignored';
  end if;
  if a.current_version = v_version then
    return 'unchanged';
  end if;

  if a.id is null then
    insert into editorial.analyses (source_id, external_id, published_on, current_version, text_version)
    values (p_source, v_external_id, v_published_on, v_version, v_version)
    returning * into a;
  else
    update editorial.analyses set
      published_on = v_published_on,
      current_version = v_version,
      text_version = case v_status when 'withdrawn' then text_version else v_version end,
      -- Published again: the withdrawal and the flags that come from it are gone.
      withdrawn_at = case v_status when 'withdrawn' then coalesce(withdrawn_at, now()) end
    where id = a.id;
  end if;

  insert into editorial.analysis_versions (analysis_id, version, status, content)
  values (a.id, v_version, v_status, p_content)
  on conflict (analysis_id, version) do nothing;
  return 'stored';
end;
$$;

create function public.feed_fail(p_source text, p_id text, p_reason text, p_detail text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into editorial.feed_failures as f (source_id, external_id, reason, detail)
  values (p_source, p_id, p_reason, left(p_detail, 300))
  on conflict (source_id, external_id) do update set
    reason = excluded.reason, detail = excluded.detail, failed_at = now();
$$;

-- How a read of the index went. After a successful one, p_wanted is everything in it that is still
-- to be fetched or has a fault: other failures are about something that the source no longer offers.
create function public.feed_read_done(p_source text, p_wanted text[], p_failure text, p_detail text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_failure is not null then
    update editorial.sources
    set failed_at = now(), failure = p_failure, failure_detail = left(p_detail, 300)
    where id = p_source;
    return;
  end if;
  update editorial.sources
  set read_at = now(), failed_at = null, failure = null, failure_detail = null
  where id = p_source;
  delete from editorial.feed_failures
  where source_id = p_source and external_id <> all (coalesce(p_wanted, '{}'));
end;
$$;

-- Whether a call comes from Torgny's own hourly job. Hashes are compared, so that the time it takes
-- says nothing about the key.
create function public.feed_check_key(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select sha256(convert_to(s.decrypted_secret, 'UTF8')) = sha256(convert_to(p_key, 'UTF8'))
      from vault.decrypted_secrets s
      where s.name = 'feed_read_key'
    ),
    false);
$$;

comment on function public.feed_sources() is 'Function "feed" only: the configured sources (FR7.1).';
comment on function public.feed_known(text) is 'Function "feed" only: which versions a source''s analyses have now (FR2.2).';
comment on function public.feed_store(text, jsonb) is 'Function "feed" only: stores one checked version (FR3).';
comment on function public.feed_fail(text, text, text, text) is 'Function "feed" only: records a failed fetch (FR2.5).';
comment on function public.feed_read_done(text, text[], text, text) is 'Function "feed" only: records how a read of an index went (FR2.5, FR4.5).';
comment on function public.feed_check_key(text) is 'Function "feed" only: whether the key of the hourly call is right.';

-- The hourly read (FR2.2) -----------------------------------------------------------------------------

create extension if not exists supabase_vault with schema vault;
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- A random key that only the database knows. Two random UUIDs are 244 random bits.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'feed_read_key') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
      'feed_read_key',
      'Shows the function "feed" that the hourly call comes from this database.');
  end if;
end;
$$;

-- Asks the function `feed` to read every source. Without an address, as on a developer's computer,
-- nothing happens. The answer is ignored here: how it went is in editorial.sources.
create function editorial.start_feed_read()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_address text := (select decrypted_secret from vault.decrypted_secrets where name = 'feed_address');
  v_key text := (select decrypted_secret from vault.decrypted_secrets where name = 'feed_read_key');
begin
  if v_address is null or v_key is null then
    return;
  end if;
  perform net.http_post(
    url := v_address,
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Feed-Read-Key', v_key),
    -- Longer than the longest read. The default is a few seconds, which would cut it off.
    timeout_milliseconds := 140000
  );
end;
$$;

comment on function editorial.start_feed_read() is 'Run once an hour by the job "feed-read": asks the function "feed" to read every source (FR2.2).';

-- Where the function `feed` is. Called by every release (.github/workflows/ci.yml).
create function editorial.set_feed_address(p_address text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := (select id from vault.secrets where name = 'feed_address');
begin
  if coalesce(p_address ~ '^https://[^\s/?#@]+(/[^\s/?#]+)+$', false) is not true then
    raise exception 'The address of the function "feed" must start with https:// and have no slash at the end.'
      using errcode = '22023';
  end if;
  if v_id is null then
    perform vault.create_secret(p_address, 'feed_address', 'Where the hourly read calls the function "feed".');
  else
    perform vault.update_secret(v_id, p_address);
  end if;
  return 'The hourly read calls ' || p_address;
end;
$$;

-- Not on the hour, when many others run theirs.
select cron.schedule('feed-read', '17 * * * *', 'select editorial.start_feed_read()');

-- Helpers for the tool ---------------------------------------------------------------------------------

-- Corrected: the source has published a later version than the first one received (FR4.2).
create function editorial.analysis_status(p_analysis editorial.analyses)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_analysis.withdrawn_at is not null then 'withdrawn'
    when (
      select count(*) from editorial.analysis_versions v
      where v.analysis_id = p_analysis.id and v.status = 'published'
    ) > 1 then 'corrected'
    else 'new'
  end;
$$;

-- What the list, the reading page and the article's panel all show about an analysis.
create function editorial.analysis_json(p_analysis editorial.analyses)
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
    'withdrawn_at', p_analysis.withdrawn_at
  )
  from editorial.analysis_versions v
  join editorial.sources s on s.id = p_analysis.source_id
  where v.analysis_id = p_analysis.id and v.version = p_analysis.text_version;
$$;

-- The flag (FR6.3 to FR6.5): the analysis is withdrawn, and nobody has handled that since.
create function editorial.is_flagged(p_link editorial.article_analyses, p_withdrawn_at timestamptz)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_link.removed_at is null
    and p_withdrawn_at is not null
    and (p_link.handled_at is null or p_link.handled_at < p_withdrawn_at);
$$;

create function editorial.article_analyses_json(p_article uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      editorial.analysis_json(a) || jsonb_build_object(
        'linked_at', l.linked_at,
        'linked_by', linker.name,
        'handled_at', l.handled_at,
        'handled_by', handler.name,
        'flagged', editorial.is_flagged(l, a.withdrawn_at)
      )
      order by l.linked_at, l.id
    ),
    '[]')
  from editorial.article_analyses l
  join editorial.analyses a on a.id = l.analysis_id
  left join editorial.editors linker on linker.user_id = l.linked_by
  left join editorial.editors handler on handler.user_id = l.handled_by
  where l.article_id = p_article and l.removed_at is null;
$$;

-- What the tool calls --------------------------------------------------------------------------------------

-- Everything on the list page (FR4), the newest analysis first.
create function public.editorial_analyses()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return jsonb_build_object(
    'sources', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', s.id, 'name', s.name, 'read_at', s.read_at,
            'failed_at', s.failed_at, 'failure', s.failure, 'failure_detail', s.failure_detail)
          order by s.name, s.id),
        '[]')
      from editorial.sources s
    ),
    'analyses', (
      select coalesce(
        jsonb_agg(editorial.analysis_json(a) order by a.published_on desc, a.received_at desc, a.id), '[]')
      from editorial.analyses a
    ),
    'failures', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'source_name', s.name, 'external_id', f.external_id,
            'reason', f.reason, 'detail', f.detail, 'failed_at', f.failed_at)
          order by f.failed_at desc, f.external_id),
        '[]')
      from editorial.feed_failures f
      join editorial.sources s on s.id = f.source_id
    )
  );
end;
$$;

-- One analysis to read, or null when there is none with that id. The text is the latest one there is
-- (FR5.4). What was corrected or withdrawn, and why, is what the source says now.
create function public.editorial_analysis(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    select editorial.analysis_json(a) || jsonb_build_object(
      'version', a.text_version,
      'content', shown.content,
      'changes', latest.content -> 'changes',
      'articles', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', w.id, 'headline', w.headline, 'state', editorial.state_of(p),
              'flagged', editorial.is_flagged(l, a.withdrawn_at))
            order by l.linked_at, l.id),
          '[]')
        from editorial.article_analyses l
        join editorial.articles w on w.id = l.article_id
        left join public.articles p on p.id = w.id
        where l.analysis_id = a.id and l.removed_at is null
      )
    )
    from editorial.analyses a
    join editorial.analysis_versions shown on shown.analysis_id = a.id and shown.version = a.text_version
    join editorial.analysis_versions latest on latest.analysis_id = a.id and latest.version = a.current_version
    where a.id = p_id
  );
end;
$$;

-- The analyses that one article is linked to, in the order they were linked (FR6.2, FR6.3).
create function public.editorial_article_analyses(p_article uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return editorial.article_analyses_json(p_article);
end;
$$;

-- Adds or removes a link (FR6.1). Doing it twice changes nothing more. The article's own text,
-- label, publication and revision are untouched (FR6.6).
create function public.editorial_link_analysis(p_article uuid, p_analysis uuid, p_linked boolean)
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
  if not exists (select 1 from editorial.articles where id = p_article)
    or not exists (select 1 from editorial.analyses where id = p_analysis) then
    return jsonb_build_object('outcome', 'not_found');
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

-- Marks the flag on an article as handled, with who and when (FR6.4).
create function public.editorial_handle_withdrawal(p_article uuid, p_analysis uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
begin
  if not exists (
    select 1 from editorial.article_analyses
    where article_id = p_article and analysis_id = p_analysis and removed_at is null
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

-- As before, and whether an analysis that the article builds on has been withdrawn (FR6.3).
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
          'contributor_name', c.name,
          'state', state.name,
          'has_changes', editorial.has_changes(w, p),
          'published_at', case when state.name <> 'draft' then p.published_at end,
          'changed_at', change.changed_at,
          'flagged', exists (
            select 1
            from editorial.article_analyses l
            join editorial.analyses a on a.id = l.analysis_id
            where l.article_id = w.id and editorial.is_flagged(l, a.withdrawn_at)
          )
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

comment on function public.editorial_analyses() is 'Editor tool: received analyses, their sources and failed fetches (FR4).';
comment on function public.editorial_analysis(uuid) is 'Editor tool: one analysis with its text, evidence, corrections and linked articles (FR5, FR6.2).';
comment on function public.editorial_article_analyses(uuid) is 'Editor tool: the analyses that an article is linked to (FR6.2, FR6.3).';
comment on function public.editorial_link_analysis(uuid, uuid, boolean) is 'Editor tool: links an article to an analysis, or removes the link (FR6.1).';
comment on function public.editorial_handle_withdrawal(uuid, uuid) is 'Editor tool: marks the flag of a withdrawn analysis as handled (FR6.4).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. is_editor keeps its own grant to signed-in users.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.feed_sources(),
  public.feed_known(text),
  public.feed_store(text, jsonb),
  public.feed_fail(text, text, text, text),
  public.feed_read_done(text, text[], text, text),
  public.feed_check_key(text)
from public, anon, authenticated;

grant execute on function
  public.feed_sources(),
  public.feed_known(text),
  public.feed_store(text, jsonb),
  public.feed_fail(text, text, text, text),
  public.feed_read_done(text, text[], text, text),
  public.feed_check_key(text)
to service_role;

revoke execute on function
  public.editorial_analyses(),
  public.editorial_analysis(uuid),
  public.editorial_article_analyses(uuid),
  public.editorial_link_analysis(uuid, uuid, boolean),
  public.editorial_handle_withdrawal(uuid, uuid)
from public, anon;

grant execute on function
  public.editorial_analyses(),
  public.editorial_analysis(uuid),
  public.editorial_article_analyses(uuid),
  public.editorial_link_analysis(uuid, uuid, boolean),
  public.editorial_handle_withdrawal(uuid, uuid)
to authenticated;
