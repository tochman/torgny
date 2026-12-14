-- pgTAP tests for the content model (FR2.1–FR2.7, FR9.1, FR11.1, FR11.3, NFR6).
-- Run with: npx supabase start && npx supabase test db
-- Uses supabase/seed.sql (drafts and a draft ad on purpose) and the sample content migration.
-- FR11.3 (the sample migration only inserts, idempotently) is checked statically in
-- src/test/sampleContentMigration.test.ts.

begin;

create extension if not exists pgtap with schema extensions;

select plan(14);

-- As an anonymous visitor -------------------------------------------------
set local role anon;

select is_empty(
  $$ select 1 from public.articles where 'eu' = any(sections) and status = 'draft' $$,
  'FR2.7: a draft article tagged eu is invisible to anon'
);

select results_eq(
  $$ select count(*)::int from public.articles where slug = 'utkast-som-inte-far-synas' $$,
  $$ values (0) $$,
  'FR2.7: the seeded draft is not readable by slug'
);

select is_empty(
  $$ select 1 from public.ads where status <> 'published' $$,
  'FR2.7: draft ads are invisible to anon'
);

select isnt_empty(
  $$ select 1 from public.ads where sponsor_name = 'Lokal Sponsor' $$,
  'FR2.6: published ads are readable by anon'
);

select isnt_empty(
  $$ select 1 from public.contributors where slug = 'torgnys-redaktion' $$,
  'FR2.4: contributors are readable by anon'
);

select throws_ok(
  $$ insert into public.contributors (slug, name, role, bio) values ('intrang', 'X', 'Y', 'Z') $$,
  '42501',
  null,
  'NFR6: anon cannot insert contributors'
);

select throws_ok(
  $$ insert into public.ads (sponsor_name, headline, link_url) values ('X', 'Y', 'https://example.org') $$,
  '42501',
  null,
  'NFR6: anon cannot insert ads'
);

select throws_ok(
  $$ insert into public.articles (slug, language, headline, body, contributor_id)
     values ('intrang', 'sv', 'X', 'Y', '00000000-0000-0000-0000-000000000000') $$,
  '42501',
  null,
  'NFR6: anon cannot insert articles'
);

-- Sample content (FR11.1) ----------------------------------------------------

select results_eq(
  $$ select count(distinct format)::int from public.articles
     where format in ('analysis', 'big_question', 'opposing_view', 'notice', 'eu_monitor') $$,
  $$ values (5) $$,
  'FR11.1: every homepage format has published content'
);

select results_eq(
  $$ select count(*)::int from unnest(array['politik', 'eu', 'analys', 'debatt', 'ideer']) as s(section)
     where exists (select 1 from public.articles a where s.section = any(a.sections)) $$,
  $$ values (5) $$,
  'FR11.1: every section has at least one published article'
);

select is_empty(
  $$ select 1 from public.articles where lead_image_url is not null and (lead_image_alt is null or lead_image_credit is null) $$,
  'FR3.2: every published lead image has alt text and a credit'
);

-- Constraints (as the table owner, RLS bypassed) ------------------------------
reset role;

select throws_ok(
  $$ insert into public.articles (slug, language, status, format, sections, headline, body, contributor_id, published_at)
     values ('utan-sektion', 'sv', 'published', 'analysis', '{}', 'Rubrik', 'Text',
             (select id from public.contributors where slug = 'torgnys-redaktion'), now()) $$,
  '23514',
  null,
  'FR2.2: a published article without sections is rejected'
);

select throws_ok(
  $$ insert into public.articles (slug, language, format, sections, headline, body, contributor_id, paired_article_id)
     values ('fel-par', 'sv', 'analysis', array['eu'], 'Rubrik', 'Text',
             (select id from public.contributors where slug = 'torgnys-redaktion'),
             (select id from public.articles where slug = 'lokal-motstridig-ja')) $$,
  '23514',
  null,
  'FR2.5: paired_article_id is rejected on a non-opposing format'
);

select throws_ok(
  $$ insert into public.ads (sponsor_name, headline, link_url) values ('X', 'Y', 'http://example.org') $$,
  '23514',
  null,
  'FR2.6: an ad link must be https'
);

select * from finish();

rollback;
