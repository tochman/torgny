-- A piece that the job writes is an "Analys" and not a "Ledare" (US-0711, decided by the product owner
-- on 2026-12-16). It is still Torgny's opinion and marked as such. The format is still locked in the
-- tool: editorial_save compares it with the one that is stored.

-- As in 20261220090000_analysis_languages.sql, with the format "analysis".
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
    v_article, v_slug, r.language, p_headline, p_standfirst, p_body, 'analysis',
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

-- The pieces that are written already, also for readers. The address, the text and the time of
-- publication stay. The revision is raised, so that a page that is open in the tool cannot save the
-- old format over the new one.
update editorial.articles w set format = 'analysis', revision = w.revision + 1
where w.format = 'editorial' and exists (select 1 from editorial.draft_runs r where r.article_id = w.id);

update public.articles p set format = 'analysis'
where p.format = 'editorial' and exists (select 1 from editorial.draft_runs r where r.article_id = p.id);
