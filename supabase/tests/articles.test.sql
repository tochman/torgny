-- pgTAP tests for public.articles (US-0101 FR2.1, FR2.3; author now from contributors).
-- Run with: npx supabase start && npx supabase test db
-- Requires the seed in supabase/seed.sql (applied by `supabase start` / `supabase db reset`).

begin;

create extension if not exists pgtap with schema extensions;

select plan(5);

-- As an anonymous visitor -------------------------------------------------
set local role anon;

select results_eq(
  $$ select slug from public.articles
     where slug in ('europa-behover-en-gemensam-energipolitik',
                    'liberal-democracy-needs-better-arguments',
                    'utkast-som-inte-far-synas')
     order by slug $$,
  $$ values ('europa-behover-en-gemensam-energipolitik'::text),
            ('liberal-democracy-needs-better-arguments'::text) $$,
  'anon sees the published seed articles and not the draft'
);

select is_empty(
  $$ select 1 from public.articles where status <> 'published' $$,
  'anon cannot see any draft article'
);

-- As the table owner (constraints apply regardless of RLS) -----------------
reset role;

select col_is_null('public', 'articles', 'author_name', 'author_name is optional while it is phased out (replaced by contributor_id)');

select throws_ok(
  $$ insert into public.articles (slug, language, headline, body, contributor_id)
     values ('tysk-artikel', 'de', 'Rubrik', 'Text',
             (select id from public.contributors where slug = 'torgnys-redaktion')) $$,
  '23514',
  null,
  'language outside sv/en is rejected'
);

select throws_ok(
  $$ insert into public.articles (slug, language, headline, body, contributor_id)
     values ('europa-behover-en-gemensam-energipolitik', 'sv', 'Kopia', 'Text',
             (select id from public.contributors where slug = 'torgnys-redaktion')) $$,
  '23505',
  null,
  'a duplicate slug is rejected'
);

select * from finish();

rollback;
