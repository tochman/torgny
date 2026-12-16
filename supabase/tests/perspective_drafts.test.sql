-- pgTAP tests for the drafts that Claude writes from a selected analysis (US-0711). Ids such as
-- FR4.2 are those of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/perspective_drafts.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time passes by
-- moving an attempt back in time.
-- editor_tool.test.sql tries every editorial_* function, also the new ones, as a visitor, a signed-in
-- person who is not an editor, and a removed, deleted or blocked one.

begin;

create extension if not exists pgtap with schema extensions;

select plan(63);

-- People, analyses and helpers ------------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('d1000000-0000-4000-8000-000000000001', 'drafts-anna@example.org', now(), now()),
  ('d1000000-0000-4000-8000-000000000002', 'drafts-bertil@example.org', now(), now()),
  ('d1000000-0000-4000-8000-000000000003', 'drafts-nobody@example.org', now(), now()),
  ('d1000000-0000-4000-8000-000000000004', 'drafts-removed@example.org', now(), now()),
  ('d1000000-0000-4000-8000-000000000005', 'drafts-blocked@example.org', now(), now());
select editorial.add_editor('drafts-anna@example.org', 'Anna Redaktör');
select editorial.add_editor('drafts-bertil@example.org', 'Bertil Redaktör');
select editorial.add_editor('drafts-removed@example.org', 'Cecilia');
select editorial.add_editor('drafts-blocked@example.org', 'David');
select editorial.remove_editor('drafts-removed@example.org');
update auth.users set banned_until = now() + interval '1 day' where email = 'drafts-blocked@example.org';
insert into editorial.sources (id, name, feed_url) values ('drafts-source', 'Utkastkällan', 'https://example.org/feed/v1');

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('d1000000-0000-4000-8000-00000000000' || case p_who
    when 'anna' then '1' when 'bertil' then '2' when 'nobody' then '3' when 'removed' then '4' when 'blocked' then '5' end)::uuid;
$$;
create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      when 'service' then '{"role":"service_role"}'
      else json_build_object('role', 'authenticated', 'sub', pg_temp.person(p_who))::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' when 'service' then 'service_role' else 'authenticated' end, true);
$$;

create function pg_temp.analysis(p_id text, p_version text, p_changes jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object(
    'id', p_id, 'version', repeat(p_version, 16), 'status', 'published', 'type', 'interpellations',
    'publishedOn', '2026-12-14', 'changedOn', '2026-12-15', 'covers', '{"start": "2026-12-01", "end": "2026-12-14"}'::jsonb,
    'languages', jsonb_build_object(
      'sv', jsonb_build_object('title', 'Titel ' || p_version, 'summary', 'Ingress', 'pageUrl', 'https://example.org/sv/' || p_version, 'body', 'Text'),
      'en', jsonb_build_object('title', 'Title ' || p_version, 'summary', null, 'pageUrl', 'https://example.org/en/' || p_version, 'body', 'Text')),
    'documents', '[{"id": "HD10458", "title": "Interpellation", "url": "https://example.org/1"}]'::jsonb,
    'evidence', '{"status": "available", "specialists": [
      {"role": "r", "summary": null, "confidence": "low", "openQuestions": [], "findings": [
        {"statement": "s", "confidence": "low", "evidence": [{"source": "Riksdagen", "excerpt": null, "url": "https://example.org/r"}]}]}]}'::jsonb,
    'changes', '[]'::jsonb
  ) || p_changes;
$$;
create function pg_temp.withdrawn(p_id text, p_version text) returns jsonb language sql as $$
  select pg_temp.analysis(p_id, p_version, '{"status": "withdrawn", "languages": {"sv": null, "en": null},
    "changes": [{"on": "2026-12-16", "kind": "withdrawn", "reason": "Fel källa"}]}');
$$;
create function pg_temp.receive(p_content jsonb) returns text language plpgsql as $$
declare
  v_answer text;
begin
  perform pg_temp.become('service');
  v_answer := public.feed_store('drafts-source', p_content);
  perform pg_temp.become('anna');
  return v_answer;
end;
$$;
create function pg_temp.id_of(p_external_id text) returns uuid language sql as $$
  select (item ->> 'id')::uuid from jsonb_array_elements(public.editorial_analyses() -> 'analyses') as item
  where item ->> 'external_id' = p_external_id;
$$;
create function pg_temp.decide(p_external_id text, p_version text, p_decision text) returns text language sql as $$
  select public.editorial_decide(pg_temp.id_of(p_external_id), repeat(p_version, 16), p_decision, null) ->> 'outcome';
$$;

-- What the function `write-draft` does, as the service role. Each goes back to being Anna.
create function pg_temp.material(p_external_id text, p_version text, p_who text default 'anna', p_language text default 'sv')
returns jsonb language plpgsql as $$
declare
  v_analysis uuid := pg_temp.id_of(p_external_id);
  v_answer jsonb;
begin
  perform pg_temp.become('service');
  v_answer := public.draft_material(pg_temp.person(p_who), v_analysis, repeat(p_version, 16), p_language);
  perform pg_temp.become('anna');
  return v_answer;
end;
$$;
create function pg_temp.start(
  p_external_id text, p_version text, p_language text default 'sv', p_max_cost numeric default 0.5, p_who text default 'anna'
)
returns jsonb language plpgsql as $$
declare
  v_analysis uuid := pg_temp.id_of(p_external_id);
  v_answer jsonb;
begin
  perform pg_temp.become('service');
  v_answer := public.draft_start(pg_temp.person(p_who), v_analysis, repeat(p_version, 16), p_language, 1, 'claude-opus-5-5', p_max_cost);
  perform pg_temp.become('anna');
  return v_answer;
end;
$$;
create function pg_temp.finish(p_run uuid, p_headline text default 'En rubrik', p_slug text default 'utkast-test') returns jsonb language plpgsql as $$
declare
  v_answer jsonb;
begin
  perform pg_temp.become('service');
  v_answer := public.draft_finish(p_run, p_slug, p_headline, 'En ingress', 'Texten.',
    '[{"claim": "Med stöd", "supported": true, "pointers": [{"kind": "document", "id": "HD10458", "title": null, "url": "https://example.org/1"}]},
      {"claim": "Utan stöd", "supported": false, "pointers": []}]',
    'claude-opus-5-5', 10000, 4000, 0.12);
  perform pg_temp.become('anna');
  return v_answer;
end;
$$;
create function pg_temp.fail(p_run uuid, p_failure text, p_cost numeric default null) returns void language plpgsql as $$
begin
  perform pg_temp.become('service');
  perform public.draft_fail(p_run, p_failure, 'detalj', null, null, null, p_cost);
  perform pg_temp.become('anna');
end;
$$;
-- What the analysis page shows about the drafts in one language.
create function pg_temp.shown(p_external_id text, p_language text default 'sv') returns jsonb language sql as $$
  select item from jsonb_array_elements(public.editorial_drafts(pg_temp.id_of(p_external_id)) -> 'drafts') as item
  where item ->> 'language' = p_language;
$$;
create function pg_temp.listed(p_id uuid) returns jsonb language sql as $$
  select item from jsonb_array_elements(public.editorial_list()) as item where item ->> 'id' = p_id::text;
$$;
create function pg_temp.save(p_id uuid, p_changes jsonb) returns jsonb language sql as $$
  select public.editorial_save(p_id, (w ->> 'revision')::integer, w || p_changes) from public.editorial_get(p_id) as w;
$$;
create function pg_temp.publish(p_id uuid, p_action text, p_at timestamptz default null) returns jsonb language sql as $$
  select public.editorial_publish(p_id, (w ->> 'revision')::integer, p_action, p_at) from public.editorial_get(p_id) as w;
$$;
create function pg_temp.read(p_id uuid) returns jsonb language plpgsql as $$
declare
  v_row jsonb;
begin
  perform pg_temp.become('visitor');
  select to_jsonb(a) into v_row from public.articles a where a.id = p_id;
  perform pg_temp.become('anna');
  return v_row;
end;
$$;

select pg_temp.receive(pg_temp.analysis('utkast-a', 'a'));
select pg_temp.receive(pg_temp.analysis('utkast-b', 'b'));
select pg_temp.receive(pg_temp.analysis('utkast-utan', 'c', '{"evidence": {"status": "not-available"}}'));

-- Access (NFR1) --------------------------------------------------------------------------------------

reset role;
select is_empty(
  $$ select t.name, r.name from unnest(array['draft_runs', 'draft_budget']) as t (name)
     cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where has_table_privilege(r.name, 'editorial.' || t.name, 'select, insert, update, delete') $$,
  'NFR1: no role can reach the new tables'
);
select is_empty(
  $$ select relname from pg_class where oid in ('editorial.draft_runs'::regclass, 'editorial.draft_budget'::regclass)
       and not relrowsecurity $$,
  'NFR1: and row security is on'
);
select results_eq(
  $$ select p.proname::text collate "default", string_agg(r.name, ' ' order by r.name)
     from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where p.pronamespace = 'public'::regnamespace and p.proname like 'draft\_%' and has_function_privilege(r.name, p.oid, 'execute')
     group by 1 order by 1 $$,
  $$ values ('draft_fail', 'service_role'), ('draft_finish', 'service_role'), ('draft_material', 'service_role'),
       ('draft_start', 'service_role'), ('draft_writing', 'service_role') $$,
  'NFR1: only the job may run the functions of the job'
);
select is_empty(
  $$ select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
       and p.proname in ('editorial_drafts', 'editorial_review_draft') and has_function_privilege('anon', p.oid, 'execute') $$,
  'NFR1: a visitor may not run the new functions of the tool'
);
select pg_temp.become('visitor');
select throws_ok($$ select public.editorial_drafts(gen_random_uuid()) $$, '42501', null, 'NFR1: a visitor cannot see drafts and costs');
select pg_temp.become('nobody');
select throws_ok($$ select public.editorial_drafts(gen_random_uuid()) $$, '42501', null, 'NFR1: nor a signed-in person who is not an editor');
select throws_ok($$ select public.editorial_review_draft(gen_random_uuid(), 'x') $$, '42501', null, 'NFR1: who cannot review');
select throws_ok(
  $$ select public.draft_start(pg_temp.person('anna'), gen_random_uuid(), 'x', 'sv', 1, 'm', 0.1) $$, '42501', null,
  'NFR1: or start a draft past the function, in the name of an editor'
);
select pg_temp.become('removed');
select throws_ok($$ select public.editorial_drafts(gen_random_uuid()) $$, '42501', null, 'NFR1: nor a removed editor');
select throws_ok($$ select public.editorial_review_draft(gen_random_uuid(), 'x') $$, '42501', null, 'NFR1: who cannot review');
select pg_temp.become('anna');
select throws_ok($$ select * from editorial.draft_runs $$, '42501', null, 'NFR1: an editor cannot read the table directly');

-- When a draft is possible (FR2.1, FR3.2) ----------------------------------------------------------------

select is(pg_temp.material('utkast-a', 'a') ->> 'outcome', 'not_selected', 'FR2.1: not for an analysis without a decision');
select pg_temp.decide('utkast-a', 'a', 'held');
select is(pg_temp.start('utkast-a', 'a') ->> 'outcome', 'not_selected', 'FR2.1: nor with another decision than selected');
select pg_temp.decide('utkast-a', 'a', 'selected');
select pg_temp.decide('utkast-b', 'b', 'selected');
select pg_temp.decide('utkast-utan', 'c', 'selected');
select is(pg_temp.shown('utkast-a'), null, 'FR2.2: the decision starts nothing by itself');
select is(
  array(select pg_temp.material('utkast-a', 'a', who) ->> 'outcome' || ' ' || (pg_temp.start('utkast-a', 'a', p_who => who) ->> 'outcome')
    from unnest(array['nobody', 'removed', 'blocked']) as who),
  array_fill('refused refused'::text, array[3]), 'NFR1: not for somebody who is not an editor right now');
select is(pg_temp.material('utkast-a', 'b') ->> 'outcome', 'new_version', 'FR2.1: not for another version than the one that applies');
select is(pg_temp.material('saknas', 'a') ->> 'outcome', 'not_found', 'FR2.1: nor an unknown analysis');
select is(pg_temp.start('utkast-utan', 'c') ->> 'outcome', 'no_evidence', 'FR3.2: nor without evidence from the source');
select pg_temp.receive(pg_temp.withdrawn('utkast-a', 'd'));
select is(pg_temp.start('utkast-a', 'a') ->> 'outcome', 'withdrawn', 'FR2.1: nor a withdrawn analysis');
select pg_temp.receive(pg_temp.analysis('utkast-a', 'a'));
select is(
  -- The attitudes to the parties that come with it are tried in party_attitudes.test.sql.
  pg_temp.material('utkast-a', 'a') - 'attitudes',
  jsonb_build_object('outcome', 'ready', 'source_name', 'Utkastkällan', 'content', pg_temp.analysis('utkast-a', 'a')),
  'FR3.1: the writer gets the version that is selected');
select throws_ok($$ select pg_temp.start('utkast-a', 'a', 'de') $$, '22023', null, 'FR2.3: in Swedish or English');

-- One at a time, and giving up (FR2.5 to FR2.7) --------------------------------------------------------------

create temp table runs (name text primary key, id uuid, article uuid);
grant all on runs to authenticated, service_role;

select pg_temp.become('anna');
insert into runs (name, id) select 'first', (pg_temp.start('utkast-a', 'a') ->> 'id')::uuid;
select results_eq(
  $$ select item ->> 'state', item ->> 'requested_by', item ->> 'article_id' from pg_temp.shown('utkast-a') as item $$,
  $$ values ('waiting', 'Anna Redaktör', null) $$, 'FR2.5: a draft that has been asked for is waiting');
select is(pg_temp.start('utkast-a', 'a', p_who => 'bertil') ->> 'outcome', 'running', 'FR2.6: asking twice does not give two drafts');
select pg_temp.become('service');
select is(public.draft_writing((select id from runs where name = 'first')), true, 'FR2.5: the writing begins');
select is(public.draft_writing((select id from runs where name = 'first')), false, 'FR2.6: once');
select pg_temp.become('anna');
select is(pg_temp.shown('utkast-a') ->> 'state', 'writing', 'FR2.5: and is shown');
insert into runs (name, id) select 'english', (pg_temp.start('utkast-a', 'a', 'en') ->> 'id')::uuid;
select is(pg_temp.shown('utkast-a', 'en') ->> 'state', 'waiting', 'FR2.6: the other language can be written at the same time');

reset role;
update editorial.draft_runs set requested_at = now() - interval '8 minutes' where id = (select id from runs where name = 'first');
select pg_temp.become('anna');
select results_eq(
  $$ select item ->> 'state', item ->> 'failure' from pg_temp.shown('utkast-a') as item $$,
  $$ values ('failed', 'stopped') $$, 'FR2.7: after 8 minutes it is shown as failed, before anything has changed its row');
select is(pg_temp.finish((select id from runs where name = 'first')), '{"outcome": "given_up"}', 'FR2.7: a text that comes after that is not saved');
reset role;
select results_eq(
  $$ select status, failure, cost_usd, article_id from editorial.draft_runs where id = (select id from runs where name = 'first') $$,
  $$ values ('failed', 'stopped', 0.12, null::uuid) $$, 'FR7.1: but its cost is');
update editorial.draft_runs set requested_at = now() - interval '9 minutes' where id = (select id from runs where name = 'english');
select pg_temp.become('anna');
select is(pg_temp.start('utkast-a', 'a', 'en') ->> 'outcome', 'started', 'FR2.7: one that has been given up does not block a new one');

-- The article (FR4) ---------------------------------------------------------------------------------------------

select public.editorial_save('d2000000-0000-4000-8000-000000000009', null,
  '{"headline": "Har adressen", "slug": "utkast-test", "body": "Text.", "language": "sv"}');
insert into runs (name, id) select 'article', (pg_temp.start('utkast-a', 'a') ->> 'id')::uuid;
update runs set article = (pg_temp.finish(id) ->> 'id')::uuid where name = 'article';
select results_eq(
  $$ select w ->> 'headline', w ->> 'standfirst', w ->> 'body', w ->> 'slug', w ->> 'language', w ->> 'origin', w ->> 'format', w ->> 'state', w ->> 'created_by',
       (select c.slug from public.contributors c where c.id = (w ->> 'contributor_id')::uuid)
     from public.editorial_get((select article from runs where name = 'article')) as w $$,
  $$ values ('En rubrik', 'En ingress', 'Texten.', 'utkast-test-2', 'sv', 'editorial', 'analysis', 'draft', 'Anna Redaktör', 'torgnys-redaktion') $$,
  'FR4.1: a finished draft is an "Analys" by the editorial desk, with a free address');
select is(pg_temp.read((select article from runs where name = 'article')), null, 'FR4.5: that no reader sees');
select results_eq(
  $$ select item ->> 'state', (item ->> 'article_id')::uuid from pg_temp.shown('utkast-a') as item $$,
  $$ select 'finished', article from runs where name = 'article' $$, 'FR2.5: the analysis page leads to it');
select is(
  pg_temp.finish((select id from runs where name = 'article'), 'En annan rubrik') ->> 'id',
  (select article::text from runs where name = 'article'), 'FR2.6, FR4.4: finished again, it is the same article');
select is(
  public.editorial_get((select article from runs where name = 'article')) ->> 'headline', 'En rubrik', 'FR4.4: and nothing is written over');
select is(
  (public.editorial_get((select article from runs where name = 'article')) -> 'draft') - 'claims' - 'analysis',
  jsonb_build_object('written_from', repeat('a', 16), 'newest_version', repeat('a', 16), 'flagged', false, 'marked_claims', 1,
    'model', 'claude-opus-5-5', 'line_version', 1, 'attitudes', null),
  'FR1.5, FR4.2: it says from which version and which editorial line it is written');
select is(
  public.editorial_get((select article from runs where name = 'article')) #>> '{draft,claims,1,claim}', 'Utan stöd', 'FR3.5: and has its claims');
select is(
  (pg_temp.listed((select article from runs where name = 'article')) -> 'written_with_ai')::text
    || (pg_temp.listed('d2000000-0000-4000-8000-000000000009') -> 'written_with_ai')::text
    || (public.editorial_get('d2000000-0000-4000-8000-000000000009') -> 'draft')::text,
  'truefalsenull', 'FR4.3: the list tells it from an article that an editor has written');
select is(
  array(select pg_temp.save((select article from runs where name = 'article'), change) ->> 'outcome'
    from unnest(array['{"format": "editorial"}', '{"origin": "contributor"}']::jsonb[]) as change),
  array['origin_protected', 'origin_protected'], 'FR5.3: format and label cannot be changed');
select is(
  public.editorial_link_analysis((select article from runs where name = 'article'), pg_temp.id_of('utkast-a'), false) ->> 'outcome',
  'origin_protected', 'FR5.2: nor the link to what it is written from be removed');
select is(
  pg_temp.save((select article from runs where name = 'article'), '{"headline": "Ny rubrik", "body": "Ny text.", "sections": ["politik"]}') #>> '{article,headline}',
  'Ny rubrik', 'FR4.4: the rest can be changed');
select is(
  pg_temp.publish((select article from runs where name = 'article'), 'schedule', now() + interval '1 day') #> '{problems,0}',
  '{"field": "analysis", "reason": "no_schedule", "detail": null}', 'FR4.6: it cannot become public by time alone');

-- When the source changes (FR4.2, FR4.6, FR5, FR6) -----------------------------------------------------------------

create function pg_temp.flagged() returns text language sql as $$
  select concat_ws(' ',
    (select pg_temp.listed(article) ->> 'flagged' from runs where name = 'article'),
    (select public.editorial_get(article) #>> '{draft,flagged}' from runs where name = 'article'),
    (select item ->> 'flagged' from runs, jsonb_array_elements(public.editorial_article_analyses(article)) as item where name = 'article'),
    (select item ->> 'flagged' from runs, jsonb_array_elements(public.editorial_analysis(pg_temp.id_of('utkast-a')) -> 'articles') as item
     where name = 'article' and item ->> 'id' = article::text));
$$;
select public.editorial_link_analysis('d2000000-0000-4000-8000-000000000009', pg_temp.id_of('utkast-a'), true);
select is(pg_temp.flagged(), 'false false false false', 'FR6.1: nothing is flagged as long as the source is the same');
select pg_temp.receive(pg_temp.withdrawn('utkast-a', 'd'));
select is(pg_temp.flagged(), 'true true true true', 'FR6.1: a withdrawal flags the piece, everywhere');
select is(
  pg_temp.publish((select article from runs where name = 'article'), 'publish') #> '{problems}',
  '[{"field": "analysis", "reason": "withdrawn", "detail": null}]', 'FR4.6: it cannot be published for the first time then');
select pg_temp.receive(pg_temp.analysis('utkast-a', 'a'));
select is(pg_temp.flagged(), 'false false false false', 'FR6.1: the flag is gone when the source goes back');
select is(
  pg_temp.publish((select article from runs where name = 'article'), 'publish') #>> '{article,state}', 'published', 'FR4.5: an editor publishes it');
select pg_temp.receive(pg_temp.analysis('utkast-a', 'e'));
select pg_temp.publish((select article from runs where name = 'article'), 'update');
select is(
  pg_temp.read((select article from runs where name = 'article')) -> 'provenance',
  jsonb_build_object(
    'ai', '{"line_version": 1}'::jsonb,
    'built_on', jsonb_build_array(jsonb_build_object('id', pg_temp.id_of('utkast-a'), 'title', 'Titel a', 'language', 'sv', 'source', 'Utkastkällan',
      'version', repeat('a', 16), 'page_url', 'https://example.org/sv/a'))),
  'FR4.2, FR5.1, FR5.2: readers see that AI has helped, and the version it was written from, also after a new one');
select is(pg_temp.flagged(), 'true true true true', 'FR6.1: a new version flags it');
select is(pg_temp.listed('d2000000-0000-4000-8000-000000000009') ->> 'flagged', 'false', 'FR6.4: but not an article that an editor has written');
select is(
  public.editorial_review_draft((select article from runs where name = 'article'), repeat('a', 16)) ->> 'outcome', 'new_version',
  'FR6.2: only the newest version can be marked as reviewed');
select is(public.editorial_review_draft('d2000000-0000-4000-8000-000000000009', repeat('e', 16)) ->> 'outcome', 'not_found', 'FR6.2: and only for a piece that the job wrote');
select is(
  public.editorial_review_draft((select article from runs where name = 'article'), repeat('e', 16)) #>> '{article,draft,flagged}', 'false',
  'FR6.2: reviewed, it is no longer flagged');
select pg_temp.receive(pg_temp.withdrawn('utkast-a', 'd'));
select is(
  pg_temp.flagged() || ', ' || (pg_temp.read((select article from runs where name = 'article')) ->> 'body'), 'true true true true, Ny text.',
  'FR6.2, FR6.3: until the next version, and readers still have the same text');
select public.editorial_review_draft((select article from runs where name = 'article'), repeat('d', 16));
select is(pg_temp.flagged(), 'false false false false', 'FR6.2: reviewing a withdrawal handles it');

-- Cost and budget (FR7) -------------------------------------------------------------------------------------------------

-- What the month has cost, what the next draft may cost at most, and whether it starts. The month is
-- the one that Sweden is in.
create function pg_temp.month() returns timestamptz language sql as $$
  select date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm';
$$;
create function pg_temp.cost() returns numeric language sql as $$
  select (public.editorial_drafts(null) ->> 'month_cost_usd')::numeric;
$$;
reset role;
update editorial.draft_runs set status = 'failed', failure = 'stopped', requested_at = pg_temp.month() - interval '1 second'
where status in ('waiting', 'writing');
update editorial.draft_runs set requested_at = pg_temp.month() - interval '1 second';
select pg_temp.become('anna');
select results_eq(
  $$ select pg_temp.cost(), (public.editorial_drafts(null) ->> 'budget_usd')::numeric $$,
  $$ values (0::numeric, 10::numeric) $$, 'FR7.2, FR7.4: what was started a second before the month began in Sweden does not count');
reset role;
update editorial.draft_runs set requested_at = pg_temp.month(), cost_usd = 2 where id = (select id from runs where name = 'article');
select pg_temp.become('anna');
select is(pg_temp.cost(), 2::numeric, 'FR7.2: but what was started in its first moment does');
insert into runs (name, id) select 'costly', (pg_temp.start('utkast-b', 'b', 'sv', 5) ->> 'id')::uuid;
select is(pg_temp.cost(), 7::numeric, 'FR7.3: a draft that is being written counts with its highest possible cost');
select is(pg_temp.start('utkast-b', 'b', 'en', 3.01) ->> 'outcome', 'budget', 'FR7.3: one that could pass the budget is not started');
select pg_temp.fail((select id from runs where name = 'costly'), 'ai_timeout');
select results_eq(
  $$ select item ->> 'state', item ->> 'failure', pg_temp.cost() from pg_temp.shown('utkast-b') as item $$,
  $$ values ('failed', 'ai_timeout', 7::numeric) $$, 'FR2.5, FR7.3: a failed one with an unknown cost keeps the highest possible one');
select pg_temp.fail((select id from runs where name = 'costly'), 'ai_key', 0.5);
select is(pg_temp.cost(), 2.5, 'FR7.1: and the true cost when that is known');
reset role;
update editorial.draft_budget set usd_per_month = 20;
select pg_temp.become('anna');
select is(
  (pg_temp.start('utkast-b', 'b', 'en', 17.5) ->> 'outcome') || ' ' || (public.editorial_drafts(null) ->> 'budget_usd'), 'started 20.00',
  'FR7.2: the budget can be changed in the database, and used to the last cent');

select * from finish();

rollback;
