-- pgTAP tests for searching articles and contributors (FR2.2-FR2.4, FR2.6, FR2.8,
-- FR2.10, FR2.11, NFR4).
-- Run with: npx supabase start && npx supabase test db
-- Everything runs in one transaction that is rolled back. The test rows have their own
-- topics and made-up words, so the sample content never counts as a hit.

begin;

create extension if not exists pgtap with schema extensions;

select plan(34);

-- Test rows (as the table owner, RLS bypassed) ----------------------------------

insert into public.contributors (slug, name, role, language, bio, topics)
values
  ('sok-kvarnbo', 'Kvarnbo Zetterlind', 'Krönikör', 'sv', 'Ordet bioordet står bara här.', array['Ljusterö']),
  ('sok-adelsvard', 'Adelsvärd Qvist', 'Kvarnboforskare', 'sv', 'Text', array['Fjärrvärmepriset']),
  ('sok-writer', 'Wilma Quillfeather', 'Zeppelin analyst', 'en', 'Text', array['Zeppelin policies']),
  ('sok-utkast', 'Utkastare Hemligsson', 'Skribent', 'sv', 'Text', '{}');

insert into public.articles
  (slug, language, status, format, sections, coverage_area, topic, headline, standfirst, body, contributor_id, published_at)
select
  t.slug, t.language, t.status, t.format, t.sections, t.coverage_area, t.topic,
  t.headline, t.standfirst, t.body, c.id, t.published_at::timestamptz
from (values
  -- Matching.
  ('sok-elpriset', 'sv', 'published', 'analysis', array['politik'], 'sverige', 'Sökprov', 'Elpriset rusar', null, 'Om energipolitik, EU:s regler, COVID-19 och vindkraft/kärnkraft.', 'sok-adelsvard', '2026-01-01'),
  ('sok-taxes', 'en', 'published', 'column', array['ideer'], 'europa', 'Searchprobe', 'Lower taxes', null, 'The committee was debating.', 'sok-writer', '2026-01-02'),
  -- Ranking: the same made-up word in one field each; the author's name holds it too.
  ('sok-rang-body', 'sv', 'published', 'analysis', array['analys'], 'europa', 'Rangprov', 'Rubrik', 'Ingress', 'Här står kvarnbo.', 'sok-adelsvard', '2026-02-09'),
  ('sok-rang-author', 'sv', 'published', 'analysis', array['analys'], 'europa', 'Rangprov', 'Rubrik', 'Ingress', 'Text', 'sok-kvarnbo', '2026-02-08'),
  ('sok-rang-topic', 'sv', 'published', 'notice', array['analys'], 'varlden', 'Kvarnbo', 'Rubrik', 'Ingress', 'Text', 'sok-adelsvard', '2026-02-07'),
  ('sok-rang-standfirst-all', 'sv', 'published', 'analysis', array['eu'], 'sverige', 'Kvarnbo', 'Rubrik', 'Om Kvarnbo', 'Och kvarnbo igen.', 'sok-kvarnbo', '2026-02-06'),
  ('sok-rang-headline-old', 'sv', 'published', 'analysis', array['eu'], 'sverige', 'Rangprov', 'Kvarnbo först', 'Ingress', 'Text', 'sok-adelsvard', '2026-02-01'),
  ('sok-rang-headline-new', 'en', 'published', 'analysis', array['eu'], 'sverige', 'Rangprov', 'Kvarnbo again', 'Ingress', 'Text', 'sok-adelsvard', '2026-02-02'),
  -- A draft that holds every word, by a contributor with nothing published.
  ('sok-utkast', 'sv', 'draft', 'analysis', array['politik'], 'sverige', 'Sökprov', 'Elpriset kvarnbo hemligord', null, 'Text', 'sok-utkast', null)
) as t (slug, language, status, format, sections, coverage_area, topic, headline, standfirst, body, contributor, published_at)
join public.contributors c on c.slug = t.contributor;

-- The slugs of one page of hits, in rank order.
create function pg_temp.hits(
  p_query text, p_language text default null, p_topic text default null, p_format text default null,
  p_coverage text default null, p_section text default null, p_limit integer default 24, p_offset integer default 0
)
returns text[] language sql as $$
  select coalesce(array_agg(a.slug order by hit.place), '{}')
  from public.search_articles(p_query, p_language, p_topic, p_format, p_coverage, p_section, p_limit, p_offset) as found
  cross join lateral unnest(found.ids) with ordinality as hit (id, place)
  join public.articles a on a.id = hit.id;
$$;

create function pg_temp.people(p_query text, p_limit integer default 24)
returns text[] language sql as $$
  select coalesce(array_agg(c.slug order by hit.place), '{}')
  from unnest(public.search_contributors(p_query, p_limit)) with ordinality as hit (id, place)
  join public.contributors c on c.id = hit.id;
$$;

select is(
  (select count(*)::integer from public.articles
   where search_vector @@ to_tsquery('simple', 'hemligord')),
  1,
  'The draft is indexed too, so the tests below show that it is kept out'
);

-- As an anonymous visitor ---------------------------------------------------------
set local role anon;

-- Matching (FR2.4) ------------------------------------------------------------------

select is(pg_temp.hits('elpriser', p_topic => 'Sökprov'), array['sok-elpriset'], 'FR2.4: "elpriser" finds "elpriset"');
select is(pg_temp.hits('energi', p_topic => 'Sökprov'), array['sok-elpriset'], 'FR2.4: "energi" finds "energipolitik"');
select is(pg_temp.hits('politik', p_topic => 'Sökprov'), '{}'::text[], 'FR2.4: search does not look inside compound words');
select is(pg_temp.hits('ELPRISET', p_topic => 'Sökprov'), array['sok-elpriset'], 'FR2.4: upper case makes no difference');
select is(pg_temp.hits('KÄRNKRAFT', p_topic => 'Sökprov'), array['sok-elpriset'], 'FR2.4: nor do upper case Å, Ä and Ö, and words joined by a slash are found');
select is(pg_temp.hits(U&'ka\0308rnkraft', p_topic => 'Sökprov'), array['sok-elpriset'], 'FR2.4: an Ä written as two characters is the same letter');
select is(pg_temp.hits('covid-19 eu', p_topic => 'Sökprov'), array['sok-elpriset'], 'FR2.4: words with a hyphen or a colon are found');
select is(pg_temp.hits('taxed debates', p_topic => 'Searchprobe'), array['sok-taxes'], 'FR2.4: an English article matches inflected English');

-- Order (FR2.2) -----------------------------------------------------------------------

select is(
  pg_temp.hits('kvarnbo'),
  array[
    'sok-rang-headline-new', 'sok-rang-headline-old', 'sok-rang-standfirst-all',
    'sok-rang-topic', 'sok-rang-author', 'sok-rang-body'
  ],
  'FR2.2: headline, standfirst, topic, author, body; newest first when equal; a headline outranks every other field together'
);

-- Several words (FR2.4) ------------------------------------------------------------------

select is(pg_temp.hits('elpriset vindkraft'), array['sok-elpriset'], 'FR2.4: every word matches, in different fields');
select is(pg_temp.hits('elpriset finnsinte'), '{}'::text[], 'FR2.4: an article that lacks one of the words is no hit');
select is(pg_temp.hits('elpriser adelsvärd'), array['sok-elpriset'], 'FR2.2, FR2.4: one of the words may be the author''s name');

-- Filters, total and paging (FR2.6, FR2.8) --------------------------------------------------

select is(pg_temp.hits('kvarnbo', p_language => 'en'), array['sok-rang-headline-new'], 'FR2.6: by language');
select is(pg_temp.hits('kvarnbo', p_topic => 'Kvarnbo'), array['sok-rang-standfirst-all', 'sok-rang-topic'], 'FR2.6: by topic');
select is(pg_temp.hits('kvarnbo', p_format => 'notice'), array['sok-rang-topic'], 'FR2.6: by format');
select is(pg_temp.hits('kvarnbo', p_coverage => 'varlden'), array['sok-rang-topic'], 'FR2.6: by coverage area');
select is(pg_temp.hits('kvarnbo', p_section => 'analys'), array['sok-rang-topic', 'sok-rang-author', 'sok-rang-body'], 'FR2.6: by section');
select is(
  pg_temp.hits('kvarnbo', p_language => 'sv', p_coverage => 'sverige', p_topic => 'Rangprov'),
  array['sok-rang-headline-old'],
  'FR2.6: filters combine'
);
select is(
  (select total from public.search_articles('kvarnbo', p_section => 'analys', p_limit => 1)),
  3::bigint,
  'FR2.8: the total counts every hit that passes the filters, not only the page'
);
select is(pg_temp.hits('kvarnbo', p_limit => 2, p_offset => 2), array['sok-rang-standfirst-all', 'sok-rang-topic'], 'FR2.8: the next page goes on in the same order');
select results_eq(
  $$ select ids, total from public.search_articles('kvarnbo', p_offset => 100) $$,
  $$ values ('{}'::uuid[], 6::bigint) $$,
  'FR2.8: a page past the end is empty and keeps the total'
);
select results_eq(
  $$ select cardinality(ids), total from public.search_articles('kvarnbo', p_limit => -5, p_offset => -5) $$,
  $$ values (1, 6::bigint) $$,
  'NFR4: limits outside the allowed range are capped, not an error'
);

-- Drafts (FR2.11, NFR4) --------------------------------------------------------------------------

select results_eq(
  $$ select ids, total from public.search_articles('hemligord') $$,
  $$ values ('{}'::uuid[], 0::bigint) $$,
  'FR2.11, NFR4: a draft is neither returned nor counted'
);
select is_empty(
  $$ select 1 from public.articles where search_vector @@ to_tsquery('simple', 'hemligord') $$,
  'FR2.11, NFR4: a draft cannot be read through its search index either'
);
select is(public.search_contributors('hemligord'), '{}'::uuid[], 'FR2.11, NFR4: a draft does not lead to its contributor');

-- Special characters (FR2.10) ----------------------------------------------------------------------

select is_empty(
  $$ select q, found.total
     from unnest(array['''', '"', '\', ':*', '&|!()', '%', '_', '<->', '', '   ', U&'\00A0', '€ – …']) as q
     cross join lateral public.search_articles(q) as found
     where found.total <> 0 or found.ids <> '{}' $$,
  'FR2.10: empty text and only symbols give no error and no article'
);
select is_empty(
  $$ select q from unnest(array['''', '"', '\', ':*', '&|!()', '%', '_', '<->', '', '   ']) as q
     where public.search_contributors(q) <> '{}' $$,
  'FR2.10: nor any contributor'
);
select is(
  pg_temp.hits('"elpriset" & !(vindkraft:*) \ '' %', p_topic => 'Sökprov'),
  array['sok-elpriset'],
  'FR2.10: symbols around words are ignored'
);
select results_eq(
  $$ select (select total from public.search_articles(null)), public.search_contributors(null) $$,
  $$ values (0::bigint, '{}'::uuid[]) $$,
  'FR2.10: a missing text gives no hits'
);

-- Contributors (FR2.3) -----------------------------------------------------------------------------

select is(
  pg_temp.people('kvarnbo'),
  array['sok-kvarnbo', 'sok-adelsvard'],
  'FR2.3: by name and by role, the name first'
);
select is(pg_temp.people('fjärrvärmepriser'), array['sok-adelsvard'], 'FR2.3: by topic, in inflected Swedish');
select is(pg_temp.people('quill policy'), array['sok-writer'], 'FR2.3: every word matches, in the name or an English topic');
select is(pg_temp.people('bioordet'), '{}'::text[], 'FR2.3: the biography is not searched');

select * from finish();

rollback;
