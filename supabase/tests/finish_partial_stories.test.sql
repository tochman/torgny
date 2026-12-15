-- pgTAP tests for formats, profile language, ad placement and period, and filter options
-- (FR2.1, FR3.4, FR4.1, FR5.1-FR5.3, FR5.5, NFR4).
-- Run with: npx supabase start && npx supabase test db
-- Everything runs in one transaction, where now() stands still, so exact start and end
-- times can be tested.

begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

-- Test rows (as the table owner, RLS bypassed) ----------------------------------

insert into public.ads (sponsor_name, headline, link_url, status, published_at, starts_at, ends_at)
values
  ('Period', 'startar nu', 'https://example.org', 'published', now(), now(), null),
  ('Period', 'pågår', 'https://example.org', 'published', now(), now() - interval '1 day', now() + interval '1 second'),
  ('Period', 'framtida', 'https://example.org', 'published', now(), now() + interval '1 second', null),
  ('Period', 'slutar nu', 'https://example.org', 'published', now(), now() - interval '1 day', now()),
  ('Period', 'utkast', 'https://example.org', 'draft', null, now() - interval '1 day', null);

insert into public.articles
  (slug, language, status, format, sections, coverage_area, topic, headline, body, contributor_id, published_at)
select
  t.slug, t.language, t.status, t.format, t.sections, t.coverage_area, t.topic, 'Rubrik', 'Text', c.id, now()
from public.contributors c,
  (values
    ('filter-publicerad', 'en', 'published', 'interview', array['ideer'], 'varlden', 'Filtertest publicerad'),
    ('filter-utkast', 'en', 'draft', 'series', array['ideer'], 'varlden', 'Filtertest utkast'),
    ('filter-blankt-amne', 'en', 'published', 'column', array['ideer'], 'varlden', '  ')
  ) as t (slug, language, status, format, sections, coverage_area, topic)
where c.slug = 'torgnys-redaktion';

-- Formats ------------------------------------------------------------------------

select lives_ok(
  $$ insert into public.articles (slug, language, format, headline, body, contributor_id)
     select 'format-' || replace(f, '_', '-'), 'sv', f, 'Rubrik', 'Text',
            (select id from public.contributors where slug = 'torgnys-redaktion')
     from unnest(array['daily_briefing', 'explainer', 'interview', 'column', 'series']) as f $$,
  'FR2.1: the five new formats are accepted'
);

select throws_ok(
  $$ insert into public.articles (slug, language, format, headline, body, contributor_id)
     values ('format-okant', 'sv', 'podcast', 'Rubrik', 'Text',
             (select id from public.contributors where slug = 'torgnys-redaktion')) $$,
  '23514',
  null,
  'FR2.1: an unknown format is rejected'
);

-- Profile language -----------------------------------------------------------------

select is_empty(
  $$ select 1 from public.contributors where language <> 'sv' $$,
  'FR4.1: existing contributors, and new ones by default, are Swedish'
);

select throws_ok(
  $$ update public.contributors set language = 'de' where slug = 'torgnys-redaktion' $$,
  '23514',
  null,
  'FR4.1: a profile language outside sv/en is rejected'
);

-- Ad placement and period -------------------------------------------------------------

select throws_ok(
  $$ insert into public.ads (sponsor_name, headline, link_url, placement)
     values ('X', 'Y', 'https://example.org', 'sidebar') $$,
  '23514',
  null,
  'FR5.1: an unknown placement is rejected'
);

select throws_ok(
  $$ insert into public.ads (sponsor_name, headline, link_url, starts_at, ends_at)
     values ('X', 'Y', 'https://example.org', now(), now()) $$,
  '23514',
  null,
  'FR5.2: an end time equal to the start is rejected'
);

select throws_ok(
  $$ insert into public.ads (sponsor_name, headline, link_url, starts_at, ends_at)
     values ('X', 'Y', 'https://example.org', now(), now() - interval '1 day') $$,
  '23514',
  null,
  'FR5.2: an end time before the start is rejected'
);

-- As an anonymous visitor ---------------------------------------------------------------
set local role anon;

select isnt_empty(
  $$ select 1 from public.ads where sponsor_name = 'Period' and headline = 'startar nu' $$,
  'FR5.3: an ad is visible from exactly its start time'
);

select isnt_empty(
  $$ select 1 from public.ads where sponsor_name = 'Period' and headline = 'pågår' $$,
  'FR5.3: an ad is visible until its end time'
);

select is_empty(
  $$ select 1 from public.ads where sponsor_name = 'Period' and headline = 'framtida' $$,
  'FR5.3: a future ad is invisible'
);

select is_empty(
  $$ select 1 from public.ads where sponsor_name = 'Period' and headline = 'slutar nu' $$,
  'FR5.3: an ad is invisible from exactly its end time'
);

select is_empty(
  $$ select 1 from public.ads where sponsor_name = 'Period' and headline = 'utkast' $$,
  'NFR4: a draft ad is invisible during its period'
);

select results_eq(
  $$ select placement, starts_at = published_at, ends_at is null
     from public.ads where sponsor_name = 'Nordic Energy Group' $$,
  $$ values ('homepage'::text, true, true) $$,
  'FR5.5: the sample ad keeps running, from when it was published'
);

select results_eq(
  $$ select formats, topics, languages from public.article_filter_options(null, 'varlden') $$,
  $$ select array['column', 'interview'], array['Filtertest publicerad'], array['en'] $$,
  'FR3.4, NFR4: options come from published articles only, without blank topics'
);

select results_eq(
  $$ select 'Filtertest publicerad' = any(topics), 'varlden' = any(coverage_areas)
     from public.article_filter_options('ideer', null) $$,
  $$ values (true, true) $$,
  'FR3.4: options for a section include its articles'
);

select results_eq(
  $$ select 'Filtertest publicerad' = any(topics), 'varlden' = any(coverage_areas)
     from public.article_filter_options('eu', null) $$,
  $$ values (false, false) $$,
  'FR3.4: options for a section leave out other sections'
);

select results_eq(
  $$ select formats, coverage_areas, topics, languages from public.article_filter_options('eu', 'finns-inte') $$,
  $$ select '{}'::text[], '{}'::text[], '{}'::text[], '{}'::text[] $$,
  'FR3.4: a page without articles has no options'
);

select * from finish();

rollback;
