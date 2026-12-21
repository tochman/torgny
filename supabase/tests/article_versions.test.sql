-- pgTAP tests for the kept versions of an article (US-0609). Ids such as FR1.1 are those of that work's
-- requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/article_versions.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still.
--
-- editor_tool.test.sql tries every editorial_* function, also this one, with nulls as a visitor, a
-- signed-in person who is not an editor, and a removed, deleted or blocked one.

begin;

create extension if not exists pgtap with schema extensions;

select plan(8);

-- People, an article and helpers ---------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f3000000-0000-4000-8000-000000000001', 'versions-anna@example.org', now(), now()),
  ('f3000000-0000-4000-8000-000000000002', 'versions-bertil@example.org', now(), now()),
  ('f3000000-0000-4000-8000-000000000003', 'versions-nobody@example.org', now(), now());
select editorial.add_editor('versions-anna@example.org', 'Anna Redaktör');
select editorial.add_editor('versions-bertil@example.org', 'Bertil Redaktör');

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', json_build_object(
      'role', 'authenticated',
      'sub', 'f3000000-0000-4000-8000-00000000000' || case p_who
        when 'anna' then '1' when 'bertil' then '2' when 'nobody' then '3' end)::text, true),
    set_config('role', 'authenticated', true);
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b3000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.article(p_headline text) returns jsonb language sql as $$
  select jsonb_build_object(
    'headline', p_headline,
    'slug', 'versioner-ett',
    'body', 'Text till ' || p_headline,
    'language', 'sv',
    'format', 'editorial',
    'contributor_id', 'c3000000-0000-4000-8000-000000000001',
    'sections', jsonb_build_array('debatt'));
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select (public.editorial_get(pg_temp.id(p_number)) ->> 'revision')::integer;
$$;

insert into public.contributors (id, slug, name, role, bio)
values ('c3000000-0000-4000-8000-000000000001', 'versioner-skribent', 'Versioner Skribent', 'Testare', 'Text');

-- Which versions there are (FR1.1, FR1.2) --------------------------------------------------------------

select pg_temp.become('anna');
select public.editorial_save(pg_temp.id(1), null, pg_temp.article('Första'));
select is(public.editorial_versions(pg_temp.id(1)), '[]'::jsonb, 'FR1.1: an article that was never published has none');

select public.editorial_publish(pg_temp.id(1), pg_temp.revision(1), 'publish');
select pg_temp.become('bertil');
select public.editorial_save(pg_temp.id(1), pg_temp.revision(1), pg_temp.article('Andra'));
select public.editorial_publish(pg_temp.id(1), pg_temp.revision(1), 'update');
-- An ordinary save, and an event without a copy.
select public.editorial_save(pg_temp.id(1), pg_temp.revision(1), pg_temp.article('Tredje'));
select public.editorial_unpublish(pg_temp.id(1), pg_temp.revision(1));

select results_eq(
  $$ select v ->> 'action', v ->> 'actor', (v ->> 'at')::timestamptz, (v ->> 'publish_at')::timestamptz,
       v #>> '{content,headline}', v #>> '{content,body}'
     from jsonb_array_elements(public.editorial_versions(pg_temp.id(1))) with ordinality as list (v, nth) order by nth $$,
  $$ values
       ('changes_published', 'Bertil Redaktör', now(), now(), 'Andra', 'Text till Andra'),
       ('published', 'Anna Redaktör', now(), now(), 'Första', 'Text till Första') $$,
  'FR1.1, FR1.2: each publication is a version with what, who, when and the text, the newest first. A save and an unpublication are none'
);
select is(
  public.editorial_versions('b3000000-0000-4000-8000-000000000099'), '[]'::jsonb,
  'FR1.1: an unknown article has none'
);

reset role;
insert into editorial.article_events (article_id, action, content)
values (pg_temp.id(1), 'imported', '{"headline": "Införd", "provenance": {"built_on": []}}');
select pg_temp.become('anna');
select results_eq(
  $$ select v ->> 'action', v ->> 'actor', v -> 'content'
     from (select public.editorial_versions(pg_temp.id(1)) -> 0 as v) as newest $$,
  $$ values ('imported', null::text, '{"headline": "Införd"}'::jsonb) $$,
  'FR1.2: an imported version has no person, and the sources are not a part of the text'
);

-- Who can read them (FR1.3, NFR1) -------------------------------------------------------------------------

select pg_temp.become('nobody');
select throws_ok(
  $$ select public.editorial_versions(pg_temp.id(1)) $$, '42501', null,
  'FR1.3: a signed-in person who is not an editor is refused'
);
reset role;
select is(
  has_function_privilege('anon', 'public.editorial_versions(uuid)', 'execute'), false,
  'NFR1: a visitor has no right to run it'
);

-- An archived article (FR2.6) ---------------------------------------------------------------------------------

select pg_temp.become('anna');
select is(
  public.editorial_archive(pg_temp.id(1), pg_temp.revision(1), null) ->> 'outcome', 'done',
  'FR2.6: the article is archived'
);
select is(
  jsonb_array_length(public.editorial_versions(pg_temp.id(1))), 3,
  'FR2.6: and its versions can still be read'
);

select * from finish();
rollback;
