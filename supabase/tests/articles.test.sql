-- pgTAP tests for public.articles (FR2.1, FR2.3).
-- Run with: npx supabase start && npx supabase test db
-- Requires the seed in supabase/seed.sql (applied by `supabase start` / `supabase db reset`).

begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

-- As an anonymous visitor -------------------------------------------------
set local role anon;

select results_eq(
  $$ select slug from public.articles order by slug $$,
  $$ values ('europa-behover-en-gemensam-energipolitik'::text),
            ('liberal-democracy-needs-better-arguments'::text) $$,
  'anon sees exactly the published articles'
);

select is_empty(
  $$ select 1 from public.articles where slug = 'utkast-som-inte-far-synas' $$,
  'anon cannot see the draft article'
);

-- As the table owner (constraints apply regardless of RLS) -----------------
reset role;

select throws_ok(
  $$ insert into public.articles (slug, language, headline, body, author_name)
     values ('tysk-artikel', 'de', 'Rubrik', 'Text', 'Redaktionen') $$,
  '23514',
  null,
  'language outside sv/en is rejected'
);

select throws_ok(
  $$ insert into public.articles (slug, language, headline, body, author_name)
     values ('europa-behover-en-gemensam-energipolitik', 'sv', 'Kopia', 'Text', 'Redaktionen') $$,
  '23505',
  null,
  'a duplicate slug is rejected'
);

select * from finish();

rollback;
