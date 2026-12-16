-- pgTAP tests for the two languages of a published analysis and for the coverage area that an article gets
-- from its source (US-0705, US-0706). Ids such as FR2.1 are those of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/analysis_languages.test.sql
-- Everything runs in one transaction that is rolled back. Who may call the functions is tried in
-- analysis_review.test.sql and perspective_drafts.test.sql: here everything is done as Anna, an editor,
-- by the owner of the tables.

begin;

create extension if not exists pgtap with schema extensions;

select plan(13);

-- What the migration left behind ---------------------------------------------------------------

select is(
  (select coverage_area from editorial.sources where id = 'riksdagsmonitor'), 'sverige',
  'FR2.1: analyses from Riksdagsmonitor are about Sweden');
select throws_ok(
  $$ update editorial.sources set coverage_area = 'norden' where id = 'riksdagsmonitor' $$, '23514', null,
  'FR2.2: a source can only have an area that articles can have');
select is(
  (select tgenabled::text from pg_trigger where tgrelid = 'public.articles'::regclass and tgname = 'articles_set_updated_at'), 'O',
  'FR1.5: articles say again when they are updated');

-- An editor, two sources and their analyses -------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at)
values ('e1000000-0000-4000-8000-000000000001', 'languages-anna@example.org', now(), now());
select editorial.add_editor('languages-anna@example.org', 'Anna Redaktör');
select set_config('request.jwt.claims', '{"role": "authenticated", "sub": "e1000000-0000-4000-8000-000000000001"}', true);
insert into editorial.sources (id, name, feed_url, coverage_area)
values ('languages-europe', 'Europakällan', 'https://example.org/feed/v1', 'europa');
insert into editorial.sources (id, name, feed_url)
values ('languages-none', 'Källan utan område', 'https://example.org/feed/v2');

create function pg_temp.id_of(p_external_id text) returns uuid language sql as $$
  select id from editorial.analyses where external_id = p_external_id;
$$;
-- Receives a version with text in both languages, and selects it.
create function pg_temp.receive(p_source text, p_external_id text, p_version text) returns void language plpgsql as $$
begin
  perform public.feed_store(p_source, jsonb_build_object(
    'id', p_external_id, 'version', repeat(p_version, 16), 'status', 'published', 'type', 'interpellations',
    'publishedOn', '2026-12-14', 'changedOn', '2026-12-15', 'covers', null,
    'languages', jsonb_build_object(
      'sv', jsonb_build_object('title', 'Titel ' || p_version, 'summary', null, 'pageUrl', 'https://example.org/sv', 'body', 'Text'),
      'en', jsonb_build_object('title', 'Title ' || p_version, 'summary', null, 'pageUrl', 'https://example.org/en', 'body', 'Text')),
    'documents', '[{"id": "HD1", "title": "Fråga", "url": "https://example.org/1"}]'::jsonb,
    'evidence', '{"status": "available", "specialists": [
      {"role": "r", "summary": null, "confidence": "low", "openQuestions": [], "findings": [
        {"statement": "s", "confidence": "low", "evidence": [{"source": "Riksdagen", "excerpt": null, "url": "https://example.org/r"}]}]}]}'::jsonb,
    'changes', '[]'::jsonb));
  perform public.editorial_decide(pg_temp.id_of(p_external_id), repeat(p_version, 16), 'selected', null);
end;
$$;
create function pg_temp.prepare(p_external_id text, p_version text, p_language text, p_id uuid) returns text language sql as $$
  select public.editorial_prepare_analysis(
    pg_temp.id_of(p_external_id), repeat(p_version, 16), p_language, p_id, 'sprak-' || p_language) ->> 'outcome';
$$;
-- A draft from asking to finished, as the function `write-draft` does it. Gives the article's id.
create function pg_temp.draft(p_external_id text, p_version text) returns uuid language plpgsql as $$
declare
  v_run uuid := (public.draft_start(
    'e1000000-0000-4000-8000-000000000001', pg_temp.id_of(p_external_id), repeat(p_version, 16), 'sv', 1, 'm', 0.1) ->> 'id')::uuid;
begin
  return (public.draft_finish(v_run, 'sprak-ledare', 'Rubrik', null, 'Text', '[]', 'm', 1, 1, 0.1) ->> 'id')::uuid;
end;
$$;
-- Saves an article with some changes and publishes it, as the tool does.
create function pg_temp.publish(p_id uuid, p_changes jsonb) returns text language plpgsql as $$
begin
  perform public.editorial_save(p_id, (w ->> 'revision')::integer, w || p_changes) from public.editorial_get(p_id) as w;
  return (select public.editorial_publish(p_id, (w ->> 'revision')::integer, 'publish') ->> 'outcome' from public.editorial_get(p_id) as w);
end;
$$;
create function pg_temp.area(p_id uuid) returns text language sql as $$
  select coverage_area from editorial.articles where id = p_id;
$$;

select pg_temp.receive('languages-europe', 'sprak-a', 'a');
select pg_temp.receive('languages-none', 'sprak-b', 'b');

-- Coverage area (FR2) ---------------------------------------------------------------------------------

select is(
  array[
    pg_temp.prepare('sprak-a', 'a', 'sv', 'e2000000-0000-4000-8000-000000000001'),
    pg_temp.prepare('sprak-a', 'a', 'en', 'e2000000-0000-4000-8000-000000000002'),
    pg_temp.prepare('sprak-b', 'b', 'sv', 'e2000000-0000-4000-8000-000000000003')],
  array['done', 'done', 'done'], 'An analysis is prepared in both languages, and one from the other source');
select is(
  array[pg_temp.area('e2000000-0000-4000-8000-000000000001'), pg_temp.area('e2000000-0000-4000-8000-000000000002')],
  array['europa', 'europa'], 'FR2.1: both have the coverage area of the source from the start');
select is(pg_temp.area('e2000000-0000-4000-8000-000000000003'), null, 'FR2.2: a source without an area gives none');
select is(pg_temp.area(pg_temp.draft('sprak-a', 'a')), 'europa', 'FR2.1: a draft that Claude has written gets it too');
-- The id first: without an article, the area would also be empty.
select is(
  (select array[(id is not null)::text, pg_temp.area(id)] from pg_temp.draft('sprak-b', 'b') as id),
  array['true', null], 'FR2.2: and none from a source without an area');

-- The same analysis in both languages (FR1.1, FR1.5) ----------------------------------------------------

select is(
  array[
    pg_temp.publish('e2000000-0000-4000-8000-000000000001', '{"sections": ["politik"], "coverage_area": "varlden"}'),
    pg_temp.publish('e2000000-0000-4000-8000-000000000002', '{"sections": ["politik"]}')],
  array['done', 'done'], 'Both languages are published');
select results_eq(
  $$ select language, coverage_area, (provenance #>> '{analysis,id}')::uuid from public.articles
     where id in ('e2000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000002') order by language $$,
  $$ values ('en', 'europa', pg_temp.id_of('sprak-a')), ('sv', 'varlden', pg_temp.id_of('sprak-a')) $$,
  'FR1.1, FR2.1: readers get the same id in both, and the area that an editor has changed it to');

-- As they were published before this release: without the id, and some time ago.
create function pg_temp.published() returns table (changed text, updated timestamptz, has_id boolean) language sql as $$
  select public.editorial_get(p.id) ->> 'sources_changed', p.updated_at, p.provenance #> '{analysis,id}' is not null
  from public.articles p
  where p.id in ('e2000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000002');
$$;
alter table public.articles disable trigger articles_set_updated_at;
update public.articles set provenance = provenance #- '{analysis,id}', updated_at = '2026-12-01T07:00:00Z'
where id in ('e2000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000002');
alter table public.articles enable trigger articles_set_updated_at;
select results_eq(
  'select * from pg_temp.published()',
  $$ values ('true', '2026-12-01T07:00:00Z'::timestamptz, false), ('true', '2026-12-01T07:00:00Z'::timestamptz, false) $$,
  'FR1.5: without the id, both would be shown as changed');

-- A copy of the block in 20261220090000_analysis_languages.sql.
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
select results_eq(
  'select * from pg_temp.published()',
  $$ values ('false', '2026-12-01T07:00:00Z'::timestamptz, true), ('false', '2026-12-01T07:00:00Z'::timestamptz, true) $$,
  'FR1.5: the migration gives them the id, and they are neither shown as changed nor updated');

-- An article that already exists (FR2.3) -------------------------------------------------------------------

update editorial.sources set coverage_area = 'sverige' where id = 'languages-europe';
select pg_temp.receive('languages-europe', 'sprak-a', 'c');
select pg_temp.prepare('sprak-a', 'c', language, null) from unnest(array['sv', 'en']) as language;
select results_eq(
  $$ select language, analysis_version, coverage_area from editorial.articles where analysis_id = pg_temp.id_of('sprak-a') order by language $$,
  $$ values ('en', repeat('c', 16), 'europa'), ('sv', repeat('c', 16), 'varlden') $$,
  'FR2.3: moved to a new version, each keeps the area it has');

select * from finish();

rollback;
