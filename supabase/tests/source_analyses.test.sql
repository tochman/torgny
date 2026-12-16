-- pgTAP tests for analyses from other sites: who may do what (NFR1), storing versions (FR3),
-- failures (FR2.5), what editors see (FR4, FR5), links and flags (FR6) and the hourly read (FR2.2).
-- Run with: npx supabase start && npx supabase test db supabase/tests/source_analyses.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to
-- pass by moving dates back. editor_tool.test.sql tries every editorial_* function, also the ones
-- here, as a visitor, a signed-in person who is not an editor, and a removed, deleted or blocked one.

begin;

create extension if not exists pgtap with schema extensions;

select plan(61);

-- People and articles --------------------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f0000000-0000-4000-8000-000000000001', 'feed-anna@example.org', now(), now()),
  ('f0000000-0000-4000-8000-000000000002', 'feed-bertil@example.org', now(), now()),
  ('f0000000-0000-4000-8000-000000000003', 'feed-nobody@example.org', now(), now()),
  ('f0000000-0000-4000-8000-000000000004', 'feed-removed@example.org', now(), now());
select editorial.add_editor('feed-anna@example.org', 'Anna');
select editorial.add_editor('feed-bertil@example.org', 'Bertil');
select editorial.add_editor('feed-removed@example.org', 'Cecilia');
select editorial.remove_editor('feed-removed@example.org');

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      when 'service' then '{"role":"service_role"}'
      else json_build_object('role', 'authenticated', 'sub', 'f0000000-0000-4000-8000-00000000000' || case p_who
        when 'anna' then '1' when 'bertil' then '2' when 'nobody' then '3' when 'removed' then '4' end)::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' when 'service' then 'service_role' else 'authenticated' end, true);
$$;

select pg_temp.become('anna');
select public.editorial_save('a0000000-0000-4000-8000-000000000001', null,
  '{"headline": "Bygger på en analys", "slug": "flodestest-ett", "body": "Text.", "language": "sv"}');
select public.editorial_save('a0000000-0000-4000-8000-000000000002', null,
  '{"headline": "Bygger på samma", "slug": "flodestest-tva", "body": "Text.", "language": "sv"}');
reset role;

-- What must be the same at the end, whatever has been received (FR3.5).
create temp table before as
  select (select jsonb_agg(to_jsonb(w) order by w.id) from editorial.articles w) as working,
    (select jsonb_agg(to_jsonb(p) order by p.id) from public.articles p) as public,
    (select count(*) from editorial.article_events) as events;

-- An analysis as the function `feed` stores it.
create function pg_temp.analysis(p_id text, p_version text, p_changes jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object(
    'id', p_id, 'version', repeat(p_version, 16), 'status', 'published', 'type', 'interpellations',
    'publishedOn', '2026-12-15', 'changedOn', '2026-12-15', 'covers', null,
    'languages', jsonb_build_object(
      'sv', jsonb_build_object('title', 'Titel ' || p_version, 'summary', 'S', 'pageUrl', 'https://example.org/sv', 'body', 'Text ' || p_version),
      'en', null),
    'documents', '[]'::jsonb, 'evidence', '{"status": "not-available"}'::jsonb, 'changes', '[]'::jsonb
  ) || p_changes;
$$;
create function pg_temp.withdrawn(p_id text, p_version text) returns jsonb language sql as $$
  select pg_temp.analysis(p_id, p_version, '{"status": "withdrawn", "languages": {"sv": null, "en": null},
    "changes": [{"on": "2026-12-16", "kind": "withdrawn", "reason": "Fel källa"}]}');
$$;
-- One analysis in the editors' list, and its id.
create function pg_temp.listed(p_external_id text) returns jsonb language sql as $$
  select item from jsonb_array_elements(public.editorial_analyses() -> 'analyses') as item
  where item ->> 'external_id' = p_external_id;
$$;
create function pg_temp.id_of(p_external_id text) returns uuid language sql as $$
  select (pg_temp.listed(p_external_id) ->> 'id')::uuid;
$$;
create function pg_temp.source() returns jsonb language sql as $$
  select item from jsonb_array_elements(public.editorial_analyses() -> 'sources') as item where item ->> 'id' = 'test-source';
$$;
-- The addresses of the articles that are flagged in the list.
create function pg_temp.flagged() returns text language sql as $$
  select string_agg(item ->> 'slug', ' ' order by item ->> 'slug')
  from jsonb_array_elements(public.editorial_list()) as item where (item ->> 'flagged')::boolean;
$$;

-- Access (NFR1) ------------------------------------------------------------------------------------

select results_eq(
  $$ select p.proname::text collate "default", r.rolname::text collate "default"
     from pg_proc p cross join (select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) as r
     where p.pronamespace = 'public'::regnamespace and p.proname like 'feed\_%'
       and has_function_privilege(r.rolname, p.oid, 'execute')
     order by 1 $$,
  $$ select name, 'service_role'::text from unnest(array[
       'feed_check_key', 'feed_fail', 'feed_known', 'feed_read_done', 'feed_sources', 'feed_store']) as name $$,
  'NFR1: the service role alone may run the six functions for receiving'
);
select is_empty(
  $$ select proname from pg_proc where pronamespace = 'public'::regnamespace and proname like 'feed\_%'
       and (not prosecdef or not coalesce(proconfig @> array['search_path=""'], false)) $$,
  'NFR1: and they have a fixed search path'
);
select is_empty(
  $$ select p.proname from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where p.pronamespace = 'editorial'::regnamespace
       and p.proname in ('start_feed_read', 'set_feed_address', 'analysis_json', 'article_analyses_json')
       and has_function_privilege(r.name, p.oid, 'execute') $$,
  'NFR1: nobody can start a read or change the address through the API'
);
select pg_temp.become('visitor');
select throws_ok($$ select public.feed_store('riksdagsmonitor', '{}') $$, '42501', null, 'NFR1: a visitor cannot store an analysis');
select pg_temp.become('nobody');
select throws_ok($$ select public.feed_store('riksdagsmonitor', '{}') $$, '42501', null, 'NFR1: nor a signed-in person who is not an editor');
select throws_ok($$ select public.editorial_analyses() $$, '42501', null, 'NFR1: who cannot read them either');
select pg_temp.become('removed');
select throws_ok($$ select public.feed_store('riksdagsmonitor', '{}') $$, '42501', null, 'NFR1: nor a removed editor');
select throws_ok(
  $$ select public.editorial_link_analysis('a0000000-0000-4000-8000-000000000001', gen_random_uuid(), true) $$,
  '42501', null, 'NFR1: who cannot link either');
select pg_temp.become('anna');
select throws_ok($$ select public.feed_store('riksdagsmonitor', '{}') $$, '42501', null, 'NFR1: and not even an editor');
select throws_ok($$ select * from editorial.analysis_versions $$, '42501', null, 'NFR1: an editor cannot read the tables directly');
select pg_temp.become('service');
select throws_ok($$ select * from editorial.analyses $$, '42501', null, 'NFR1: nor can the service role');

-- Sources (FR7.1) ------------------------------------------------------------------------------------

select ok(
  public.feed_sources() @> '[{"id": "riksdagsmonitor", "feed_url": "https://riksdagsmonitor.netlify.app/feed/v1"}]',
  'FR7.1: Riksdagsmonitor is configured'
);
reset role;
select lives_ok(
  $$ insert into editorial.sources (id, name, feed_url) values ('test-source', 'Testkälla', 'https://example.org/feed/v1') $$,
  'FR7.1: another source is one more row'
);
select throws_ok(
  $$ insert into editorial.sources (id, name, feed_url) values ('unsafe', 'X', 'http://example.org/feed') $$,
  '23514', null, 'FR2.1: whose address must be https'
);

-- Storing (FR3) -----------------------------------------------------------------------------------------

select pg_temp.become('service');
select is(public.feed_store('test-source', pg_temp.analysis('2026-12-15-a', 'a')), 'stored', 'FR3.1: a new analysis is stored');
select is(public.feed_store('test-source', pg_temp.analysis('2026-12-15-a', 'a')), 'unchanged', 'FR1.4, FR3.1: the same version again changes nothing');
select is(
  public.feed_known('test-source') -> 'analyses',
  '[{"id": "2026-12-15-a", "version": "aaaaaaaaaaaaaaaa", "withdrawn": false}]',
  'FR2.2: the function knows which version Torgny has'
);
select is(public.feed_known('riksdagsmonitor') -> 'analyses', '[]', 'FR7.1: and keeps the sources apart');
select throws_ok(
  $$ select public.feed_store('test-source', pg_temp.analysis('../x', 'a')) $$, '23514', null, 'FR2.4: an id of the wrong form is never stored');
select throws_ok(
  $$ select public.feed_store('test-source', pg_temp.analysis('2026-12-15-a', 'b') - 'publishedOn') $$, '22004', null,
  'FR2.4: nor an analysis without a date');

select pg_temp.become('anna');
select is(
  pg_temp.listed('2026-12-15-a') - 'id' - 'received_at',
  '{"external_id": "2026-12-15-a", "source_name": "Testkälla", "type": "interpellations", "title_sv": "Titel a",
    "title_en": null, "published_on": "2026-12-15", "status": "new", "withdrawn_at": null, "decision": null, "published": false}',
  'FR4.1, FR4.2: an editor sees it as new, with nothing filled in for the missing language'
);

select pg_temp.become('service');
select is(public.feed_store('test-source', pg_temp.analysis('2026-12-15-a', 'b')), 'stored', 'FR3.1: a new version is stored');
select pg_temp.become('anna');
select results_eq(
  $$ select item ->> 'status', item ->> 'title_sv' from pg_temp.listed('2026-12-15-a') as item $$,
  $$ values ('corrected', 'Titel b') $$,
  'FR4.2, FR5.4: the analysis is corrected, and the new version is shown'
);
reset role;
select is(
  (select content from editorial.analysis_versions where version = repeat('a', 16)),
  pg_temp.analysis('2026-12-15-a', 'a'),
  'FR3.2, FR3.3: the first version is kept exactly as it was received'
);
select pg_temp.become('service');
select is(public.feed_store('test-source', pg_temp.analysis('2026-12-15-a', 'a')), 'stored', 'FR3.1: the source goes back to the first version');
select pg_temp.become('anna');
select is(pg_temp.listed('2026-12-15-a') ->> 'title_sv', 'Titel a', 'FR5.4: which is then shown again');
reset role;
select is(
  (select count(*)::integer from editorial.analysis_versions v join editorial.analyses a on a.id = v.analysis_id
   where a.external_id = '2026-12-15-a'),
  2, 'FR3.1: and is not stored twice'
);

-- Failures (FR2.5) ------------------------------------------------------------------------------------------

select pg_temp.become('service');
select public.feed_fail('test-source', '2026-12-15-b', 'status', '500');
select public.feed_fail('test-source', '2026-12-15-b', 'format', 'languages');
select public.feed_fail('test-source', '2026-12-15-gone', 'unreachable', null);
select is(public.feed_known('test-source') -> 'failed', '["2026-12-15-b", "2026-12-15-gone"]', 'FR2.5: failed fetches are known to the next read');
select pg_temp.become('anna');
select results_eq(
  $$ select item ->> 'source_name', item ->> 'reason', item ->> 'detail'
     from jsonb_array_elements(public.editorial_analyses() -> 'failures') as item
     where item ->> 'external_id' = '2026-12-15-b' $$,
  $$ values ('Testkälla', 'format', 'languages') $$,
  'FR4.4: an editor sees each one once, with the latest reason'
);
select ok(pg_temp.listed('2026-12-15-b') is null, 'FR2.5: and not as a new analysis');
select pg_temp.become('service');
select public.feed_read_done('test-source', array['2026-12-15-b'], null, null);
select is(public.feed_known('test-source') -> 'failed', '["2026-12-15-b"]', 'FR2.5: a failure about something that the source no longer offers is gone');
select public.feed_store('test-source', pg_temp.analysis('2026-12-15-b', 'c'));
select is(public.feed_known('test-source') -> 'failed', '[]', 'FR4.4: and so is one that has been fetched since');

select pg_temp.become('anna');
select ok(
  pg_temp.source() ->> 'read_at' is not null and pg_temp.source() ->> 'failure' is null,
  'FR4.5: an editor sees when the source was last read'
);
select pg_temp.become('service');
select public.feed_read_done('test-source', null, 'status', '404');
select pg_temp.become('anna');
select ok(
  pg_temp.source() ->> 'read_at' is not null and pg_temp.source() ->> 'failed_at' is not null
    and pg_temp.source() ->> 'failure' = 'status' and pg_temp.source() ->> 'failure_detail' = '404',
  'FR2.5, FR4.5: a read that failed leaves the time of the last one that worked'
);

-- Links (FR6.1, FR6.2) ------------------------------------------------------------------------------------------

select results_eq(
  $$ select answer ->> 'outcome', jsonb_array_length(answer -> 'analyses'), answer #>> '{analyses,0,linked_by}',
       (answer #>> '{analyses,0,flagged}')::boolean
     from public.editorial_link_analysis('a0000000-0000-4000-8000-000000000001', pg_temp.id_of('2026-12-15-a'), true) as answer $$,
  $$ values ('done', 1, 'Anna', false) $$,
  'FR6.1: an editor links an article to an analysis'
);
select is(
  jsonb_array_length(public.editorial_link_analysis(
    'a0000000-0000-4000-8000-000000000001', pg_temp.id_of('2026-12-15-a'), true) -> 'analyses'),
  1, 'FR6.1: twice is still one link'
);
select is(
  jsonb_array_length(public.editorial_link_analysis(
    'a0000000-0000-4000-8000-000000000001', pg_temp.id_of('2026-12-15-b'), true) -> 'analyses'),
  2, 'FR6.1: an article can build on several analyses'
);
select is(
  public.editorial_link_analysis('a0000000-0000-4000-8000-000000000009', pg_temp.id_of('2026-12-15-a'), true) ->> 'outcome',
  'not_found', 'FR6.1: but only an article that exists can be linked');
select results_eq(
  $$ select item ->> 'headline', item ->> 'state', (item ->> 'flagged')::boolean
     from jsonb_array_elements(public.editorial_analysis(pg_temp.id_of('2026-12-15-a')) -> 'articles') as item $$,
  $$ values ('Bygger på en analys', 'draft', false) $$,
  'FR6.2: the analysis shows its articles'
);
select is(pg_temp.flagged(), null, 'FR6.3: nothing is flagged before a withdrawal');

-- Withdrawal (FR3.4, FR5.4, FR6.3 to FR6.5) ---------------------------------------------------------------------------

select pg_temp.become('service');
select is(public.feed_store('test-source', pg_temp.withdrawn('2026-12-15-never', 'd')), 'ignored', 'A withdrawal of something never received is left out');
select is(public.feed_store('test-source', pg_temp.withdrawn('2026-12-15-a', 'd')), 'stored', 'FR3.4: the source withdraws an analysis');
select pg_temp.become('bertil');
select results_eq(
  $$ select item ->> 'status', item ->> 'version', item #>> '{content,languages,sv,body}', item #>> '{changes,0,reason}',
       item ->> 'withdrawn_at' is not null
     from public.editorial_analysis(pg_temp.id_of('2026-12-15-a')) as item $$,
  $$ values ('withdrawn', 'aaaaaaaaaaaaaaaa', 'Text a', 'Fel källa', true) $$,
  'FR3.4, FR5.4: the last text is still there, with the date and reason of the withdrawal'
);
select is(pg_temp.flagged(), 'flodestest-ett', 'FR6.3: the linked article is flagged in the list');
select is(
  (select string_agg(item ->> 'external_id', ' ')
   from jsonb_array_elements(public.editorial_article_analyses('a0000000-0000-4000-8000-000000000001')) as item
   where (item ->> 'flagged')::boolean),
  '2026-12-15-a', 'FR6.3: and on its own page, for that analysis only'
);
select is(
  (public.editorial_link_analysis('a0000000-0000-4000-8000-000000000002', pg_temp.id_of('2026-12-15-a'), true)
    #>> '{analyses,0,flagged}')::boolean,
  true, 'FR6.5: an article that is linked after the withdrawal is flagged at once'
);
select results_eq(
  $$ select (item ->> 'flagged')::boolean, item ->> 'handled_by', item ->> 'handled_at' is not null
     from jsonb_array_elements(public.editorial_handle_withdrawal(
       'a0000000-0000-4000-8000-000000000001', pg_temp.id_of('2026-12-15-a')) -> 'analyses') as item
     where item ->> 'external_id' = '2026-12-15-a' $$,
  $$ values (false, 'Bertil', true) $$,
  'FR6.4: the flag goes when somebody marks it as handled, and who did it is recorded'
);
select is(pg_temp.flagged(), 'flodestest-tva', 'FR6.4: for that article only');
select pg_temp.become('anna');
select public.editorial_handle_withdrawal('a0000000-0000-4000-8000-000000000001', pg_temp.id_of('2026-12-15-a'));
select is(
  (select item ->> 'handled_by'
   from jsonb_array_elements(public.editorial_article_analyses('a0000000-0000-4000-8000-000000000001')) as item
   where item ->> 'external_id' = '2026-12-15-a'),
  'Bertil', 'FR6.4: handling it again does not change who did it');
select public.editorial_link_analysis('a0000000-0000-4000-8000-000000000002', pg_temp.id_of('2026-12-15-a'), false);
select is(pg_temp.flagged(), null, 'FR6.4: removing the link takes away the flag too');
select is(
  public.editorial_handle_withdrawal('a0000000-0000-4000-8000-000000000002', pg_temp.id_of('2026-12-15-a')) ->> 'outcome',
  'not_found', 'FR6.4: and then there is nothing left to handle');
reset role;
select results_eq(
  $$ select e.name, l.removed_at is not null from editorial.article_analyses l join editorial.editors e on e.user_id = l.removed_by $$,
  $$ values ('Anna', true) $$,
  'FR6.4: the removed link is kept, with who removed it'
);

-- Published again, and withdrawn once more. An hour passes first.
update editorial.article_analyses set handled_at = handled_at - interval '1 hour' where handled_at is not null;
select pg_temp.become('service');
select public.feed_store('test-source', pg_temp.analysis('2026-12-15-a', 'b'));
select pg_temp.become('anna');
select is(pg_temp.listed('2026-12-15-a') ->> 'status', 'corrected', 'FR3.4: an analysis that is published again is no longer withdrawn');
select pg_temp.become('service');
select public.feed_store('test-source', pg_temp.withdrawn('2026-12-15-a', 'd'));
select pg_temp.become('anna');
select is(pg_temp.flagged(), 'flodestest-ett', 'FR6.3: a new withdrawal flags the article again');

reset role;
select results_eq(
  $$ select (select jsonb_agg(to_jsonb(w) order by w.id) from editorial.articles w),
       (select jsonb_agg(to_jsonb(p) order by p.id) from public.articles p),
       (select count(*) from editorial.article_events) $$,
  $$ select working, public, events from before $$,
  'FR3.5, FR6.6: receiving, withdrawing, linking and handling have not changed a single article'
);

-- The hourly read (FR2.2) ------------------------------------------------------------------------------------------------

select is((select schedule from cron.job where jobname = 'feed-read'), '17 * * * *', 'FR2.2: the sources are read once an hour');
select pg_temp.become('service');
select ok(
  not public.feed_check_key(repeat('0', 64)) and not public.feed_check_key(null),
  'FR2.2, NFR1: a wrong key or none is refused');
reset role;
select ok(
  public.feed_check_key((select decrypted_secret from vault.decrypted_secrets where name = 'feed_read_key')),
  'FR2.2: the key that the database made is accepted');
select throws_ok($$ select editorial.set_feed_address('http://example.org/functions/v1/feed') $$, '22023', null, 'NFR3: the key is only sent to an https address');
select editorial.start_feed_read();
select is((select count(*)::integer from net.http_request_queue), 0, 'FR2.2: without an address, as here, nothing is called');
select editorial.set_feed_address('https://example.org/functions/v1/old');
select editorial.set_feed_address('https://example.org/functions/v1/feed');
select editorial.start_feed_read();
select results_eq(
  $$ select url, public.feed_check_key(headers ->> 'X-Feed-Read-Key') from net.http_request_queue $$,
  $$ values ('https://example.org/functions/v1/feed', true) $$,
  'FR2.2, NFR7: the hourly call goes to the address of the latest release, with the key'
);

select * from finish();

rollback;
