-- pgTAP tests for when an article was first published and last updated (US-0108). Ids such as FR1.1 are
-- those of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/article_dates.test.sql
-- Everything runs in one transaction that is rolled back. now() stands still in it, so what is to have
-- happened earlier is moved back by the owner.

begin;

create extension if not exists pgtap with schema extensions;

select plan(16);

-- People, articles and helpers -----------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at)
values ('f6000000-0000-4000-8000-000000000001', 'dates-bertil@example.org', now(), now());
select editorial.add_editor('dates-bertil@example.org', 'Bertil Redaktör');

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      else '{"role":"authenticated","sub":"f6000000-0000-4000-8000-000000000001"}'
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' else 'authenticated' end, true);
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b6000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select (public.editorial_get(pg_temp.id(p_number)) ->> 'revision')::integer;
$$;
-- Each of these gives the outcome. 2 is English and the others Swedish.
create function pg_temp.save(p_number integer, p_body text default 'Text.') returns text language sql as $$
  select public.editorial_save(pg_temp.id(p_number), pg_temp.revision(p_number), jsonb_build_object(
    'headline', 'Daterad ' || p_number, 'slug', 'daterad-' || p_number, 'body', p_body,
    'language', case p_number when 2 then 'en' else 'sv' end,
    'contributor_id', 'c6000000-0000-4000-8000-000000000001',
    'sections', jsonb_build_array('politik'))) ->> 'outcome';
$$;
create function pg_temp.publish(p_number integer, p_action text default 'publish', p_at timestamptz default null)
returns text language sql as $$
  select public.editorial_publish(pg_temp.id(p_number), pg_temp.revision(p_number), p_action, p_at) ->> 'outcome';
$$;

insert into public.contributors (id, slug, name, role, bio)
values ('c6000000-0000-4000-8000-000000000001', 'daterad-skribent', 'Daterad Skribent', 'Testare', 'Text');

-- 1 and 2 are published, 3 is a draft and 4 is scheduled.
select pg_temp.become('bertil');
select pg_temp.save(n) from generate_series(1, 4) as n;
select results_eq(
  $$ select pg_temp.publish(1), pg_temp.publish(2), pg_temp.publish(4, 'schedule', now() + interval '1 day') $$,
  $$ values ('done', 'done', 'done') $$,
  'two articles are published and one is scheduled'
);
-- 1 and 2 were published ten days ago.
reset role;
update public.articles set published_at = now() - interval '10 days' where id in (pg_temp.id(1), pg_temp.id(2));
update editorial.articles set first_published_at = now() - interval '10 days'
where id in (pg_temp.id(1), pg_temp.id(2));
update editorial.article_events set at = now() - interval '10 days'
where article_id in (pg_temp.id(1), pg_temp.id(2));

-- What is no update (FR1.4, FR1.5) ------------------------------------------------------------------

select pg_temp.become('visitor');
select results_eq(
  $$ select * from public.article_dates(pg_temp.id(1)) $$,
  $$ values (null::timestamptz, null::timestamptz) $$,
  'FR1.4: an article that has not changed has neither time'
);

select pg_temp.become('bertil');
select results_eq(
  $$ select public.editorial_publish_correction(pg_temp.id(1), 'Årtalet är 1994.', 'Fel i källan', null) ->> 'outcome',
       pg_temp.save(1, 'Ny text.'),
       public.editorial_set_translation(pg_temp.id(2), pg_temp.id(1), 'reviewed') ->> 'outcome' $$,
  $$ values ('done', 'saved', 'done') $$,
  'FR1.5: a correction is published, a change is saved and a translation is linked'
);
reset role;
-- A technical change, which moves updated_at.
update public.articles set topic = 'Tekniskt' where id = pg_temp.id(1);
select pg_temp.become('visitor');
select results_eq(
  $$ select d.*, a.updated_at from public.article_dates(pg_temp.id(1)) as d, public.articles a where a.id = pg_temp.id(1) $$,
  $$ values (null::timestamptz, null::timestamptz, now()) $$,
  'FR1.5: none of that is an update, nor is a technical change of the row'
);

-- Updates (FR1.1 to FR1.3, FR2.3, FR4.1) ----------------------------------------------------------------

select pg_temp.become('bertil');
select is(pg_temp.publish(1, 'update'), 'done', 'FR1.1: the changes are published');
reset role;
update editorial.article_events set at = now() - interval '5 days'
where article_id = pg_temp.id(1) and action = 'changes_published';
select pg_temp.become('visitor');
select results_eq(
  $$ select d.*, a.published_at from public.article_dates(pg_temp.id(1)) as d, public.articles a where a.id = pg_temp.id(1) $$,
  $$ values (null::timestamptz, now() - interval '5 days', now() - interval '10 days') $$,
  'FR1.1, FR1.3, FR2.3: readers get the time of an earlier update, and the date of publication is not changed'
);
select results_eq(
  $$ select * from public.article_dates(pg_temp.id(2)) $$,
  $$ values (null::timestamptz, null::timestamptz) $$,
  'FR4.1: the other language version is not updated'
);

select pg_temp.become('bertil');
select pg_temp.publish(1, 'update');
select pg_temp.become('visitor');
select results_eq(
  $$ select * from public.article_dates(pg_temp.id(1)) $$,
  $$ values (null::timestamptz, now()) $$,
  'FR1.1, FR1.2: the latest update counts, whatever was changed in it'
);

-- Published again (FR1.4, FR2.1) ---------------------------------------------------------------------------

select pg_temp.become('bertil');
select public.editorial_unpublish(pg_temp.id(1), pg_temp.revision(1));
select pg_temp.become('visitor');
select is_empty($$ select * from public.article_dates(pg_temp.id(1)) $$, 'NFR1: an unpublished article gives nothing');
select pg_temp.become('bertil');
select pg_temp.publish(1);
select pg_temp.become('visitor');
select results_eq(
  $$ select * from public.article_dates(pg_temp.id(1)) $$,
  $$ values (now() - interval '10 days', null::timestamptz) $$,
  'FR1.4, FR2.1: published again it has its first date, and earlier updates no longer count'
);

-- Scheduled (FR1.5, NFR1) --------------------------------------------------------------------------------------

select pg_temp.become('bertil');
-- Two statements: within one, the second call would still see the old revision.
select is(pg_temp.publish(4, 'reschedule', now() + interval '2 days'), 'done', 'FR1.5: a scheduled article gets a new time');
select is(pg_temp.publish(4, 'update'), 'done', 'FR1.5: and a new text');
select pg_temp.become('visitor');
select is_empty(
  $$ select d.* from unnest(array[3, 4, 99]) as n, public.article_dates(pg_temp.id(n)) as d $$,
  'NFR1: a draft, a scheduled article and an unknown one give nothing'
);
reset role;
update public.articles set published_at = now() - interval '1 hour' where id = pg_temp.id(4);
select pg_temp.become('visitor');
select results_eq(
  $$ select * from public.article_dates(pg_temp.id(4)) $$,
  $$ values (null::timestamptz, null::timestamptz) $$,
  'FR1.5: what was changed before its time came is no update'
);

-- Only the times (NFR1) ---------------------------------------------------------------------------------------------

select throws_ok(
  'select * from editorial.article_events', '42501', null, 'NFR1: a visitor cannot read who changed what'
);
reset role;
select is(
  pg_get_function_result('public.article_dates(uuid)'::regprocedure),
  'TABLE(first_published_at timestamp with time zone, changed_at timestamp with time zone)',
  'NFR1: readers get two times and nothing else'
);

select * from finish();
rollback;
