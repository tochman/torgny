-- pgTAP tests for reading in the language one prefers (US-0104). Ids such as FR2.1 are those of that
-- work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/reader_language.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. The articles are put
-- straight into the tables: how a link is made is tested in article_translations.test.sql.

begin;

create extension if not exists pgtap with schema extensions;

select plan(18);

-- Articles and helpers ---------------------------------------------------------------------------

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', json_build_object('role', p_who)::text, true),
    set_config('role', p_who, true);
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b4000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;

insert into auth.users (id, email, email_confirmed_at, created_at)
values ('f4000000-0000-4000-8000-000000000001', 'reader-anna@example.org', now(), now());
select editorial.add_editor('reader-anna@example.org', 'Anna Redaktör');
insert into public.contributors (id, slug, name, role, bio)
values ('c4000000-0000-4000-8000-000000000001', 'lasar-skribent', 'Läsar Skribent', 'Testare', 'Text');

-- 1 and its translation 2 are on the same topic. 3 is only in Swedish. The translation 5 of 4 has another
-- topic. The translation 7 of 6 is not public until tomorrow. 8 and 9 are one external analysis.
create temporary table sample (number integer, language text, days_ago integer, topic text, headline text, body text);
insert into sample values
  (1, 'sv', 10, 'Läsarämne', 'Ett', 'Om läsarord.'),
  (2, 'en',  8, 'Läsarämne', 'One läsarord', 'On ensamord.'),
  (3, 'sv',  9, 'Läsarämne', 'Tre', 'Text.'),
  (4, 'sv',  7, 'Läsarämne', 'Fyra', 'Text.'),
  (5, 'en',  6, 'Reader topic', 'Five', 'Text.'),
  (6, 'sv',  5, 'Läsarämne', 'Sex', 'Om schemaord.'),
  (7, 'en', -1, 'Läsarämne', 'Seven', 'On schemaord.'),
  (8, 'sv',  4, 'Läsarämne', 'Åtta', 'Om externord.'),
  (9, 'en',  3, 'Läsarämne', 'Nine', 'On externord.');

insert into editorial.articles (id, slug, language, headline, body)
select pg_temp.id(number), 'lasare-' || number, language, headline, body from sample where number < 8;
insert into editorial.article_translations (translation_id, original_id, mark, marked_by, translation_text, original_text)
select pg_temp.id(translation), pg_temp.id(original), 'reviewed', 'f4000000-0000-4000-8000-000000000001', '', ''
from (values (2, 1), (5, 4), (7, 6)) as links (translation, original);

insert into public.articles (
  id, slug, language, origin, status, format, sections, coverage_area, contributor_id, headline, body, topic,
  provenance, published_at
)
select
  pg_temp.id(number), 'lasare-' || number, language,
  case when number < 8 then 'contributor' else 'external_analysis' end,
  'published',
  case number when 3 then 'notice' else 'analysis' end,
  array['politik'],
  case number when 3 then 'sverige' else 'europa' end,
  case when number < 8 then 'c4000000-0000-4000-8000-000000000001'::uuid end,
  headline, body, topic,
  case when number >= 8 then '{"analysis": {"id": "reader-analysis", "source": "Läsarkällan"}}'::jsonb end,
  now() - make_interval(days => days_ago)
from sample;

-- The numbers of the articles on one page of a list, newest first as the function `articles` sorts them.
create function pg_temp.listed(
  p_reader text, p_topic text default null, p_contributors uuid[] default null,
  p_limit integer default 100, p_offset integer default 0
)
returns integer[] language sql as $$
  select coalesce(array_agg(split_part(slug, '-', 2)::integer order by published_at desc, id), '{}')
  from (
    select * from public.articles_for_reader(p_reader, p_topic => p_topic, p_contributors => p_contributors)
    order by published_at desc, id limit p_limit offset p_offset
  ) as page;
$$;
-- The numbers of the hits, best match first.
create function pg_temp.hits(p_query text, p_reader text default null, p_language text default null)
returns integer[] language sql as $$
  select coalesce(array_agg(split_part(a.slug, '-', 2)::integer order by hit.place), '{}')
  from public.search_articles(p_query, p_language, p_reader_language => p_reader) as found
  cross join lateral unnest(found.ids) with ordinality as hit (id, place)
  join public.articles a on a.id = hit.id;
$$;
create function pg_temp.contributor() returns uuid[] language sql as $$
  select array['c4000000-0000-4000-8000-000000000001'::uuid];
$$;

select pg_temp.become('anon');

-- Which articles are language versions of each other (FR2.1, FR4.2, NFR2) ------------------------------

select results_eq(
  $$ select * from public.language_versions(array[pg_temp.id(1), pg_temp.id(5), pg_temp.id(8)]) order by article_id $$,
  $$ values (pg_temp.id(1), pg_temp.id(2)), (pg_temp.id(5), pg_temp.id(4)), (pg_temp.id(8), pg_temp.id(9)) $$,
  'FR2.1, FR4.2: an article leads to its translation or original, and an external analysis to its other language'
);
select is(
  (select count(*) from public.language_versions() where article_id::text like 'b4000000-%'), 6::bigint,
  'FR2.1: without ids, every pair is given, both ways'
);
select is_empty(
  $$ select * from public.language_versions(array[pg_temp.id(3), pg_temp.id(6), pg_temp.id(7)]) $$,
  'NFR2: a version that is not public yet is not mentioned, and gets no answer itself'
);

-- Lists (FR2.1 to FR2.3, FR2.5, NFR2) --------------------------------------------------------------------

select is(
  pg_temp.listed('sv', 'Läsarämne'), array[8, 6, 4, 3, 1],
  'FR2.1, FR2.3: a Swedish reader gets each pair once, in Swedish, at the date of that version'
);
select is(
  pg_temp.listed('en', 'Läsarämne'), array[9, 6, 4, 2, 3],
  'FR2.1 to FR2.3, NFR2: an English reader gets it in English, and the Swedish one when the other is on another topic or not public'
);
select is(pg_temp.listed('sv', 'Reader topic'), array[5], 'FR2.2: the only version that fits is listed whatever its language');
select is(
  array[pg_temp.listed('sv', p_contributors => pg_temp.contributor()), pg_temp.listed('en', p_contributors => pg_temp.contributor())],
  array[array[6, 4, 3, 1], array[6, 5, 2, 3]],
  'FR2.1, FR2.5: a contributor''s articles are counted once each'
);
select results_eq(
  $$ select slug from public.articles_for_reader(
       'en', 'politik', 'europa', 'analysis', 'Läsarämne', pg_temp.contributor(), 'contributor', 'external_analysis')
     order by published_at desc $$,
  $$ values ('lasare-6'), ('lasare-4'), ('lasare-2') $$,
  'FR2.2: an article must match every filter'
);
select results_eq(
  $$ select slug from public.articles_for_reader('sv', p_topic => 'Läsarämne', p_origin => 'external_analysis') $$,
  $$ values ('lasare-8') $$,
  'FR2.2: also its origin'
);
select results_eq(
  $$ select pg_temp.listed('en', 'Läsarämne', p_limit => 2), pg_temp.listed('en', 'Läsarämne', p_limit => 2, p_offset => 2),
       pg_temp.listed('en', 'Läsarämne', p_limit => 2, p_offset => 4) $$,
  $$ values (array[9, 6], array[4, 2], array[3]) $$,
  'FR2.5: "show more" neither repeats nor leaves out an article'
);

-- Searching (FR5.1, NFR2, NFR4) ------------------------------------------------------------------------------

select is(pg_temp.hits('läsarord'), array[2], 'NFR4: without a reader''s language, the better match is the hit');
select results_eq(
  $$ select pg_temp.hits('läsarord', 'sv'), pg_temp.hits('läsarord', 'en') $$,
  $$ values (array[1], array[2]) $$,
  'FR5.1: with it, the version in that language is, also when the other one matches better'
);
select is(pg_temp.hits('ensamord', 'sv'), array[2], 'FR5.1: when only one of them matches, that one is the hit');
select is(pg_temp.hits('läsarord', 'sv', 'en'), array[2], 'FR2.4: a language filter goes before the reader''s language');
select is(pg_temp.hits('externord', 'sv'), array[9, 8], 'FR5.1: the two languages of an external analysis stay two hits');
select is(pg_temp.hits('schemaord', 'en'), array[6], 'NFR2: a version that is not public does not hide the one that is');
select is(
  (select total from public.search_articles('läsarord', p_limit => 1, p_reader_language => 'sv')), 1::bigint,
  'FR2.5: and the total counts the pair once'
);

-- A signed-in person reads as a visitor does ------------------------------------------------------------------

select pg_temp.become('authenticated');
select is(pg_temp.listed('en', 'Läsarämne'), array[9, 6, 4, 2, 3], 'NFR2: a signed-in person gets the same list');

select * from finish();
rollback;
