-- pgTAP tests for the attitudes to the parties, which the product owner changes in the editor tool
-- (US-0713). Ids such as FR2.6 are those of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/party_attitudes.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still.
--
-- THE ATTITUDES HERE ARE INVENTED. They are made by a rule and say nothing about Torgny's own, which
-- must never be written in this public repository.
--
-- editor_tool.test.sql tries every editorial_* function, also the new ones, with nulls as a visitor, a
-- signed-in person who is not an editor, and a removed, deleted or blocked one.

begin;

create extension if not exists pgtap with schema extensions;

select plan(40);

-- People, an analysis and helpers ---------------------------------------------------------------

-- The integration tests leave attitudes behind in a local database. This is rolled back too.
update editorial.draft_runs set attitudes_version = null;
delete from editorial.party_attitudes;
update editorial.editors set may_change_attitudes = false;

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f1000000-0000-4000-8000-000000000001', 'attitudes-anna@example.org', now(), now()),
  ('f1000000-0000-4000-8000-000000000002', 'attitudes-bertil@example.org', now(), now()),
  ('f1000000-0000-4000-8000-000000000003', 'attitudes-nobody@example.org', now(), now()),
  ('f1000000-0000-4000-8000-000000000004', 'attitudes-removed@example.org', now(), now()),
  ('f1000000-0000-4000-8000-000000000005', 'attitudes-blocked@example.org', now(), now());
select editorial.add_editor('attitudes-anna@example.org', 'Anna Redaktör');
select editorial.add_editor('attitudes-bertil@example.org', 'Bertil Redaktör');
select editorial.add_editor('attitudes-removed@example.org', 'Cecilia');
select editorial.add_editor('attitudes-blocked@example.org', 'David');
select editorial.allow_attitudes('attitudes-removed@example.org', true);
select editorial.allow_attitudes('attitudes-blocked@example.org', true);
select editorial.remove_editor('attitudes-removed@example.org');
update auth.users set banned_until = now() + interval '1 day' where email = 'attitudes-blocked@example.org';
insert into editorial.sources (id, name, feed_url) values ('attitudes-source', 'Hållningskällan', 'https://example.org/feed/v1');

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('f1000000-0000-4000-8000-00000000000' || case p_who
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

-- Invented: the scale from its top to its bottom, over the parties in the order of the page.
create function pg_temp.invented(p_changes jsonb default '{}') returns jsonb language sql as $$
  select '{"S": "very_positive", "SD": "positive", "M": "leaning_positive", "C": "neutral", "V": "leaning_negative",
    "KD": "negative", "MP": "very_negative", "L": "very_positive"}'::jsonb || p_changes;
$$;
create function pg_temp.save(p_version integer, p_attitudes jsonb) returns jsonb language sql as $$
  select public.editorial_save_attitudes(p_version, p_attitudes);
$$;
-- How a call ends for one person: its SQL state, or "answered".
create function pg_temp.ending(p_who text, p_call text) returns text language plpgsql as $$
begin
  perform pg_temp.become(p_who);
  execute p_call;
  return 'answered';
exception when others then
  return sqlstate;
end;
$$;

-- One analysis that is selected, so that drafts can be written from it.
create function pg_temp.analysis() returns uuid language sql as $$
  select (item ->> 'id')::uuid from jsonb_array_elements(public.editorial_analyses() -> 'analyses') as item
  where item ->> 'external_id' = 'hallning-a';
$$;
select pg_temp.become('service');
select public.feed_store('attitudes-source', '{
  "id": "hallning-a", "version": "aaaaaaaaaaaaaaaa", "status": "published", "type": "interpellations",
  "publishedOn": "2026-12-14", "changedOn": "2026-12-15", "covers": null,
  "languages": {"sv": {"title": "Titel", "summary": null, "pageUrl": "https://example.org/sv", "body": "Text"}, "en": null},
  "documents": [{"id": "HD10458", "title": "Interpellation", "url": "https://example.org/1"}],
  "evidence": {"status": "available", "specialists": [
    {"role": "r", "summary": null, "confidence": "low", "openQuestions": [], "findings": [
      {"statement": "s", "confidence": "low", "evidence": []}]}]},
  "changes": []}');
select pg_temp.become('anna');
select public.editorial_decide(pg_temp.analysis(), repeat('a', 16), 'selected', null);

-- What the function `write-draft` does, as the service role. Each goes back to being Anna.
create function pg_temp.material() returns jsonb language plpgsql as $$
declare
  v_analysis uuid := pg_temp.analysis();
  v_answer jsonb;
begin
  perform pg_temp.become('service');
  v_answer := public.draft_material(pg_temp.person('anna'), v_analysis, repeat('a', 16), 'sv');
  perform pg_temp.become('anna');
  return v_answer;
end;
$$;
create function pg_temp.start(p_language text, p_attitudes_version integer) returns uuid language plpgsql as $$
declare
  v_analysis uuid := pg_temp.analysis();
  v_answer jsonb;
begin
  perform pg_temp.become('service');
  v_answer := public.draft_start(
    p_editor => pg_temp.person('anna'), p_analysis => v_analysis, p_version => repeat('a', 16), p_language => p_language,
    p_line_version => 1, p_model => 'm', p_max_cost => 0.5, p_attitudes_version => p_attitudes_version);
  perform pg_temp.become('anna');
  return (v_answer ->> 'id')::uuid;
end;
$$;
-- With the names of the seven values that the function live during the release sends (NFR5).
create function pg_temp.start_as_before(p_language text) returns uuid language plpgsql as $$
declare
  v_analysis uuid := pg_temp.analysis();
  v_answer jsonb;
begin
  perform pg_temp.become('service');
  v_answer := public.draft_start(
    p_editor => pg_temp.person('anna'), p_analysis => v_analysis, p_version => repeat('a', 16), p_language => p_language,
    p_line_version => 1, p_model => 'm', p_max_cost => 0.5);
  perform pg_temp.become('anna');
  return (v_answer ->> 'id')::uuid;
end;
$$;
create function pg_temp.finish(p_run uuid) returns uuid language plpgsql as $$
declare
  v_answer jsonb;
begin
  perform pg_temp.become('service');
  v_answer := public.draft_finish(p_run, 'hallning-test', 'En rubrik', 'En ingress', 'Texten.', '[]', 'm', 1, 1, 0.1);
  perform pg_temp.become('anna');
  return (v_answer ->> 'id')::uuid;
end;
$$;

-- Access (FR5.1, NFR1) ----------------------------------------------------------------------------------

select is(
  array(select pg_temp.ending(who, 'select public.editorial_attitudes()')
    from unnest(array['visitor', 'nobody', 'removed', 'blocked', 'anna']) as who),
  array['42501', '42501', '42501', '42501', 'answered'],
  'FR5.1, NFR1: only an editor can read the attitudes');
select is(
  array(select pg_temp.ending(who, 'select public.editorial_save_attitudes(null, pg_temp.invented())')
    from unnest(array['visitor', 'nobody', 'removed', 'blocked']) as who),
  array_fill('42501'::text, array[4]),
  'NFR1: nobody else can save them, also if they had the right when they were an editor');
select is(
  array(select pg_temp.ending(who, 'select * from editorial.party_attitudes')
    from unnest(array['visitor', 'nobody', 'anna', 'service']) as who),
  array_fill('42501'::text, array[4]), 'NFR1: and nobody can read the table directly');
select is(
  array(select pg_temp.ending(who, $$ select editorial.allow_attitudes('attitudes-anna@example.org', true) $$)
    from unnest(array['visitor', 'nobody', 'anna', 'service']) as who),
  array_fill('42501'::text, array[4]), 'FR2.1: or give themselves the right');
select is(
  array(select pg_temp.ending(who, format('select public.draft_material(%L, gen_random_uuid(), null, %L)', pg_temp.person('anna'), 'sv'))
    from unnest(array['visitor', 'nobody', 'anna', 'service']) as who),
  array['42501', '42501', '42501', 'answered'], 'NFR1: or get them as the writer does');

-- Before anything is saved, and without the right (FR2.1, FR2.2, FR3.3) --------------------------------------

select pg_temp.become('anna');
select is(
  public.editorial_attitudes(), '{"may_change": false, "changers": [], "versions": []}',
  'FR1.3: from the start nothing is saved and nobody may change anything. Removed and blocked editors are not named');
select is(
  pg_temp.material() - 'content' - 'source_name', '{"outcome": "ready", "attitudes": null}',
  'FR3.3: the writer is told that there are none');
select is(
  pg_temp.save(null, pg_temp.invented()), '{"outcome": "not_allowed"}',
  'FR2.1: an editor without the right is told so, and is not shut out of the tool');
reset role;
select is_empty('select * from editorial.party_attitudes', 'FR2.1: and nothing is saved');
select throws_ok(
  $$ select editorial.allow_attitudes('attitudes-nobody@example.org', true) $$, 'P0001', null, 'FR2.2: only an editor can get the right');
select throws_ok(
  $$ select editorial.allow_attitudes('attitudes-removed@example.org', true) $$, 'P0001', null, 'FR2.2: not a removed one');
select throws_ok(
  $$ select editorial.allow_attitudes('attitudes-anna@example.org', null) $$, 'P0001', null, 'FR2.2: and it must be said whether it is given');
select is(
  editorial.allow_attitudes(' ATTITUDES-anna@example.org ', true), 'Anna Redaktör may change the attitudes to the parties.',
  'FR2.2: an administrator gives it by e-mail address');
select pg_temp.become('bertil');
select is(
  public.editorial_attitudes(), '{"may_change": false, "changers": ["Anna Redaktör"], "versions": []}',
  'FR1.3: another editor can read, and sees who may change');

-- What can be saved (FR2.3 to FR2.5, NFR2) --------------------------------------------------------------------

select pg_temp.become('anna');
select is(
  pg_temp.save(null, pg_temp.invented('{"C": null}') - 'SD'),
  '{"outcome": "problems", "problems": [
    {"field": "attitude_SD", "reason": "missing_attitude", "detail": "SD"},
    {"field": "attitude_C", "reason": "missing_attitude", "detail": "C"}]}',
  'FR2.4: every party must have an attitude, and each that has none is named');
select is(
  array(select item ->> 'detail' from jsonb_array_elements(pg_temp.save(null, '{}') -> 'problems') as item),
  array['S', 'SD', 'M', 'C', 'V', 'KD', 'MP', 'L'], 'FR2.5: the parties are the eight in the Riksdag, in the order of the page');
select throws_ok(
  $$ select pg_temp.save(null, pg_temp.invented('{"HITTEPÅ": "neutral"}')) $$, '22023', 'Unknown party.',
  'FR2.5, NFR2: another party is refused, without repeating what was sent');
select throws_ok(
  $$ select pg_temp.save(null, pg_temp.invented('{"S": "hittepå"}')) $$, '22023', 'Unknown step.',
  'FR2.3, NFR2: and so is a step that is not on the scale');
select throws_ok($$ select pg_temp.save(null, pg_temp.invented('{"S": 3}')) $$, '22023', 'Unknown step.', 'FR2.3: or is not a word');
select throws_ok($$ select pg_temp.save(null, '["S"]') $$, '22023', 'The attitudes must be an object.', 'FR2.5: or something else altogether');
select throws_ok($$ select pg_temp.save(1, pg_temp.invented()) $$, '22023', 'There is no such version.', 'FR2.8: or a change of a version that never was');
reset role;
select is_empty('select * from editorial.party_attitudes', 'FR2.4: nothing of this was saved');
select throws_ok(
  format('insert into editorial.party_attitudes (version, attitudes, saved_by) values (1, %L, %L)', pg_temp.invented() - 'L', pg_temp.person('anna')),
  '23514', null, 'FR2.4: and the table itself takes only complete attitudes');

-- Versions (FR1.2, FR1.4, FR2.6 to FR2.8) --------------------------------------------------------------------------

select pg_temp.become('anna');
select is(
  pg_temp.save(null, pg_temp.invented()),
  jsonb_build_object('outcome', 'saved', 'may_change', true, 'changers', '["Anna Redaktör"]'::jsonb, 'versions', jsonb_build_array(
    jsonb_build_object('version', 1, 'attitudes', pg_temp.invented(), 'saved_at', now(), 'saved_by', 'Anna Redaktör'))),
  'FR1.2, FR2.6: a save is a version with its editor and its time');
select is(
  pg_temp.save(null, pg_temp.invented()) -> 'outcome' || jsonb_build_array(jsonb_array_length(public.editorial_attitudes() -> 'versions')),
  '["saved", 1]', 'FR2.7: the same save sent twice makes one version');
reset role;
update editorial.party_attitudes set saved_at = now() - interval '1 day' where version = 1;
select editorial.allow_attitudes('attitudes-bertil@example.org', true);

-- Two drafts begin now: one as the new function starts them, and one as the function before this work.
create temp table runs (name text primary key, id uuid, article uuid);
grant all on runs to anon, authenticated, service_role;
select pg_temp.become('anna');
select is(
  pg_temp.material() -> 'attitudes', jsonb_build_object('version', 1, 'values', pg_temp.invented()),
  'FR3.1: the writer gets the newest version with its number');
insert into runs (name, id) select 'new', pg_temp.start('sv', 1);
insert into runs (name, id) select 'before', pg_temp.start_as_before('en');
select is((select count(id)::integer from runs), 2, 'NFR5: a draft also starts when the version is left out, as it is during the release');

-- Everything about every article, for readers and for editors.
reset role;
create function pg_temp.articles() returns text language sql as $$
  select md5(
    (select string_agg(a::text, '|' order by a.id) from public.articles a)
    || (select string_agg(a::text, '|' order by a.id) from editorial.articles a)
    || (select coalesce(string_agg(l::text, '|' order by l::text), '') from editorial.article_analyses l)
    || (select string_agg(e::text, '|' order by e.id) from editorial.article_events e)
    || (select string_agg(r::text, '|' order by r.id) from editorial.draft_runs r));
$$;
create temp table before_change as select pg_temp.articles() as everything;
select pg_temp.become('bertil');
select is(
  pg_temp.save(1, pg_temp.invented('{"C": "positive"}')) -> 'outcome', '"saved"', 'FR2.6: another editor with the right changes them');
select is(
  array(select concat_ws(' ', item ->> 'version', item ->> 'saved_by', item #>> '{attitudes,C}')
    from jsonb_array_elements(public.editorial_attitudes() -> 'versions') as item),
  array['2 Bertil Redaktör positive', '1 Anna Redaktör neutral'],
  'FR1.4, FR2.6: the earlier version stays as it was, and the newest comes first');
reset role;
select is(pg_temp.articles(), (select everything from before_change), 'FR4.1: no article and no draft is changed');
update editorial.party_attitudes set saved_at = now() - interval '1 hour' where version = 2;
select pg_temp.become('anna');
select is(
  pg_temp.save(1, pg_temp.invented('{"C": "negative"}')),
  jsonb_build_object('outcome', 'conflict', 'changed_at', now() - interval '1 hour', 'changed_by', 'Bertil Redaktör'),
  'FR2.8: somebody who started from the earlier version is told who has saved, and when');
select is(
  pg_temp.save(2, pg_temp.invented()) #>> '{versions,0,version}', '3', 'FR2.6: going back to earlier attitudes is also a new version');
select is(
  pg_temp.material() -> 'attitudes', jsonb_build_object('version', 3, 'values', pg_temp.invented()), 'FR3.1: which the next draft is written with');

-- What a piece was written from (FR3.2, FR4.2, FR4.3, FR5.2) -------------------------------------------------------------

update runs set article = pg_temp.finish(id);
select is(
  (select public.editorial_get(article) #> '{draft,attitudes}' from runs where name = 'new'),
  jsonb_build_object('version', 1, 'saved_at', now() - interval '1 day'),
  'FR3.2, FR4.2: a draft that had begun keeps its version, and shows when that was saved');
select is(
  (select public.editorial_get(article) #> '{draft,attitudes}' from runs where name = 'before'), 'null',
  'FR4.3: a piece without a recorded version says so');
select is(
  (select public.editorial_save(article, (w ->> 'revision')::integer, w || '{"sections": ["politik"]}') ->> 'outcome'
   from runs cross join lateral public.editorial_get(article) as w where name = 'new'), 'saved', 'FR4.1: the piece can be edited as before');
select public.editorial_publish(article, (public.editorial_get(article) ->> 'revision')::integer, 'publish', null) from runs where name = 'new';
select pg_temp.become('visitor');
select results_eq(
  $$ select a.provenance -> 'ai', to_jsonb(a)::text ~ 'attitude' from public.articles a where a.id = (select article from runs where name = 'new') $$,
  $$ values ('{"line_version": 1}'::jsonb, false) $$, 'FR5.2: readers get nothing about the attitudes, not even the version');

-- When the right is taken away (FR2.1, FR2.2) -------------------------------------------------------------------------------

reset role;
select is(
  editorial.allow_attitudes('attitudes-bertil@example.org', false), 'Bertil Redaktör may not change the attitudes to the parties.',
  'FR2.2: an administrator takes the right away');
select pg_temp.become('bertil');
select is(pg_temp.save(3, pg_temp.invented('{"C": "positive"}')), '{"outcome": "not_allowed"}', 'FR2.1: it works at once');
reset role;
select editorial.remove_editor('attitudes-anna@example.org');
select editorial.add_editor('attitudes-anna@example.org', 'Anna Redaktör');
select pg_temp.become('anna');
select is(
  public.editorial_attitudes() - 'versions' || jsonb_build_object('by', public.editorial_attitudes() #> '{versions,0,saved_by}'),
  '{"may_change": false, "changers": [], "by": "Anna Redaktör"}',
  'FR2.1: an editor who is removed and added again does not get the right back, and the versions still say who saved them');

select * from finish();

rollback;
