-- pgTAP tests for the review of external analyses, publishing one unchanged and the sources that
-- readers see (US-0703, US-0704). Ids such as FR4.2 are those of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/analysis_review.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still.
-- editor_tool.test.sql tries every editorial_* function, also the new ones, as a visitor, a signed-in
-- person who is not an editor, and a removed, deleted or blocked one.

begin;

create extension if not exists pgtap with schema extensions;

select plan(75);

-- People and analyses --------------------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f1000000-0000-4000-8000-000000000001', 'review-anna@example.org', now(), now()),
  ('f1000000-0000-4000-8000-000000000002', 'review-bertil@example.org', now(), now()),
  ('f1000000-0000-4000-8000-000000000003', 'review-nobody@example.org', now(), now()),
  ('f1000000-0000-4000-8000-000000000004', 'review-removed@example.org', now(), now());
select editorial.add_editor('review-anna@example.org', 'Anna Redaktör');
select editorial.add_editor('review-bertil@example.org', 'Bertil Redaktör');
select editorial.add_editor('review-removed@example.org', 'Cecilia');
select editorial.remove_editor('review-removed@example.org');
insert into editorial.sources (id, name, feed_url) values ('review-source', 'Granskningskällan', 'https://example.org/feed/v1');

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      when 'service' then '{"role":"service_role"}'
      else json_build_object('role', 'authenticated', 'sub', 'f1000000-0000-4000-8000-00000000000' || case p_who
        when 'anna' then '1' when 'bertil' then '2' when 'nobody' then '3' when 'removed' then '4' end)::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' when 'service' then 'service_role' else 'authenticated' end, true);
$$;

-- The text has what an editor's own text may not have or would be cleaned of: windows line breaks,
-- blanks at both ends, a link within the page, HTML, and a title longer than the tool allows.
create function pg_temp.body(p_version text) returns text language sql as $$
  select E'\r\n# Rubrik ' || p_version || E'\r\n\r\n[Upp](#topp) <b>fet</b> Ordet granskningsord.  \r\n\r\n##### Djup\r\n ';
$$;
create function pg_temp.analysis(p_id text, p_version text, p_changes jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object(
    'id', p_id, 'version', repeat(p_version, 16), 'status', 'published', 'type', 'interpellations',
    'publishedOn', '2026-12-14', 'changedOn', '2026-12-15', 'covers', '{"start": "2026-12-01", "end": "2026-12-14"}'::jsonb,
    'languages', jsonb_build_object(
      'sv', jsonb_build_object('title', ' Titel ' || p_version || repeat('å', 400), 'summary', ' Ingress ',
        'pageUrl', 'https://example.org/sv', 'body', pg_temp.body(p_version)),
      'en', jsonb_build_object('title', 'Only a title', 'summary', null, 'pageUrl', 'http://example.org/en', 'body', null)),
    'documents', '[
      {"id": "HD10458", "title": "Interpellation", "url": "https://example.org/1"},
      {"id": "", "title": null, "url": null},
      {"id": "HD3", "title": null, "url": "javascript:alert(1)"}]'::jsonb,
    'evidence', '{"status": "available", "specialists": [
      {"role": "r", "summary": null, "confidence": "low", "openQuestions": [], "findings": [
        {"statement": "s", "confidence": "low", "evidence": [
          {"source": "Riksdagen", "excerpt": null, "url": "https://example.org/r"},
          {"source": "Riksdagen", "excerpt": "Samma igen", "url": "https://example.org/r"},
          {"source": "SCB", "excerpt": null, "url": "http://example.org/scb"}]}]}]}'::jsonb,
    'changes', '[]'::jsonb
  ) || p_changes;
$$;
create function pg_temp.withdrawn(p_id text, p_version text) returns jsonb language sql as $$
  select pg_temp.analysis(p_id, p_version, '{"status": "withdrawn", "languages": {"sv": null, "en": null},
    "changes": [{"on": "2026-12-16", "kind": "withdrawn", "reason": "Fel källa"}]}');
$$;
-- Receives a version as the function `feed` does, and goes back to being Anna.
create function pg_temp.receive(p_content jsonb) returns text language plpgsql as $$
declare
  v_answer text;
begin
  perform pg_temp.become('service');
  v_answer := public.feed_store('review-source', p_content);
  perform pg_temp.become('anna');
  return v_answer;
end;
$$;
create function pg_temp.listed(p_external_id text) returns jsonb language sql as $$
  select item from jsonb_array_elements(public.editorial_analyses() -> 'analyses') as item
  where item ->> 'external_id' = p_external_id;
$$;
create function pg_temp.id_of(p_external_id text) returns uuid language sql as $$
  select (pg_temp.listed(p_external_id) ->> 'id')::uuid;
$$;
create function pg_temp.page(p_external_id text) returns jsonb language sql as $$
  select public.editorial_analysis(pg_temp.id_of(p_external_id));
$$;
create function pg_temp.decide(p_external_id text, p_version text, p_decision text, p_note text default null)
returns jsonb language sql as $$
  select public.editorial_decide(pg_temp.id_of(p_external_id), repeat(p_version, 16), p_decision, p_note);
$$;
create function pg_temp.prepare(p_version text, p_language text default 'sv', p_id uuid default 'a1000000-0000-4000-8000-000000000001')
returns jsonb language sql as $$
  select public.editorial_prepare_analysis(pg_temp.id_of('review-a'), repeat(p_version, 16), p_language, p_id, 'granskningstest');
$$;
-- Saves and publishes an article as the tool does: everything is sent back, with some changes.
create function pg_temp.save(p_id uuid, p_changes jsonb) returns jsonb language sql as $$
  select public.editorial_save(p_id, (w ->> 'revision')::integer, w || p_changes) from public.editorial_get(p_id) as w;
$$;
create function pg_temp.publish(p_id uuid, p_action text, p_at timestamptz default null) returns jsonb language sql as $$
  select public.editorial_publish(p_id, (w ->> 'revision')::integer, p_action, p_at) from public.editorial_get(p_id) as w;
$$;
-- What a reader gets of an article, or null.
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

select is(pg_temp.receive(pg_temp.analysis('review-a', 'a')), 'stored', 'An analysis with faulty references is stored');

-- Access (NFR1) ------------------------------------------------------------------------------------

reset role;
select is_empty(
  $$ select t.name, r.name from unnest(array['analysis_decisions', 'unavailable_references']) as t (name)
     cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where has_table_privilege(r.name, 'editorial.' || t.name, 'select, insert, update, delete') $$,
  'NFR1: no role can reach the new tables'
);
select is_empty(
  $$ select relname from pg_class where oid in ('editorial.analysis_decisions'::regclass, 'editorial.unavailable_references'::regclass)
       and not relrowsecurity $$,
  'NFR1: and row security is on'
);
select results_eq(
  $$ select p.proname::text collate "default", r.name
     from pg_proc p cross join unnest(array['anon', 'authenticated']) as r (name)
     where p.pronamespace = 'public'::regnamespace
       and p.proname in ('editorial_decide', 'editorial_mark_reference', 'editorial_prepare_analysis')
       and has_function_privilege(r.name, p.oid, 'execute')
     order by 1 $$,
  $$ values ('editorial_decide', 'authenticated'), ('editorial_mark_reference', 'authenticated'), ('editorial_prepare_analysis', 'authenticated') $$,
  'NFR1: a visitor may not run the new functions'
);
select pg_temp.become('visitor');
select throws_ok($$ select public.editorial_decide(gen_random_uuid(), 'x', 'held', null) $$, '42501', null, 'NFR1: a visitor cannot decide');
select pg_temp.become('nobody');
select throws_ok($$ select public.editorial_decide(gen_random_uuid(), 'x', 'held', null) $$, '42501', null, 'NFR1: nor a signed-in person who is not an editor');
select throws_ok($$ select public.editorial_mark_reference(gen_random_uuid(), 'https://example.org/1', true) $$, '42501', null, 'NFR1: who cannot mark a reference');
select pg_temp.become('removed');
select throws_ok($$ select public.editorial_decide(gen_random_uuid(), 'x', 'held', null) $$, '42501', null, 'NFR1: nor a removed editor');
select throws_ok($$ select public.editorial_mark_reference(gen_random_uuid(), 'https://example.org/1', true) $$, '42501', null, 'NFR1: who cannot mark a reference');
select throws_ok(
  $$ select public.editorial_prepare_analysis(gen_random_uuid(), 'x', 'sv', gen_random_uuid(), 'x') $$, '42501', null,
  'NFR1: or prepare an article'
);
select pg_temp.become('anna');
select throws_ok($$ select * from editorial.analysis_decisions $$, '42501', null, 'NFR1: an editor cannot read the table directly');

-- Decisions (FR1) -------------------------------------------------------------------------------------

select results_eq(
  $$ select item -> 'decision', item -> 'published' from pg_temp.listed('review-a') as item $$,
  $$ values ('null'::jsonb, 'false'::jsonb) $$, 'FR1.1: a received analysis is undecided');
select is(
  array(select pg_temp.decide('review-a', 'a', d, 'Anteckning') ->> 'outcome' from unnest(array['held', 'needs_review', 'rejected', 'selected']) as d),
  array['done', 'done', 'done', 'done'], 'FR1.1: an editor can make each of the four decisions');
select throws_ok($$ select pg_temp.decide('review-a', 'a', 'approved') $$, '22023', null, 'FR1.1: and no other');
select is(pg_temp.decide('review-a', 'a', 'rejected', E' \n ') -> 'problems',
  '[{"field": "note", "reason": "missing", "detail": null}]', 'FR1.3: a rejection must have a note');
select is(pg_temp.decide('review-a', 'a', 'held', repeat('x', 2001)) #>> '{problems,0,reason}', 'too_long', 'FR1.3: which has a limit');
select pg_temp.become('bertil');
select is(pg_temp.decide('review-a', 'a', 'held') #>> '{analysis,decision}', 'held', 'FR1.2: another editor can change the decision');
select pg_temp.decide('review-a', 'a', 'held');
select pg_temp.become('anna');
select results_eq(
  $$ select item ->> 'decision', item ->> 'decided_by', item ->> 'note', item ->> 'version', item ->> 'decided_at' is not null
     from jsonb_array_elements(pg_temp.page('review-a') -> 'decisions') as item limit 3 $$,
  $$ values ('held', 'Bertil Redaktör', null, repeat('a', 16), true), ('selected', 'Anna Redaktör', 'Anteckning', repeat('a', 16), true),
       ('rejected', 'Anna Redaktör', 'Anteckning', repeat('a', 16), true) $$,
  'FR1.4: every decision is kept, with who, when, version and note, and the same one twice is stored once'
);
select is(pg_temp.prepare('a') ->> 'outcome', 'not_selected', 'FR4.1: only a selected analysis can be prepared');
select is(pg_temp.decide('review-a', 'b', 'selected') ->> 'outcome', 'new_version', 'FR1.5: a decision on another version than the shown one is refused');
select is(public.editorial_decide(gen_random_uuid(), repeat('a', 16), 'held', null) ->> 'outcome', 'not_found', 'An unknown analysis is not found');
select pg_temp.decide('review-a', 'a', 'selected');
select pg_temp.receive(pg_temp.analysis('review-a', 'b', '{"documents": []}'));
select results_eq(
  $$ select item -> 'decision', item #>> '{decisions,0,decision}' from pg_temp.page('review-a') as item $$,
  $$ values ('null'::jsonb, 'selected') $$, 'FR1.5: a new version is undecided, and the decision is still in the history');
select pg_temp.receive(pg_temp.analysis('review-a', 'a'));
select is(pg_temp.listed('review-a') ->> 'decision', 'selected', 'FR1.5: when the source goes back, the decision on that version applies again');
reset role;
select is(
  (select content from editorial.analysis_versions where version = repeat('a', 16)), pg_temp.analysis('review-a', 'a'),
  'FR1.6: the received analysis is unchanged');
select pg_temp.become('anna');

-- References (FR3) ---------------------------------------------------------------------------------------

create function pg_temp.mark(p_address text, p_unavailable boolean) returns jsonb language sql as $$
  select public.editorial_mark_reference(pg_temp.id_of('review-a'), p_address, p_unavailable);
$$;
select is(
  array(select pg_temp.mark(address, true) ->> 'outcome' from unnest(array['https://example.org/other', 'javascript:alert(1)', 'http://example.org/scb', null]) as address),
  array['not_found', 'not_found', 'not_found', 'not_found'], 'FR3.4: only a link that is in the analysis can be marked');
select is(pg_temp.mark('https://example.org/1', true) ->> 'outcome', 'done', 'FR3.4: an editor marks a reference as unavailable');
select pg_temp.become('bertil');
select pg_temp.mark('https://example.org/1', true);
select results_eq(
  $$ select item ->> 'address', item ->> 'marked_by', item ->> 'marked_at' is not null
     from jsonb_array_elements(pg_temp.page('review-a') -> 'marks') as item $$,
  $$ values ('https://example.org/1', 'Anna Redaktör', true) $$, 'FR3.4: who did it first, and when, is shown');
select is(pg_temp.mark('https://example.org/1', false) #> '{analysis,marks}', '[]', 'FR3.4: anybody can remove the mark');
reset role;
select results_eq(
  $$ select m.name, r.name from editorial.unavailable_references u join editorial.editors m on m.user_id = u.marked_by
     join editorial.editors r on r.user_id = u.removed_by $$,
  $$ values ('Anna Redaktör', 'Bertil Redaktör') $$, 'FR3.4: and the record is kept');
select results_eq(
  $$ select editorial.is_safe_address(address) from unnest(array[
       'https://example.org/a?b=1#c', 'HTTPS://EXAMPLE.ORG', 'http://example.org', 'https://', 'https:///x', 'https://a b', E'https://a b',
       'https://a"b', 'https://a<b', E'https://a\\b', ' https://a', E'https://a\n', 'javascript:alert(1)', null]) as address $$,
  $$ values (true), (true), (false), (false), (false), (false), (false), (false), (false), (false), (false), (false), (false), (false) $$,
  'FR3.3: only a whole https address can become a link'
);
select pg_temp.become('anna');
select pg_temp.mark('https://example.org/1', true);

-- Preparing (FR4.1, FR4.3, FR4.7) --------------------------------------------------------------------------

select is(pg_temp.prepare('b') ->> 'outcome', 'new_version', 'FR4.1: another version than the shown one is not prepared');
select is(pg_temp.prepare('a', 'en') ->> 'outcome', 'no_text', 'FR4.1: nor a language without text');
select throws_ok($$ select pg_temp.prepare('a', 'de') $$, '22023', null, 'FR4.1: nor any other language');
select public.editorial_save('a1000000-0000-4000-8000-000000000009', null,
  '{"headline": "Har adressen", "slug": "granskningstest", "body": "Text.", "language": "sv"}');
select is(pg_temp.prepare('a'), '{"outcome": "done", "id": "a1000000-0000-4000-8000-000000000001"}', 'FR4.1: an article is prepared from a selected analysis');
select is(pg_temp.prepare('a', 'sv', 'a1000000-0000-4000-8000-000000000002') ->> 'id', 'a1000000-0000-4000-8000-000000000001',
  'FR4.7: doing it again gives the same article');
select results_eq(
  $$ select w ->> 'headline' = ' Titel a' || repeat('å', 400), w ->> 'standfirst', w ->> 'body' = pg_temp.body('a'), w ->> 'slug', w ->> 'origin',
       w ->> 'format', w -> 'contributor_id', w ->> 'state', w #>> '{analysis,source_name}'
     from public.editorial_get('a1000000-0000-4000-8000-000000000001') as w $$,
  $$ values (true, ' Ingress ', true, 'granskningstest-2', 'external_analysis', 'analysis', 'null'::jsonb, 'draft', 'Granskningskällan') $$,
  'FR4.3, FR4.5: the text is copied exactly as received, with a free address and no contributor');
select results_eq(
  $$ select item ->> 'id', item ->> 'language', item ->> 'version' from jsonb_array_elements(pg_temp.page('review-a') -> 'articles') as item $$,
  $$ values ('a1000000-0000-4000-8000-000000000001', 'sv', repeat('a', 16)) $$, 'FR2.2: the analysis shows its article');
select is(
  array(select pg_temp.save('a1000000-0000-4000-8000-000000000001', change) ->> 'outcome' from unnest(array[
    '{"headline": "Torgnys rubrik"}', '{"standfirst": null}', '{"body": "Torgnys text"}', '{"language": "en"}', '{"format": "column"}',
    '{"origin": "editorial"}', '{"contributor_id": "a1000000-0000-4000-8000-00000000000c"}']::jsonb[]) as change),
  array_fill('origin_protected'::text, array[7]), 'FR4.3: nothing that came from the source can be changed');
select is(
  pg_temp.save('a1000000-0000-4000-8000-000000000001',
    '{"sections": ["politik"], "topic": "Granskning", "coverage_area": "sverige", "lead_image_credit": "Foto"}') #>> '{article,topic}',
  'Granskning', 'FR4.6: the editor chooses section, topic and coverage area');
select ok(
  (select w ->> 'body' = pg_temp.body('a') and w ->> 'headline' like ' Titel%' from public.editorial_get('a1000000-0000-4000-8000-000000000001') as w),
  'FR4.3: and the text is still exactly the same');
select is(
  public.editorial_link_analysis('a1000000-0000-4000-8000-000000000001', pg_temp.id_of('review-a'), false) ->> 'outcome',
  'origin_protected', 'FR4.3: it cannot be parted from its analysis');

-- Publishing (FR4.2, FR5) -------------------------------------------------------------------------------------

-- Why the article cannot be published right now.
create function pg_temp.refused(p_action text default 'publish') returns text language sql as $$
  select string_agg((item ->> 'field') || ' ' || (item ->> 'reason'), ', ')
  from jsonb_array_elements(pg_temp.publish('a1000000-0000-4000-8000-000000000001', p_action, now() + interval '1 day') -> 'problems') as item;
$$;
select is(pg_temp.refused('schedule'), 'analysis no_schedule', 'FR4.2: an external analysis cannot be scheduled');
select pg_temp.decide('review-a', 'a', 'held');
select is(pg_temp.refused(), 'analysis not_selected', 'FR4.2: one that is no longer selected is not published');
select pg_temp.decide('review-a', 'a', 'selected');
select pg_temp.receive(pg_temp.analysis('review-a', 'b', '{"documents": []}'));
select is(pg_temp.refused(), 'analysis new_version', 'FR4.2: nor when a newer version has arrived');
select pg_temp.receive(pg_temp.withdrawn('review-a', 'd'));
select is(pg_temp.refused(), 'analysis withdrawn', 'FR4.2: nor when it is withdrawn');
select is(pg_temp.decide('review-a', 'b', 'selected') ->> 'outcome', 'withdrawn', 'FR1.7: a withdrawn analysis cannot be selected');
select is(pg_temp.prepare('b') ->> 'outcome', 'withdrawn', 'FR4.2: nor prepared');
select is(pg_temp.decide('review-a', 'b', 'rejected', 'Tillbakadragen') ->> 'outcome', 'done', 'FR1.7: but it can be rejected');
select pg_temp.receive(pg_temp.analysis('review-a', 'a'));
select is(pg_temp.read('a1000000-0000-4000-8000-000000000001'), null, 'FR4.2: readers have seen nothing so far');
select is(pg_temp.publish('a1000000-0000-4000-8000-000000000001', 'publish') #>> '{article,state}', 'published', 'FR4.1: a selected version is published');
select is(
  pg_temp.read('a1000000-0000-4000-8000-000000000001') ->> 'body', pg_temp.body('a'), 'FR4.3: readers get the text exactly as it was received');
select is(
  pg_temp.read('a1000000-0000-4000-8000-000000000001') -> 'provenance',
  jsonb_set('{"analysis": {
    "source": "Granskningskällan", "page_url": "https://example.org/sv", "published_on": "2026-12-14", "changed_on": "2026-12-15",
    "covers": {"start": "2026-12-01", "end": "2026-12-14"}, "version": "aaaaaaaaaaaaaaaa",
    "documents": [
      {"id": "HD10458", "title": "Interpellation", "url": null, "state": "unavailable"},
      {"id": "", "title": null, "url": null, "state": "missing"},
      {"id": "HD3", "title": null, "url": null, "state": "unusable"}],
    "finding_sources": [
      {"name": "Riksdagen", "url": "https://example.org/r", "state": "available"},
      {"name": "SCB", "url": null, "state": "unusable"}]}}',
    '{analysis,id}', to_jsonb(pg_temp.id_of('review-a'))),
  'FR3.3, FR3.5, FR5.2, FR5.3: and the sources, each in one of four states, with nothing filled in');
select ok(
  pg_temp.read('a1000000-0000-4000-8000-000000000001')::text !~ 'Redaktör|Anteckning', 'NFR1: without notes or editors'' names');
select is((pg_temp.listed('review-a') ->> 'published')::boolean, true, 'FR2.1: the list shows that it is published');
select is(
  (select item ->> 'contributor_name' from jsonb_array_elements(public.editorial_list()) as item where item ->> 'slug' = 'granskningstest-2'),
  'Granskningskällan', 'FR4.5: the source stands where the contributor does in the list of articles');
select results_eq(
  $$ select total, (select slug from public.articles where id = ids[1]) from public.search_articles('granskningskällan') $$,
  $$ values (1::bigint, 'granskningstest-2') $$, 'FR5.5: readers find it by the name of its source');
select is((select total from public.search_articles('granskningsord')), 1::bigint, 'FR5.5: and by its text');

-- After publication (FR4.8, FR4.9, FR5.4) ------------------------------------------------------------------------

create temp table published as select pg_temp.read('a1000000-0000-4000-8000-000000000001') as article;
grant select on published to authenticated;
select pg_temp.decide('review-a', 'a', 'rejected', 'Ångrade oss');
select pg_temp.receive(pg_temp.analysis('review-a', 'b', '{"documents": []}'));
select pg_temp.receive(pg_temp.withdrawn('review-a', 'd'));
select is(
  pg_temp.read('a1000000-0000-4000-8000-000000000001'), (select article from published),
  'FR4.9: a decision, a new version or a withdrawal changes nothing that is published');
select is(
  (select item ->> 'flagged' from jsonb_array_elements(public.editorial_list()) as item where item ->> 'slug' = 'granskningstest-2'),
  'true', 'FR4.9: a withdrawal flags it for editors');
select is(
  pg_temp.save('a1000000-0000-4000-8000-000000000001', '{"sections": ["analys"]}') ->> 'outcome'
    || ' ' || (pg_temp.publish('a1000000-0000-4000-8000-000000000001', 'update') ->> 'outcome'),
  'saved done', 'The section of a version that is already public can be changed without a new decision');
select pg_temp.receive(pg_temp.analysis('review-a', 'b', '{"documents": []}'));
select pg_temp.decide('review-a', 'b', 'selected');
select pg_temp.prepare('b');
select results_eq(
  $$ select (w ->> 'has_changes')::boolean, (w ->> 'sources_changed')::boolean, w #>> '{analysis,version}', w ->> 'body' = pg_temp.body('b')
     from public.editorial_get('a1000000-0000-4000-8000-000000000001') as w $$,
  $$ values (true, true, repeat('b', 16), true) $$, 'FR4.7: a new selected version is prepared in the same article');
select is(
  pg_temp.read('a1000000-0000-4000-8000-000000000001') #>> '{provenance,analysis,version}', repeat('a', 16), 'FR4.9: readers keep the old one until then');
select pg_temp.decide('review-a', 'b', 'held');
select is(pg_temp.refused('update'), 'analysis not_selected', 'FR4.2: moving a published article to a version takes a decision on that version');
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{article,analysis,version}', (answer #>> '{article,has_changes}')::boolean
     from public.editorial_discard('a1000000-0000-4000-8000-000000000001',
       (public.editorial_get('a1000000-0000-4000-8000-000000000001') ->> 'revision')::integer) as answer $$,
  $$ values ('done', repeat('a', 16), false) $$, 'Discarding the changes goes back to the version that is public');
select pg_temp.decide('review-a', 'b', 'selected');
select pg_temp.prepare('b');
select pg_temp.publish('a1000000-0000-4000-8000-000000000001', 'update');
select results_eq(
  $$ select a ->> 'slug', a ->> 'body' = pg_temp.body('b'), a #>> '{provenance,analysis,version}', a #> '{provenance,analysis,documents}'
     from pg_temp.read('a1000000-0000-4000-8000-000000000001') as a $$,
  $$ values ('granskningstest-2', true, repeat('b', 16), '[]'::jsonb) $$, 'FR5.4: the published version and its sources change together, at the same address');
select is(
  public.editorial_unpublish('a1000000-0000-4000-8000-000000000001',
    (public.editorial_get('a1000000-0000-4000-8000-000000000001') ->> 'revision')::integer) ->> 'outcome',
  'done', 'FR4.8: an editor takes it down');
select is(pg_temp.read('a1000000-0000-4000-8000-000000000001'), null, 'FR4.8: and readers no longer see it');
select pg_temp.decide('review-a', 'b', 'held');
select is(pg_temp.refused(), 'analysis not_selected', 'FR4.2: after that, the decision is checked again');
reset role;
select results_eq(
  $$ select content #>> '{provenance,analysis,version}' from editorial.article_events
     where article_id = 'a1000000-0000-4000-8000-000000000001' and action in ('published', 'changes_published') order by id $$,
  $$ values (repeat('a', 16)), (repeat('a', 16)), (repeat('b', 16)) $$, 'FR5.4: the record keeps what was published, with its sources');

-- Torgny's own articles (FR6) ---------------------------------------------------------------------------------------

insert into public.contributors (id, slug, name, role, language, bio, topics)
values ('a1000000-0000-4000-8000-00000000000c', 'granskningsskribent', 'Skribent', 'Skribent', 'sv', 'Text', '{}');
select pg_temp.become('anna');
select pg_temp.save('a1000000-0000-4000-8000-000000000009',
  '{"sections": ["politik"], "contributor_id": "a1000000-0000-4000-8000-00000000000c"}');
select pg_temp.publish('a1000000-0000-4000-8000-000000000009', 'publish');
select is(pg_temp.read('a1000000-0000-4000-8000-000000000009') -> 'provenance', 'null', 'FR6.1: an own article without links says nothing about sources');
select public.editorial_link_analysis('a1000000-0000-4000-8000-000000000009', pg_temp.id_of('review-a'), true);
select is(pg_temp.read('a1000000-0000-4000-8000-000000000009') -> 'provenance', 'null', 'FR6.2: a new link does not reach readers by itself');
select results_eq(
  $$ select (w ->> 'has_changes')::boolean, (w ->> 'sources_changed')::boolean from public.editorial_get('a1000000-0000-4000-8000-000000000009') as w $$,
  $$ values (false, true) $$, 'FR6.2: but the editor sees that the sources have changed');
select pg_temp.publish('a1000000-0000-4000-8000-000000000009', 'update');
select is(
  (pg_temp.read('a1000000-0000-4000-8000-000000000009') #> '{provenance,built_on,0}') - 'id',
  jsonb_build_object('title', ' Titel b' || repeat('å', 400), 'language', 'sv', 'source', 'Granskningskällan', 'version', repeat('b', 16),
    'page_url', 'https://example.org/sv'),
  'FR6.1, FR6.3: published again, it shows the analysis, also one that is not selected');
select pg_temp.receive(pg_temp.analysis('review-a', 'c'));
select is(
  public.editorial_get('a1000000-0000-4000-8000-000000000009') ->> 'sources_changed', 'false',
  'FR6.2: a new version from the source does not mark the article as changed');
reset role;
select throws_ok(
  $$ update public.articles set contributor_id = null where id = 'a1000000-0000-4000-8000-000000000009' $$, '23514', null,
  'FR4.5: only an external analysis can be without a contributor');

select * from finish();

rollback;
