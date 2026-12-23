-- pgTAP tests for corrections and complaints (US-0607). Ids such as FR2.1 are those of that work's
-- requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/article_corrections.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still.
--
-- editor_tool.test.sql tries every editorial_* function, also the new ones, with nulls as a visitor, a
-- signed-in person who is not an editor, and a removed, deleted or blocked one (NFR2).

begin;

create extension if not exists pgtap with schema extensions;

select plan(34);

-- People, articles and helpers -----------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f5000000-0000-4000-8000-000000000001', 'correct-anna@example.org', now(), now()),
  ('f5000000-0000-4000-8000-000000000002', 'correct-bertil@example.org', now(), now());
select editorial.add_editor('correct-anna@example.org', 'Anna Administratör');
select editorial.add_editor('correct-bertil@example.org', 'Bertil Redaktör');
select editorial.allow_admin('correct-anna@example.org', true);

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      else json_build_object('role', 'authenticated', 'sub', 'f5000000-0000-4000-8000-00000000000' || case p_who
        when 'anna' then '1' when 'bertil' then '2' end)::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' else 'authenticated' end, true);
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b5000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.today() returns date language sql as $$
  select (now() at time zone 'Europe/Stockholm')::date;
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select (public.editorial_get(pg_temp.id(p_number)) ->> 'revision')::integer;
$$;
-- Each of these gives the outcome. 2 is English and the others Swedish.
create function pg_temp.save(p_number integer) returns text language sql as $$
  select public.editorial_save(pg_temp.id(p_number), pg_temp.revision(p_number), jsonb_build_object(
    'headline', 'Felaktig ' || p_number, 'slug', 'felaktig-' || p_number, 'body', 'Text.',
    'language', case p_number when 2 then 'en' else 'sv' end,
    'contributor_id', 'c5000000-0000-4000-8000-000000000001',
    'sections', jsonb_build_array('politik'))) ->> 'outcome';
$$;
create function pg_temp.publish(p_number integer, p_action text default 'publish', p_at timestamptz default null)
returns text language sql as $$
  select public.editorial_publish(pg_temp.id(p_number), pg_temp.revision(p_number), p_action, p_at) ->> 'outcome';
$$;
create function pg_temp.unpublish(p_number integer) returns text language sql as $$
  select public.editorial_unpublish(pg_temp.id(p_number), pg_temp.revision(p_number)) ->> 'outcome';
$$;
create function pg_temp.report(p_number integer, p_summary text, p_day date default pg_temp.today())
returns text language sql as $$
  select public.editorial_add_report(pg_temp.id(p_number), p_summary, p_day) ->> 'outcome';
$$;
create function pg_temp.correct(p_number integer, p_what text, p_why text default 'Fel i källan', p_report uuid default null)
returns text language sql as $$
  select public.editorial_publish_correction(pg_temp.id(p_number), p_what, p_why, p_report) ->> 'outcome';
$$;
-- A report by its summary, and a correction by what was changed, as the list of all articles gives them.
create function pg_temp.the_report(p_summary text) returns jsonb language sql as $$
  select item from jsonb_array_elements(public.editorial_corrections() -> 'reports') as item
  where item ->> 'summary' = p_summary;
$$;
create function pg_temp.the_correction(p_what text) returns jsonb language sql as $$
  select item from jsonb_array_elements(public.editorial_corrections() -> 'corrections') as item
  where item ->> 'what_changed' = p_what;
$$;
create function pg_temp.decide(p_summary text, p_outcome text, p_note text default null) returns text language sql as $$
  select public.editorial_decide_report((pg_temp.the_report(p_summary) ->> 'id')::uuid, p_outcome, p_note) ->> 'outcome';
$$;
create function pg_temp.withdraw(p_what text, p_note text) returns text language sql as $$
  select public.editorial_withdraw_correction((pg_temp.the_correction(p_what) ->> 'id')::uuid, p_note) ->> 'outcome';
$$;

insert into public.contributors (id, slug, name, role, bio)
values ('c5000000-0000-4000-8000-000000000001', 'rattad-skribent', 'Rättad Skribent', 'Testare', 'Text');

-- 1 and 2 are published language versions of each other, 3 is a draft, and 4 is published.
select pg_temp.become('bertil');
select pg_temp.save(n) from generate_series(1, 4) as n;
select pg_temp.publish(n) from unnest(array[1, 2, 4]) as n;
select public.editorial_set_translation(pg_temp.id(2), pg_temp.id(1), 'reviewed');

-- Entering a report (FR2.1, FR2.3) --------------------------------------------------------------------

select results_eq(
  $$ select pg_temp.report(1, E' Fel årtal.\r\nOch fel namn. ', pg_temp.today() - 2), pg_temp.report(3, 'Om utkastet'),
       pg_temp.report(99, 'Ingen artikel') $$,
  $$ values ('done', 'done', 'not_found') $$,
  'FR2.1: an editor enters a report on any saved article, and only on one that exists'
);
select results_eq(
  $$ select item ->> 'received_on', item ->> 'created_by', (item ->> 'created_at')::timestamptz, item ->> 'open',
       item -> 'decisions', item #>> '{article,headline}', item #>> '{article,slug}', item #>> '{article,deleted}'
     from pg_temp.the_report(E'Fel årtal.\nOch fel namn.') as item $$,
  $$ values ((pg_temp.today() - 2)::text, 'Bertil Redaktör', now(), 'true', '[]'::jsonb, 'Felaktig 1', 'felaktig-1', 'false') $$,
  'FR2.1 to FR2.3: it is open, with its line break, its day, who entered it and when'
);
select throws_ok(
  $$ select pg_temp.report(1, E' \n ') $$, '22023', 'The text is missing.', 'FR2.1: a report without a text is refused'
);
select throws_ok(
  $$ select pg_temp.report(1, repeat('a', 2001)) $$, '22023', 'The text is too long.', 'FR2.1: and one with a text that is too long'
);
select throws_ok(
  $$ select pg_temp.report(1, 'Imorgon', pg_temp.today() + 1) $$, '22023',
  'Say which day the report came in, at the latest today.', 'FR2.1: and one from a day that has not come'
);
select throws_ok(
  $$ select pg_temp.report(1, 'Ingen dag', null) $$, '22023', null, 'FR2.1: and one without a day'
);

-- Closing it and opening it again (FR2.2 to FR2.4) -------------------------------------------------------

select throws_ok(
  $$ select pg_temp.decide('Om utkastet', 'no_error', ' ') $$, '22023', 'The text is missing.',
  'FR2.2: a report cannot be closed without saying why'
);
select throws_ok(
  $$ select pg_temp.decide('Om utkastet', 'ignored', 'Nej') $$, '22023', 'Say what came of the report.',
  'FR2.2: nor with another outcome than the three'
);
select results_eq(
  $$ select pg_temp.decide('Om utkastet', 'reopened'), pg_temp.decide('Om utkastet', 'no_error', 'Uppgiften stämmer.'),
       pg_temp.decide('Om utkastet', 'other', 'En gång till') $$,
  $$ values ('already_open', 'done', 'already_closed') $$,
  'FR2.2, FR2.4: an open report is closed once'
);
select is(pg_temp.the_report('Om utkastet') ->> 'open', 'false', 'FR2.2: and is then not open');
select pg_temp.become('anna');
select is(pg_temp.decide('Om utkastet', 'reopened'), 'done', 'FR2.4: another editor opens it again, without having to say why');
select results_eq(
  $$ select report ->> 'open', decision ->> 'outcome', decision ->> 'note', decision ->> 'actor', (decision ->> 'at')::timestamptz
     from pg_temp.the_report('Om utkastet') as report
     cross join lateral jsonb_array_elements(report -> 'decisions') as decision $$,
  $$ values
       ('true', 'reopened', null, 'Anna Administratör', now()),
       ('true', 'no_error', 'Uppgiften stämmer.', 'Bertil Redaktör', now()) $$,
  'FR2.3, FR2.4: the earlier outcome is still there, with who, when and why'
);
select is(
  public.editorial_decide_report(pg_temp.id(99), 'other', 'Finns inte') ->> 'outcome', 'not_found',
  'FR2.2: a report that does not exist cannot be closed'
);

-- Publishing a correction (FR3.1, FR3.3, FR3.6) -------------------------------------------------------------

select pg_temp.become('bertil');
select throws_ok($$ select pg_temp.correct(1, ' ', 'Därför') $$, '22023', 'The text is missing.', 'FR3.1: a correction says what was changed');
select throws_ok($$ select pg_temp.correct(1, 'Årtalet', null) $$, '22023', 'The text is missing.', 'FR3.1: and why');
select throws_ok(
  $$ select pg_temp.correct(1, 'Årtalet', 'Därför', (pg_temp.the_report('Om utkastet') ->> 'id')::uuid) $$, '22023',
  'That report belongs to another article.', 'FR3.6: it cannot point to a report about another article'
);
select results_eq(
  $$ select pg_temp.correct(3, 'Utkast'), pg_temp.correct(99, 'Finns inte') $$,
  $$ values ('not_published', 'not_found') $$,
  'FR3.1: nor be published on a draft or an article that does not exist'
);
reset role;
create temporary table before_correction as select to_jsonb(a) as article from public.articles a where id = pg_temp.id(1);
select pg_temp.become('bertil');
select results_eq(
  $$ select pg_temp.correct(1, 'Årtalet är 1994.', 'Fel i källan', (pg_temp.the_report(E'Fel årtal.\nOch fel namn.') ->> 'id')::uuid),
       pg_temp.correct(1, 'Namnet är Ek.') $$,
  $$ values ('done', 'done') $$,
  'FR3.1, FR3.6: an editor publishes one correction from a report, and one without'
);
-- now() stands still here, so the first one is made older.
reset role;
update editorial.article_corrections set published_at = now() - interval '1 hour' where what_changed = 'Årtalet är 1994.';
select results_eq(
  $$ select to_jsonb(a) from public.articles a where id = pg_temp.id(1) $$,
  $$ select article from before_correction $$,
  'FR4.3: the article, with its date of publication, is not changed'
);

-- What readers get (FR2.6, FR4.2, FR4.4, FR4.5, NFR2) ----------------------------------------------------------

select pg_temp.become('visitor');
select results_eq(
  $$ select * from public.article_corrections(pg_temp.id(1)) $$,
  $$ values ('Namnet är Ek.', 'Fel i källan', now()), ('Årtalet är 1994.', 'Fel i källan', now() - interval '1 hour') $$,
  'FR3.3, FR4.2: readers get the corrections at once, the newest first'
);
select is_empty(
  $$ select * from public.article_corrections(pg_temp.id(2)) $$, 'FR4.4: the other language version has none of them'
);
select throws_ok('select public.editorial_corrections()', '42501', null, 'FR2.6, NFR2: a visitor cannot read the reports');
select throws_ok('select * from editorial.article_reports', '42501', null, 'FR2.6, NFR2: nor their table');
select pg_temp.become('bertil');
select throws_ok(
  'select * from editorial.article_corrections', '42501', null, 'NFR2: an editor cannot read the tables past the functions'
);

select pg_temp.unpublish(1);
select pg_temp.become('visitor');
select is_empty($$ select * from public.article_corrections(pg_temp.id(1)) $$, 'FR4.5: an unpublished article shows no corrections');
select pg_temp.become('bertil');
select pg_temp.publish(1, 'schedule', now() + interval '1 day');
select is(pg_temp.correct(1, 'Schemalagd'), 'not_published', 'FR3.1: a scheduled article cannot get one');
select pg_temp.become('visitor');
select is_empty($$ select * from public.article_corrections(pg_temp.id(1)) $$, 'FR4.5: and shows none');
select pg_temp.become('bertil');
select pg_temp.publish(1);
select pg_temp.become('visitor');
select is(
  (select count(*) from public.article_corrections(pg_temp.id(1))), 2::bigint, 'FR4.5: they are back when it is published again'
);

-- Withdrawing (FR3.5) ----------------------------------------------------------------------------------------------

select pg_temp.become('anna');
select throws_ok(
  $$ select pg_temp.withdraw('Namnet är Ek.', '') $$, '22023', 'The text is missing.', 'FR3.5: withdrawing needs a reason'
);
select results_eq(
  $$ select pg_temp.withdraw('Namnet är Ek.', 'Det var rätt från början.'), pg_temp.withdraw('Namnet är Ek.', 'Igen'),
       public.editorial_withdraw_correction(pg_temp.id(99), 'Finns inte') ->> 'outcome' $$,
  $$ values ('done', 'already_withdrawn', 'not_found') $$,
  'FR3.5: a correction is withdrawn once'
);
select results_eq(
  $$ select item ->> 'published_by', item ->> 'withdrawn_by', (item ->> 'withdrawn_at')::timestamptz, item ->> 'withdrawal_note',
       (select string_agg(what_changed, ', ') from public.article_corrections(pg_temp.id(1)))
     from pg_temp.the_correction('Namnet är Ek.') as item $$,
  $$ values ('Bertil Redaktör', 'Anna Administratör', now(), 'Det var rätt från början.', 'Årtalet är 1994.') $$,
  'FR3.5, FR5.1: it is gone for readers and kept in the tool, with who, when and why'
);

-- Archived and deleted articles (FR5.3, FR5.4) ------------------------------------------------------------------------

select pg_temp.report(4, 'Om den arkiverade');
select pg_temp.correct(4, 'Före arkiveringen');
select public.editorial_archive(pg_temp.id(4), pg_temp.revision(4), null);
select results_eq(
  $$ select pg_temp.decide('Om den arkiverade', 'corrected', 'Åtgärdat'), pg_temp.correct(4, 'För sent') $$,
  $$ values ('done', 'not_published') $$,
  'FR5.4: a report on an archived article can be closed, but it gets no new correction'
);
select is(
  public.editorial_delete(pg_temp.id(4), pg_temp.revision(4), null) ->> 'outcome', 'done',
  'FR5.3: an article with reports and corrections can be deleted permanently'
);
select results_eq(
  $$ select report -> 'article', report #>> '{decisions,0,note}', correction -> 'article'
     from pg_temp.the_report('Om den arkiverade') as report, pg_temp.the_correction('Före arkiveringen') as correction $$,
  $$ select article, 'Åtgärdat', article
     from jsonb_build_object('id', pg_temp.id(4), 'headline', 'Felaktig 4', 'slug', 'felaktig-4', 'deleted', true) as article $$,
  'FR5.3: they are still in the tool, with the headline and address of the article'
);

select * from finish();
rollback;
