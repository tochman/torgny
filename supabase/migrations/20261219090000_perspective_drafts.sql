-- Drafts that Claude writes from a selected analysis when an editor asks for one (US-0711).
-- Ids such as "drafts FR4.2" are those of this work's requirements.
--
-- How it fits together:
--   * The tool calls the function `write-draft` with the editor's sign-in. That function calls
--     public.draft_*, which check again that a draft is possible and keep to the budget.
--   * Every attempt is a row in editorial.draft_runs, also a failed one. A finished one has made
--     exactly one article, and is never written to the article again (drafts FR4.4).
--   * That row is also what says that an article is written with the help of AI. No editor can
--     change it, and it is copied to what readers see at publication (drafts FR4.3, FR5.3).
--
-- How it is kept safe (drafts NFR1): as before. The new tables are in the closed schema `editorial`
-- with row security and no policies. public.draft_* can be run by the service role alone, and the
-- new public.editorial_* first check that the caller is an editor.
--
-- The site, the tool and the functions that are live before this release keep working: every answer
-- keeps its fields and gets new ones (drafts NFR7).
--
-- How to change the budget (drafts FR7.2). Run in Supabase's SQL editor, with the new amount in US
-- dollars per calendar month. It applies from the next draft:
--   update editorial.draft_budget set usd_per_month = 20;

-- Tables -------------------------------------------------------------------------------

create table editorial.draft_runs (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null,
  -- The version that the piece is written from (drafts FR4.2).
  version text not null,
  language text not null
    constraint draft_runs_language_check check (language in ('sv', 'en')),
  -- The version of the editorial line that the writer got (drafts FR1.5).
  line_version integer not null,
  status text not null default 'waiting'
    constraint draft_runs_status_check check (status in ('waiting', 'writing', 'finished', 'failed')),
  failure text
    constraint draft_runs_failure_check
      check (failure in (
        'ai_unavailable', 'ai_key', 'ai_refused', 'ai_incomplete', 'ai_timeout', 'invalid_answer',
        'not_stored', 'stopped'
      )),
  failure_detail text,
  requested_by uuid not null references editorial.editors (user_id),
  requested_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  model text not null,
  input_tokens bigint,
  output_tokens bigint,
  -- Empty as long as the cost is unknown. The highest possible one is then counted (drafts FR7.3).
  cost_usd numeric(12, 6)
    constraint draft_runs_cost_check check (cost_usd >= 0),
  max_cost_usd numeric(12, 6) not null
    constraint draft_runs_max_cost_check check (max_cost_usd > 0),
  -- Each factual claim with the documents and findings it points to (drafts FR3.5).
  claims jsonb
    constraint draft_runs_claims_check check (jsonb_typeof(claims) = 'array'),
  article_id uuid references editorial.articles (id),
  reviewed_version text,
  reviewed_by uuid references editorial.editors (user_id),
  reviewed_at timestamptz,
  constraint draft_runs_version_fkey
    foreign key (analysis_id, version) references editorial.analysis_versions (analysis_id, version),
  constraint draft_runs_reviewed_version_fkey
    foreign key (analysis_id, reviewed_version) references editorial.analysis_versions (analysis_id, version),
  constraint draft_runs_failed_check check ((status = 'failed') = (failure is not null)),
  constraint draft_runs_finished_check
    check ((status = 'finished') = (article_id is not null) and (article_id is null or claims is not null)),
  constraint draft_runs_reviewed_check
    check ((reviewed_version is null) = (reviewed_by is null) and (reviewed_by is null) = (reviewed_at is null))
);

comment on table editorial.draft_runs is 'Every attempt to write a draft from an analysis, also failed ones, with its cost (drafts FR2, FR7.1). A row with an article is the proof that the article is written with the help of AI (drafts FR4.3).';

-- One at a time for each analysis and language (drafts FR2.6).
create unique index draft_runs_active_key
  on editorial.draft_runs (analysis_id, language) where status in ('waiting', 'writing');
create unique index draft_runs_article_key on editorial.draft_runs (article_id);
create index draft_runs_requested_idx on editorial.draft_runs (requested_at);

create table editorial.draft_budget (
  -- One row, never more.
  only_row boolean primary key default true
    constraint draft_budget_only_row_check check (only_row),
  usd_per_month numeric(10, 2) not null
    constraint draft_budget_usd_check check (usd_per_month >= 0)
);

comment on table editorial.draft_budget is 'The highest cost in US dollars for drafts in a calendar month, Swedish time (drafts FR7.2). Change it with: update editorial.draft_budget set usd_per_month = 20;';

insert into editorial.draft_budget (usd_per_month) values (10);

alter table editorial.draft_runs enable row level security;
alter table editorial.draft_budget enable row level security;

-- Helpers: attempts ----------------------------------------------------------------------

-- As editorial.is_editor, for a person that the function `write-draft` asks about: it signs in as
-- the service role, so auth.uid() says nothing there. Keep the two in step.
create function editorial.is_editor_now(p_user uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from editorial.editors e
    join auth.users u on u.id = e.user_id
    where e.user_id = p_user
      and e.removed_at is null
      and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
  );
$$;

-- An attempt that has not finished in 8 minutes never will: Supabase stops a function after 400
-- seconds. It counts as failed everywhere, also before its row says so (drafts FR2.7).
create function editorial.is_given_up(p_run editorial.draft_runs)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_run.status in ('waiting', 'writing') and p_run.requested_at <= now() - interval '8 minutes';
$$;

-- What the month has cost so far, in Swedish time, and what is being written. An attempt whose cost
-- is not known counts with the highest possible one, so the budget cannot be passed unseen
-- (drafts FR7.2, FR7.3).
create function editorial.draft_cost()
returns numeric
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(coalesce(r.cost_usd, r.max_cost_usd)), 0)
  from editorial.draft_runs r
  where r.requested_at >= date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm'
    or (r.status in ('waiting', 'writing') and not editorial.is_given_up(r));
$$;

-- Why no draft can be written from this version, or null when one can (drafts FR2.1, FR3.2).
create function editorial.draft_refusal(p_editor uuid, p_analysis editorial.analyses, p_version text)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when editorial.is_editor_now(p_editor) is not true then 'refused'
    when p_analysis.id is null then 'not_found'
    when p_version is distinct from p_analysis.text_version then 'new_version'
    when p_analysis.withdrawn_at is not null then 'withdrawn'
    when editorial.current_decision(p_analysis) is distinct from 'selected' then 'not_selected'
    when not exists (
      select 1 from editorial.analysis_versions v
      where v.analysis_id = p_analysis.id and v.version = p_version
        and jsonb_path_exists(v.content, '$.evidence.specialists[*].findings[*]')
    ) then 'no_evidence'
  end;
$$;

-- Whether a link from an article to an analysis needs an editor's eyes. As before, when the analysis
-- is withdrawn. A piece that the job wrote from this analysis is also flagged when the source has
-- another version than the one it was written from, until an editor has reviewed that one
-- (drafts FR6.1, FR6.2, FR6.4). It is the source's current version that counts, since a withdrawal
-- is a new version without a text.
create function editorial.needs_review(p_link editorial.article_analyses, p_analysis editorial.analyses)
returns boolean
language sql
stable
set search_path = ''
as $$
  select editorial.is_flagged(p_link, p_analysis.withdrawn_at)
    or exists (
      select 1
      from editorial.draft_runs r
      where r.article_id = p_link.article_id
        and r.analysis_id = p_analysis.id
        and p_link.removed_at is null
        and p_analysis.current_version <> r.version
        and p_analysis.current_version is distinct from r.reviewed_version
    );
$$;

-- What the function `write-draft` calls --------------------------------------------------------

-- The analysis to write from, or why a draft is not possible (drafts FR2.1, FR3.2). Nothing is stored.
create function public.draft_material(p_editor uuid, p_analysis uuid, p_version text, p_language text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  a editorial.analyses;
  v_refusal text;
begin
  if p_language is null or p_language not in ('sv', 'en') then
    raise exception 'Unknown language.' using errcode = '22023';
  end if;
  select * into a from editorial.analyses where id = p_analysis;
  v_refusal := editorial.draft_refusal(p_editor, a, p_version);
  if v_refusal is not null then
    return jsonb_build_object('outcome', v_refusal);
  end if;
  return (
    select jsonb_build_object('outcome', 'ready', 'source_name', s.name, 'content', v.content)
    from editorial.analysis_versions v
    join editorial.sources s on s.id = a.source_id
    where v.analysis_id = a.id and v.version = p_version
  );
end;
$$;

-- Starts an attempt, or says why not. Outcomes besides "started" and those of draft_material:
--   running  one is being written already, for this analysis and language (drafts FR2.6)
--   budget   the highest possible cost does not fit in what is left of the month (drafts FR7.3)
-- The analysis is locked first, as everywhere, and then the budget, so that two attempts cannot
-- both fit in the same money.
create function public.draft_start(
  p_editor uuid, p_analysis uuid, p_version text, p_language text, p_line_version integer, p_model text,
  p_max_cost numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a editorial.analyses;
  v_refusal text;
  v_budget numeric;
  v_id uuid;
begin
  if p_language is null or p_language not in ('sv', 'en') then
    raise exception 'Unknown language.' using errcode = '22023';
  end if;
  select * into a from editorial.analyses where id = p_analysis for update;
  v_refusal := editorial.draft_refusal(p_editor, a, p_version);
  if v_refusal is not null then
    return jsonb_build_object('outcome', v_refusal);
  end if;

  select usd_per_month into v_budget from editorial.draft_budget for update;
  update editorial.draft_runs r set status = 'failed', failure = 'stopped', finished_at = now()
  where editorial.is_given_up(r);
  if exists (
    select 1 from editorial.draft_runs
    where analysis_id = a.id and language = p_language and status in ('waiting', 'writing')
  ) then
    return jsonb_build_object('outcome', 'running');
  end if;
  -- Without a budget there is no money to spend.
  if editorial.draft_cost() + p_max_cost > coalesce(v_budget, 0) then
    return jsonb_build_object('outcome', 'budget');
  end if;

  insert into editorial.draft_runs (analysis_id, version, language, line_version, requested_by, model, max_cost_usd)
  values (a.id, p_version, p_language, p_line_version, p_editor, p_model, p_max_cost)
  returning id into v_id;
  return jsonb_build_object('outcome', 'started', 'id', v_id);
end;
$$;

-- Says that the writing has begun. False when the attempt is no longer waiting: then nothing is to
-- be written, and no money spent.
create function public.draft_writing(p_run uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update editorial.draft_runs r set status = 'writing', started_at = now()
  where r.id = p_run and r.status = 'waiting' and not editorial.is_given_up(r);
  return found;
end;
$$;

-- Records that an attempt failed, and why. Without a known cost, the highest possible one stays
-- booked (drafts FR7.3). An attempt that has been given up already only gets its cost.
create function public.draft_fail(
  p_run uuid, p_failure text, p_detail text, p_model text, p_input bigint, p_output bigint, p_cost numeric
)
returns void
language sql
security definer
set search_path = ''
as $$
  update editorial.draft_runs r set
    status = 'failed',
    failure = coalesce(r.failure, case when editorial.is_given_up(r) then 'stopped' else p_failure end),
    failure_detail = coalesce(r.failure_detail, left(p_detail, 300)),
    finished_at = coalesce(r.finished_at, now()),
    model = coalesce(p_model, r.model),
    input_tokens = coalesce(p_input, r.input_tokens),
    output_tokens = coalesce(p_output, r.output_tokens),
    cost_usd = coalesce(p_cost, r.cost_usd)
  where r.id = p_run and r.status <> 'finished';
$$;

-- Makes the article, links it to its analysis and finishes the attempt, all or nothing (drafts FR4.1,
-- FR4.2). The address has been proposed from the headline; "-2" and so on is added when it is taken.
-- A new version or a withdrawal in the meantime does not stop it: the article is then flagged from
-- the start (drafts FR6.1). Outcomes:
--   done      the article exists. Sent again, the answer is the same and nothing is written twice
--   given_up  the attempt took too long or had failed. No article is made, but the cost is kept
create function public.draft_finish(
  p_run uuid, p_slug text, p_headline text, p_standfirst text, p_body text, p_claims jsonb,
  p_model text, p_input bigint, p_output bigint, p_cost numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r editorial.draft_runs;
  v_slug text := p_slug;
  v_number integer := 1;
  v_article uuid := gen_random_uuid();
begin
  -- The analysis first, as everywhere, so that a new version cannot arrive in the middle.
  perform 1
  from editorial.analyses a
  where a.id = (select analysis_id from editorial.draft_runs where id = p_run)
  for update;
  select * into r from editorial.draft_runs where id = p_run for update;
  if r.id is null then
    raise exception 'There is no such attempt.' using errcode = '22023';
  end if;
  if r.status = 'finished' then
    return jsonb_build_object('outcome', 'done', 'id', r.article_id);
  end if;
  if r.status = 'failed' or editorial.is_given_up(r) then
    perform public.draft_fail(p_run, 'stopped', null, p_model, p_input, p_output, p_cost);
    return jsonb_build_object('outcome', 'given_up');
  end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_slug) > 200 then
    raise exception 'An article needs an address.' using errcode = '22023';
  end if;
  if editorial.is_blank(p_headline) or editorial.is_blank(p_body) or jsonb_typeof(p_claims) is distinct from 'array' then
    raise exception 'A draft needs a headline, a text and its claims.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  while editorial.slug_taken(v_slug, v_article) loop
    v_number := v_number + 1;
    v_slug := rtrim(left(p_slug, 190), '-') || '-' || v_number;
  end loop;
  insert into editorial.articles (
    id, slug, language, headline, standfirst, body, format, origin, contributor_id, created_by, saved_by
  )
  values (
    v_article, v_slug, r.language, p_headline, p_standfirst, p_body, 'editorial', 'editorial',
    (select c.id from public.contributors c where c.slug = 'torgnys-redaktion'),
    r.requested_by, r.requested_by
  );
  insert into editorial.article_analyses (article_id, analysis_id, linked_by)
  values (v_article, r.analysis_id, r.requested_by);
  update editorial.draft_runs set
    status = 'finished',
    finished_at = now(),
    article_id = v_article,
    claims = p_claims,
    model = coalesce(p_model, model),
    input_tokens = p_input,
    output_tokens = p_output,
    cost_usd = p_cost
  where id = r.id;
  return jsonb_build_object('outcome', 'done', 'id', v_article);
end;
$$;

-- What the tool calls -----------------------------------------------------------------------------

-- The latest attempt for each language, and the month's cost and budget (drafts FR2.5, FR7.4).
create function public.editorial_drafts(p_analysis uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return jsonb_build_object(
    'drafts', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'language', r.language,
            'state', case when given_up.yes then 'failed' else r.status end,
            'failure', case when given_up.yes then 'stopped' else r.failure end,
            'requested_at', r.requested_at,
            'requested_by', e.name,
            'article_id', r.article_id)
          order by r.language desc),
        '[]')
      from (
        select distinct on (language) *
        from editorial.draft_runs
        where analysis_id = p_analysis
        -- One that is being written is always the latest. Two can have the same time only in a test.
        order by language, (status in ('waiting', 'writing')) desc, requested_at desc, finished_at desc nulls last, id
      ) as latest
      join editorial.draft_runs r on r.id = latest.id
      join editorial.editors e on e.user_id = r.requested_by
      cross join lateral (select editorial.is_given_up(r) as yes) as given_up
    ),
    'month_cost_usd', editorial.draft_cost(),
    'budget_usd', (select usd_per_month from editorial.draft_budget)
  );
end;
$$;

-- An editor has looked at what the source says now, and the piece still holds or has been changed
-- (drafts FR6.2). The flag is gone until the next version. A withdrawal is handled at the same time.
-- Outcomes besides "done":
--   not_found    there is no such article, or the job did not write it
--   new_version  the source has yet another version than the one the editor was shown
create function public.editorial_review_draft(p_article uuid, p_version text)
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

-- Existing functions: what readers see ----------------------------------------------------------------

-- As before. A piece that the job wrote also says that it is written with the help of AI and from
-- which editorial line, and shows its own analysis in the version it was written from, also when a
-- newer one has arrived (drafts FR4.2, FR5.1).
create or replace function editorial.provenance(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case
    when p_working.analysis_id is not null then (
      select jsonb_build_object('analysis', jsonb_build_object(
        'source', s.name,
        'page_url', case when editorial.is_safe_address(page.address) then page.address end,
        'published_on', v.content ->> 'publishedOn',
        'changed_on', v.content ->> 'changedOn',
        'covers', v.content -> 'covers',
        'version', v.version,
        'documents', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'id', r.name, 'title', r.title, 'url', case state.name when 'available' then r.address end, 'state', state.name)
              order by r.place),
            '[]')
          from editorial.references_of(v.content) as r
          cross join lateral (select editorial.reference_state(v.analysis_id, r.address) as name) as state
          where r.kind = 'document'
        ),
        'finding_sources', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'name', r.name, 'url', case state.name when 'available' then r.address end, 'state', state.name)
              order by r.place),
            '[]')
          from editorial.references_of(v.content) as r
          cross join lateral (select editorial.reference_state(v.analysis_id, r.address) as name) as state
          where r.kind = 'finding_source'
        )
      ))
      from editorial.analysis_versions v
      join editorial.analyses a on a.id = v.analysis_id
      join editorial.sources s on s.id = a.source_id
      cross join lateral (select v.content #>> array['languages', p_working.language, 'pageUrl'] as address) as page
      where v.analysis_id = p_working.analysis_id and v.version = p_working.analysis_version
    )
    -- Only Torgny's own articles are said to build on an analysis.
    when p_working.origin <> 'external_analysis' then nullif(
      coalesce((
        select jsonb_build_object('built_on', jsonb_agg(
          jsonb_build_object(
            'id', a.id,
            'title', v.content #>> array['languages', shown.language, 'title'],
            'language', shown.language,
            'source', s.name,
            'version', v.version,
            'page_url', case when editorial.is_safe_address(page.address) then page.address end
          )
          order by l.linked_at, l.id
        ))
        from editorial.article_analyses l
        join editorial.analyses a on a.id = l.analysis_id
        join editorial.sources s on s.id = a.source_id
        left join editorial.draft_runs r on r.article_id = l.article_id and r.analysis_id = l.analysis_id
        join editorial.analysis_versions v on v.analysis_id = a.id and v.version = coalesce(r.version, a.text_version)
        -- The article's language if the analysis has a title in it, and otherwise the other one.
        cross join lateral (
          select lang.code as language
          from unnest(array['sv', 'en']) as lang (code)
          where v.content #>> array['languages', lang.code, 'title'] is not null
          order by (lang.code = coalesce(p_working.language, 'sv')) desc
          limit 1
        ) as shown
        cross join lateral (select v.content #>> array['languages', shown.language, 'pageUrl'] as address) as page
        where l.article_id = p_working.id and l.removed_at is null
        having count(*) > 0
      ), '{}')
      || coalesce((
        select jsonb_build_object('ai', jsonb_build_object('line_version', r.line_version))
        from editorial.draft_runs r
        where r.article_id = p_working.id
      ), '{}'),
      '{}')
  end;
$$;

comment on column public.articles.provenance is 'The sources that readers see, as they were at publication (review FR5.4): "analysis" for an external analysis, "built_on" for an article of Torgny''s own, and "ai" for one that is written with the help of AI (drafts FR5.1). Null when there is nothing to show.';

-- Existing functions: what the tool shows ---------------------------------------------------------------

-- As before, and a piece that the job wrote is also flagged by a new version (drafts FR6.1).
create or replace function editorial.article_analyses_json(p_article uuid)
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
        'flagged', editorial.needs_review(l, a)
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

-- As before, with the same flag.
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
      join editorial.articles w on w.id = l.article_id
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

-- As before, and for a piece that the job wrote: from what, with which claims, and whether the
-- source has changed since (drafts FR3.5, FR4.3, FR6.2).
create or replace function editorial.article_json(p_id uuid)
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
    'released_by', release.name,
    'analysis', (
      select jsonb_build_object('id', a.id, 'version', w.analysis_version, 'source_name', s.name)
      from editorial.analyses a
      join editorial.sources s on s.id = a.source_id
      where a.id = w.analysis_id
    ),
    'draft', (
      select jsonb_build_object(
        'analysis', jsonb_build_object('id', a.id, 'source_name', s.name, 'withdrawn', a.withdrawn_at is not null),
        'written_from', r.version,
        'newest_version', a.current_version,
        'flagged', coalesce((
          select editorial.needs_review(l, a)
          from editorial.article_analyses l
          where l.article_id = w.id and l.analysis_id = a.id and l.removed_at is null
        ), false),
        'claims', r.claims,
        'marked_claims', (
          select count(*) from jsonb_array_elements(r.claims) as claim where claim -> 'supported' = 'false'
        ),
        'model', r.model,
        'line_version', r.line_version
      )
      from editorial.draft_runs r
      join editorial.analyses a on a.id = r.analysis_id
      join editorial.sources s on s.id = a.source_id
      where r.article_id = w.id
    ),
    'provenance', editorial.provenance(w),
    'sources_changed', editorial.sources_changed(w, p)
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

-- As before, and whether the article is written with the help of AI (drafts FR4.3). The flag also
-- counts a new version of what such a piece was written from (drafts FR6.1).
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
          'written_with_ai', exists (select 1 from editorial.draft_runs r where r.article_id = w.id)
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
  );
end;
$$;

-- Existing functions: saving and publishing ----------------------------------------------------------------

-- As before, and a piece that the job wrote cannot become public for the first time when its
-- analysis is withdrawn (drafts FR4.6).
-- Field names, reasons and order are the same as in src/editorial/publishCheck.ts. The tool does not
-- make the checks of the analysis: only the database knows how it is right now.
create or replace function editorial.publish_problems(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with problems (place, nth, field, reason, detail) as (
    select 0, 0::bigint, 'analysis',
      case
        when a.withdrawn_at is not null then 'withdrawn'
        when p_working.analysis_version <> a.text_version then 'new_version'
        else 'not_selected'
      end,
      null::text
    from editorial.analyses a
    left join public.articles p on p.id = p_working.id
    where a.id = p_working.analysis_id
      and (editorial.state_of(p) <> 'published'
        or editorial.public_analysis_version(p) is distinct from p_working.analysis_version)
      and (a.withdrawn_at is not null
        or p_working.analysis_version <> a.text_version
        or editorial.current_decision(a) is distinct from 'selected')
    union all
    select 0, 1, 'analysis', 'withdrawn', null
    from editorial.draft_runs r
    join editorial.analyses a on a.id = r.analysis_id
    where r.article_id = p_working.id and p_working.first_published_at is null and a.withdrawn_at is not null
    union all
    select 1, 0, 'headline', 'missing', null
    where p_working.analysis_id is null and editorial.is_blank(p_working.headline)
    union all
    select 2, 0, 'body', 'missing', null where p_working.analysis_id is null and editorial.is_blank(p_working.body)
    union all
    select 2, found.nth, 'body', found.reason, found.detail
    from editorial.body_problems(p_working.body) with ordinality as found (reason, detail, nth)
    where p_working.analysis_id is null
    union all
    select 3, 0, 'language', 'missing', null where p_working.language is null
    union all
    select 4, 0, 'contributor_id', 'missing', null
    where p_working.analysis_id is null and p_working.contributor_id is null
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

-- As before. On a piece that the job wrote, the format "Ledare" and the label "Redaktionellt" cannot
-- be changed either: the text before it says that it is Torgny's opinion (drafts FR5.1, FR5.3).
create or replace function public.editorial_save(p_id uuid, p_revision integer, p_article jsonb)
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
  v_text_changed boolean := false;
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

  if w.analysis_id is not null then
    v_text_changed := (n.headline, n.standfirst, n.body, n.language, n.format, n.contributor_id, n.origin)
      is distinct from (
        editorial.line(to_jsonb(w), 'headline'), editorial.line(to_jsonb(w), 'standfirst'),
        replace(replace(w.body, E'\r\n', E'\n'), E'\r', E'\n'), w.language, w.format, w.contributor_id, w.origin);
    if not v_text_changed then
      n.headline := w.headline;
      n.standfirst := w.standfirst;
      n.body := w.body;
    end if;
  end if;

  -- The only thing that a draft needs is a headline (FR3.3). The limits stop mistakes such as a
  -- whole document pasted in the wrong field. The text of an analysis is not checked: it is either
  -- the one that was received, or refused below.
  select coalesce(jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', null) order by place), '[]')
  into v_problems
  from (
    select 0 as place, 'headline' as field, 'missing' as reason where n.headline is null and w.analysis_id is null
    union all
    select place, field, 'too_long'
    from (values
      (1, 'headline', n.headline, 300), (2, 'standfirst', n.standfirst, 2000), (3, 'body', n.body, 200000),
      (4, 'topic', n.topic, 200), (5, 'lead_image_url', n.lead_image_url, 2000),
      (6, 'lead_image_alt', n.lead_image_alt, 1000), (7, 'lead_image_credit', n.lead_image_credit, 300)
    ) as limits (place, field, value, longest)
    where char_length(value) > longest and (w.analysis_id is null or place > 3)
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

  -- The tool can neither set nor remove the labels for sponsored and external content (FR3.5), nor
  -- change what came from the source of an analysis (review FR4.3), nor what a piece that the job
  -- wrote is presented as.
  if v_text_changed or (n.origin is distinct from coalesce(w.origin, 'editorial')
    and (n.origin not in ('editorial', 'contributor') or w.origin in ('sponsored', 'external_analysis')))
    or ((n.format, n.origin) is distinct from (w.format, w.origin)
      and exists (select 1 from editorial.draft_runs r where r.article_id = w.id)) then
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

-- As before, for p_action see 20261216090000_editor_tool.sql. A piece that the job wrote cannot be
-- scheduled before it has been public once, for the same reason as an external analysis: it would
-- become public by time alone, also if its analysis was withdrawn in between (drafts FR4.6).
create or replace function public.editorial_publish(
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
  -- The analysis first, as everywhere, so that no new version or withdrawal arrives in the middle.
  perform 1
  from editorial.analyses a
  where a.id in (
    select own.analysis_id from editorial.articles own where own.id = p_id
    union all
    select r.analysis_id from editorial.draft_runs r where r.article_id = p_id
  )
  for update of a;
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
    if w.analysis_id is not null or (w.first_published_at is null
      and exists (select 1 from editorial.draft_runs r where r.article_id = w.id)) then
      return jsonb_build_object('outcome', 'problems', 'problems', jsonb_build_array(
        jsonb_build_object('field', 'analysis', 'reason', 'no_schedule', 'detail', null)));
    end if;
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
    values (p_id, 'scheduled', v_editor, p_publish_at, editorial.published_copy(p));
  else
    v_problems := editorial.publish_problems(w);
    if v_problems <> '[]' then
      return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
    end if;
    v_at := case p_action when 'publish' then now() when 'schedule' then p_publish_at else p.published_at end;
    perform editorial.release(w, v_at);
    select * into p from public.articles where id = p_id;
    insert into editorial.article_events (article_id, action, actor, publish_at, content)
    values (
      p_id,
      case when p_action = 'publish' then 'published'
        when v_state = 'published' then 'changes_published'
        else 'scheduled' end,
      v_editor, v_at, editorial.published_copy(p)
    );
  end if;

  update editorial.articles set
    revision = revision + 1,
    first_published_at = case when p_action = 'publish' then coalesce(first_published_at, now()) else first_published_at end
  where id = p_id;
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

-- As before. The link to the analysis that the job wrote a piece from cannot be removed: readers must
-- see what it builds on (drafts FR5.2). Other links can.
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
  if not exists (select 1 from editorial.articles where id = p_article)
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

comment on function public.draft_material(uuid, uuid, text, text) is 'Function "write-draft" only: the analysis to write from, or why a draft is not possible (drafts FR2.1).';
comment on function public.draft_start(uuid, uuid, text, text, integer, text, numeric) is 'Function "write-draft" only: starts an attempt within the budget (drafts FR2.6, FR7.3).';
comment on function public.draft_writing(uuid) is 'Function "write-draft" only: says that the writing has begun (drafts FR2.5).';
comment on function public.draft_finish(uuid, text, text, text, text, jsonb, text, bigint, bigint, numeric) is 'Function "write-draft" only: makes the article and finishes the attempt (drafts FR4.1).';
comment on function public.draft_fail(uuid, text, text, text, bigint, bigint, numeric) is 'Function "write-draft" only: records a failed attempt and its cost (drafts FR2.5, FR7.1).';
comment on function public.editorial_drafts(uuid) is 'Editor tool: the latest attempts to write from an analysis, and the month''s cost and budget (drafts FR2.5, FR7.4).';
comment on function public.editorial_review_draft(uuid, text) is 'Editor tool: marks the source''s newest version as reviewed for a piece that the job wrote (drafts FR6.2).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. is_editor keeps its own grant to signed-in users.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.draft_material(uuid, uuid, text, text),
  public.draft_start(uuid, uuid, text, text, integer, text, numeric),
  public.draft_writing(uuid),
  public.draft_finish(uuid, text, text, text, text, jsonb, text, bigint, bigint, numeric),
  public.draft_fail(uuid, text, text, text, bigint, bigint, numeric)
from public, anon, authenticated;

grant execute on function
  public.draft_material(uuid, uuid, text, text),
  public.draft_start(uuid, uuid, text, text, integer, text, numeric),
  public.draft_writing(uuid),
  public.draft_finish(uuid, text, text, text, text, jsonb, text, bigint, bigint, numeric),
  public.draft_fail(uuid, text, text, text, bigint, bigint, numeric)
to service_role;

revoke execute on function
  public.editorial_drafts(uuid),
  public.editorial_review_draft(uuid, text)
from public, anon;

grant execute on function
  public.editorial_drafts(uuid),
  public.editorial_review_draft(uuid, text)
to authenticated;
