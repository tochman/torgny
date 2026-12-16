-- The two languages of a published analysis can find each other (US-0705), and an article made from
-- an analysis starts with the coverage area of its source (US-0706). Ids such as "languages FR1.1" are
-- those of this work's requirements.
--
-- The site, the tool and the functions that are live before this release keep working: what readers
-- see of an analysis gets one more field, its id, which they do not read (languages NFR3).
--
-- How to give a source its coverage area (languages FR2.2). This replaces the first step of "How to add a
-- source" in 20261217090000_source_analyses.sql. Run in Supabase's SQL editor, with europa, sverige or
-- varlden as the area, or null for none:
--   insert into editorial.sources (id, name, feed_url, coverage_area)
--   values ('eu-parliament-monitor', 'EU Parliament Monitor', 'https://example.org/feed/v1', 'europa');
-- To change it later. Articles that already exist keep the area they have (languages FR2.3):
--   update editorial.sources set coverage_area = 'europa' where id = 'eu-parliament-monitor';

-- Sources ------------------------------------------------------------------------------

alter table editorial.sources
  add column coverage_area text
    constraint sources_coverage_area_check
      check (coverage_area in ('europa', 'sverige', 'varlden'));

comment on column editorial.sources.coverage_area is 'What an article made from this source''s analyses is about from the start (languages FR2.1). Empty gives the article none. An editor can change it on each article.';

update editorial.sources set coverage_area = 'sverige' where id = 'riksdagsmonitor';

-- Existing functions: what readers see ----------------------------------------------------

-- As before, and an external analysis has its id, which is the same in both languages. That is how the
-- function `articles` finds the other one (languages FR1.1).
create or replace function editorial.provenance(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case
    when p_working.analysis_id is not null then (
      select jsonb_build_object('analysis', jsonb_build_object(
        'id', a.id,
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

-- The same id on what is already public, so that it gets the link too. editorial.sources_changed compares
-- the whole value: without this, editors would see every published analysis as changed. Nothing else in
-- it is renewed, and the articles do not count as updated, since nothing that readers see has changed
-- (languages FR1.5). In one block, so that the trigger can never be left off.
-- analysis_languages.test.sql has a copy of this block, to try it on a published article.
do $$
begin
  alter table public.articles disable trigger articles_set_updated_at;
  update public.articles p
  set provenance = jsonb_set(p.provenance, '{analysis,id}', to_jsonb(w.analysis_id))
  from editorial.articles w
  where w.id = p.id and w.analysis_id is not null and p.provenance -> 'analysis' is not null;
  alter table public.articles enable trigger articles_set_updated_at;
end;
$$;

-- Existing functions: making an article from an analysis --------------------------------------

-- As before, and a new article gets the coverage area of its source. One that is moved to another version
-- keeps the area it has (languages FR2.1, FR2.3).
create or replace function public.editorial_prepare_analysis(
  p_analysis uuid, p_version text, p_language text, p_id uuid, p_slug text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  a editorial.analyses;
  w editorial.articles;
  v_text jsonb;
  v_slug text := p_slug;
  v_number integer := 1;
begin
  select * into a from editorial.analyses where id = p_analysis for update;
  if a.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_language is null or p_language not in ('sv', 'en') then
    raise exception 'Unknown language.' using errcode = '22023';
  end if;
  if p_version is distinct from a.text_version then
    return jsonb_build_object('outcome', 'new_version');
  end if;
  if a.withdrawn_at is not null then
    return jsonb_build_object('outcome', 'withdrawn');
  end if;
  if editorial.current_decision(a) is distinct from 'selected' then
    return jsonb_build_object('outcome', 'not_selected');
  end if;
  select v.content #> array['languages', p_language] into v_text
  from editorial.analysis_versions v where v.analysis_id = a.id and v.version = a.text_version;
  if editorial.is_blank(v_text ->> 'body') then
    return jsonb_build_object('outcome', 'no_text');
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  select * into w from editorial.articles where analysis_id = a.id and language = p_language;
  if w.id is not null then
    w := editorial.lock_article(w.id);
    if w.analysis_version <> a.text_version then
      update editorial.articles set
        analysis_version = a.text_version,
        headline = v_text ->> 'title',
        standfirst = v_text ->> 'summary',
        body = v_text ->> 'body',
        revision = revision + 1,
        saved_by = v_editor,
        saved_at = now()
      where id = w.id;
    end if;
  else
    if p_id is null then
      raise exception 'An article needs an id.' using errcode = '22004';
    end if;
    if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_slug) > 200 then
      raise exception 'An article needs an address.' using errcode = '22023';
    end if;
    while editorial.slug_taken(v_slug, p_id) loop
      v_number := v_number + 1;
      v_slug := rtrim(left(p_slug, 190), '-') || '-' || v_number;
    end loop;
    insert into editorial.articles (
      id, slug, language, headline, standfirst, body, format, coverage_area, origin, analysis_id, analysis_version,
      created_by, saved_by
    )
    values (
      p_id, v_slug, p_language, v_text ->> 'title', v_text ->> 'summary', v_text ->> 'body', 'analysis',
      (select s.coverage_area from editorial.sources s where s.id = a.source_id),
      'external_analysis', a.id, a.text_version, v_editor, v_editor
    )
    returning * into w;
  end if;
  insert into editorial.article_analyses (article_id, analysis_id, linked_by)
  values (w.id, a.id, v_editor)
  on conflict (article_id, analysis_id) where removed_at is null do nothing;
  return jsonb_build_object('outcome', 'done', 'id', w.id);
end;
$$;

-- As before, and the article gets the coverage area of the source (languages FR2.1).
create or replace function public.draft_finish(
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
    id, slug, language, headline, standfirst, body, format, coverage_area, origin, contributor_id, created_by, saved_by
  )
  values (
    v_article, v_slug, r.language, p_headline, p_standfirst, p_body, 'editorial',
    (select s.coverage_area from editorial.analyses a join editorial.sources s on s.id = a.source_id where a.id = r.analysis_id),
    'editorial',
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
