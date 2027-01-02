-- pgTAP tests for claps (US-0311). Ids such as FR3.2 are those of that work's requirements. The people are
-- invented, and no address is used: a hash is 64 characters, whatever it was made from.
-- Run in CI on a pull request (supabase test db): there is no Docker on the developer's machine.
-- Everything runs in one transaction that is rolled back, where now() stands still.
--
-- editor_tool.test.sql also tries the two editorial_* functions with nulls as everybody who may not use them, and
-- contributor_writing.test.sql with a text that its contributor holds.

begin;

create extension if not exists pgtap with schema extensions;

select plan(42);

-- People, articles and helpers -------------------------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f7000000-0000-4000-8000-000000000001', 'claps-anna@example.org', now(), now()),
  ('f7000000-0000-4000-8000-000000000002', 'claps-bertil@example.org', now(), now()),
  ('f7000000-0000-4000-8000-000000000003', 'claps-nobody@example.org', now(), now()),
  ('f7000000-0000-4000-8000-000000000004', 'claps-removed@example.org', now(), now());
select editorial.add_editor('claps-anna@example.org', 'Anna Administratör');
select editorial.add_editor('claps-bertil@example.org', 'Bertil Redaktör');
select editorial.add_editor('claps-removed@example.org', 'Rut Borttagen');
select editorial.remove_editor('claps-removed@example.org');
select editorial.allow_admin('claps-anna@example.org', true);

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      when 'server' then '{"role":"service_role"}'
      else json_build_object('role', 'authenticated', 'sub', 'f7000000-0000-4000-8000-00000000000' || case p_who
        when 'anna' then '1' when 'bertil' then '2' when 'nobody' then '3' when 'removed' then '4' end)::text
    end, true),
    set_config('role', case p_who
      when 'visitor' then 'anon' when 'server' then 'service_role' else 'authenticated' end, true);
$$;
create function pg_temp.id(p_number integer) returns uuid language sql immutable as $$
  select ('b7000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
-- A reader's code, and the hash of an address.
create function pg_temp.code(p_reader integer) returns uuid language sql immutable as $$
  select ('d7000000-0000-4000-8000-' || lpad(p_reader::text, 12, '0'))::uuid;
$$;
create function pg_temp.address(p_letter text) returns text language sql immutable as $$ select repeat(p_letter, 64); $$;
create function pg_temp.clap(p_article integer, p_reader integer, p_claps integer, p_address text default 'a')
returns jsonb language sql as $$
  select public.claps_save(pg_temp.id(p_article), pg_temp.code(p_reader), p_claps, pg_temp.address(p_address));
$$;
-- The total, or the outcome when readers cannot clap.
create function pg_temp.total(p_article integer) returns text language sql as $$
  select coalesce(answer ->> 'total', answer ->> 'outcome') from public.claps_get(pg_temp.id(p_article)) as answer;
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select (public.editorial_get(pg_temp.id(p_number)) ->> 'revision')::integer;
$$;
create function pg_temp.save(p_number integer) returns text language sql as $$
  select public.editorial_save(pg_temp.id(p_number), pg_temp.revision(p_number), jsonb_build_object(
    'headline', 'Applåderad ' || p_number, 'slug', 'appladerad-' || p_number, 'body', 'Text.',
    'language', case p_number when 2 then 'en' else 'sv' end,
    'contributor_id', 'c7000000-0000-4000-8000-000000000001',
    'sections', jsonb_build_array('politik'))) ->> 'outcome';
$$;
create function pg_temp.publish(p_number integer, p_action text default 'publish', p_at timestamptz default null)
returns text language sql as $$
  select public.editorial_publish(pg_temp.id(p_number), pg_temp.revision(p_number), p_action, p_at) ->> 'outcome';
$$;
create function pg_temp.set_claps(p_number integer, p_on boolean) returns jsonb language sql as $$
  select public.editorial_set_claps(pg_temp.id(p_number), p_on);
$$;

insert into public.contributors (id, slug, name, role, bio)
values ('c7000000-0000-4000-8000-000000000001', 'applad-skribent', 'Applåd Skribent', 'Testare', 'Text');

-- 1 and its translation 2, and 3, are public. 4 is a draft and 5 is scheduled.
select pg_temp.become('bertil');
select pg_temp.save(n) from generate_series(1, 5) as n;
select results_eq(
  $$ select pg_temp.publish(1), pg_temp.publish(2), pg_temp.publish(3), pg_temp.publish(5, 'schedule', now() + interval '1 day'),
       public.editorial_set_translation(pg_temp.id(2), pg_temp.id(1), 'reviewed') ->> 'outcome' $$,
  $$ values ('done', 'done', 'done', 'done', 'done') $$,
  'three articles are published, two of them linked, and one is scheduled'
);

-- 8 and 9 are one external analysis. The English one is not public until tomorrow.
reset role;
insert into editorial.sources (id, name, feed_url) values ('claps-source', 'Applådkällan', 'https://example.org/feed');
insert into editorial.analyses (id, source_id, external_id, published_on, current_version, text_version)
values (pg_temp.id(80), 'claps-source', 'claps-a', '2026-12-01', repeat('a', 16), repeat('a', 16));
insert into editorial.analysis_versions (analysis_id, version, status, content)
values (pg_temp.id(80), repeat('a', 16), 'published', '{}');
insert into editorial.articles (id, slug, language, headline, body, origin, analysis_id, analysis_version)
select pg_temp.id(n), 'appladerad-' || n, language, 'Applåderad ' || n, 'Text.', 'external_analysis', pg_temp.id(80), repeat('a', 16)
from (values (8, 'sv'), (9, 'en')) as sample (n, language);
insert into public.articles (id, slug, language, origin, status, format, sections, headline, body, provenance, published_at)
select w.id, w.slug, w.language, w.origin, 'published', 'analysis', array['politik'], w.headline, w.body,
  jsonb_build_object('analysis', jsonb_build_object('id', w.analysis_id, 'source', 'Applådkällan')),
  now() + case w.language when 'en' then interval '1 day' else interval '-1 day' end
from editorial.articles w where w.analysis_id = pg_temp.id(80);

-- Who may do what (NFR1) ------------------------------------------------------------------------------------

select is_empty(
  $$ select r.name, t.name
     from unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     cross join unnest(array['article_claps', 'clap_addresses', 'claps_off']) as t (name)
     where has_table_privilege(r.name, 'editorial.' || t.name, 'select, insert, update, delete') $$,
  'NFR1: no role can reach the tables'
);
select is(
  (select count(*)::integer from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and p.proname in ('claps_get', 'claps_save', 'claps_take_back')
     and p.prosecdef and p.proconfig @> array['search_path=""']
     and has_function_privilege('service_role', p.oid, 'execute')
     and not has_function_privilege('anon', p.oid, 'execute')
     and not has_function_privilege('authenticated', p.oid, 'execute')),
  3,
  'NFR1: only the server may run the three functions for readers, which have a fixed search path'
);
select is_empty(
  $$ select p.proname from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where p.pronamespace = 'editorial'::regnamespace
       and p.proname in ('linked_versions', 'claps_are_open', 'claps_total', 'claps_json')
       and has_function_privilege(r.name, p.oid, 'execute') $$,
  'NFR1: and nobody the helpers'
);
-- Each function with values that work, as somebody. Gives the name of each that answers.
create function pg_temp.answering(p_who text) returns text[] language plpgsql as $$
declare
  f record;
  v_answering text[] := '{}';
begin
  perform pg_temp.become(p_who);
  for f in select * from (values
    ('claps_get', 'claps_get(pg_temp.id(3))'),
    ('claps_save', 'claps_save(pg_temp.id(3), pg_temp.code(9), 1, pg_temp.address(''f''))'),
    ('claps_take_back', 'claps_take_back(pg_temp.id(3), pg_temp.code(9))'),
    ('editorial_claps', 'editorial_claps(pg_temp.id(3))'),
    ('editorial_set_claps', 'editorial_set_claps(pg_temp.id(3), true)')
  ) as calls (name, call) loop
    begin
      execute 'select public.' || f.call;
      v_answering := v_answering || f.name;
    exception when insufficient_privilege then
      null;
    end;
  end loop;
  return v_answering;
end;
$$;
select is(pg_temp.answering('visitor'), '{}', 'NFR1: the site''s public key cannot get past the function "claps" and its limits');
select is(pg_temp.answering('nobody'), '{}', 'NFR1: nor can a signed-in person without the right');
select is(pg_temp.answering('removed'), '{}', 'NFR1: nor an editor whose right has been removed');
select is(
  pg_temp.answering('bertil'), array['editorial_claps', 'editorial_set_claps'],
  'NFR1, FR4.2: an editor can read and change the setting, and not clap past the limits'
);
select is(
  pg_temp.answering('server'), array['claps_get', 'claps_save', 'claps_take_back'],
  'NFR1: the server can do the rest'
);

-- Clapping (FR1.1, FR1.2, FR3.2) ------------------------------------------------------------------------------

reset role;
delete from editorial.clap_addresses;
select pg_temp.become('server');
select is(pg_temp.total(1), '0', 'FR2.2: an article that nobody has clapped for has none');
select is(
  pg_temp.clap(1, 1, 3), '{"outcome": "saved", "claps": 3, "total": 3}'::jsonb,
  'FR1.1: a reader claps three times'
);
select is(
  pg_temp.clap(1, 1, 3), '{"outcome": "saved", "claps": 3, "total": 3}'::jsonb,
  'FR3.2: the same call again changes nothing'
);
select is(
  pg_temp.clap(1, 1, 5), '{"outcome": "saved", "claps": 5, "total": 5}'::jsonb,
  'FR1.1: two more claps are added to the first'
);
select is(
  pg_temp.clap(1, 1, 4) -> 'claps', '5'::jsonb,
  'FR3.2: a call that comes late never lowers the number'
);
select is(
  pg_temp.clap(1, 2, 50, 'b'), '{"outcome": "saved", "claps": 50, "total": 55}'::jsonb,
  'FR1.2, NFR6: another reader gives the most that is allowed, and both are counted'
);
select throws_ok(
  $$ select pg_temp.clap(1, 2, 51, 'b') $$, '22023', 'A field has a value that is not allowed.',
  'FR1.2: 51 is refused, without a word about the reader'
);
create function pg_temp.is_refused(p_reader integer, p_claps integer, p_address text) returns boolean language plpgsql as $$
begin
  perform pg_temp.clap(1, p_reader, p_claps, p_address);
  return false;
exception when invalid_parameter_value then
  return true;
end;
$$;
select results_eq(
  $$ select pg_temp.is_refused(1, 0, 'a'), pg_temp.is_refused(1, null, 'a'), pg_temp.is_refused(null, 1, 'a'),
       pg_temp.is_refused(1, 1, 'x'), pg_temp.is_refused(1, 1, null) $$,
  $$ values (true, true, true, true, true) $$,
  'FR1.2, FR5.3: so are none, no number, no code, and what is not a hash'
);
reset role;
select results_eq(
  $$ select reader_code, claps::integer from editorial.article_claps where article_id = pg_temp.id(1) order by 1 $$,
  $$ values (pg_temp.code(1), 5), (pg_temp.code(2), 50) $$,
  'NFR6: there is one row for each reader'
);
select results_eq(
  $$ select address_hash, claps from editorial.clap_addresses order by 1 $$,
  $$ values (pg_temp.address('a'), 5), (pg_temp.address('b'), 50) $$,
  'FR5.5: only claps that were new are counted for the address'
);
select results_eq(
  $$ select table_name::text collate "default", string_agg(column_name::text collate "default", ', ' order by ordinal_position)
     from information_schema.columns
     where table_schema = 'editorial' and table_name in ('article_claps', 'clap_addresses')
     group by 1 order by 1 $$,
  $$ values ('article_claps', 'article_id, reader_code, claps, updated_at'), ('clap_addresses', 'address_hash, hour, claps') $$,
  'FR5.2, FR5.4: nothing else is saved, and the hashed address is apart from the article and the code'
);

-- Taking back (FR1.4, FR5.6) -----------------------------------------------------------------------------------

select pg_temp.become('server');
select is(
  public.claps_take_back(pg_temp.id(1), pg_temp.code(1)), '{"outcome": "taken_back", "total": 50}'::jsonb,
  'FR1.4: a reader takes back their own claps, and only those'
);
select is(
  public.claps_take_back(pg_temp.id(1), pg_temp.code(1)) -> 'total', '50'::jsonb,
  'FR3.2: twice is the same as once'
);
reset role;
select results_eq(
  $$ select (select count(*)::integer from editorial.article_claps where reader_code = pg_temp.code(1)),
       (select claps from editorial.clap_addresses where address_hash = pg_temp.address('a')) $$,
  $$ values (0, 5) $$,
  'FR5.6, FR5.5: the row is gone, and the address still counts'
);

-- Two language versions (FR2.3, FR2.4) ----------------------------------------------------------------------------

select pg_temp.become('server');
select is(
  pg_temp.clap(2, 3, 7), '{"outcome": "saved", "claps": 7, "total": 57}'::jsonb,
  'FR2.3, FR2.4: the translation shares the total, and the reader''s number is for the version'
);
select is(pg_temp.total(1), '57', 'FR2.3: and the original shows the same');
select pg_temp.clap(8, 1, 2);
reset role;
insert into editorial.article_claps (article_id, reader_code, claps) values (pg_temp.id(9), pg_temp.code(1), 40);
select pg_temp.become('server');
select is(pg_temp.total(8), '2', 'FR2.3: a version that is not public until tomorrow is not counted');
reset role;
update public.articles set published_at = now() - interval '1 hour' where id = pg_temp.id(9);
select pg_temp.become('server');
select results_eq(
  $$ select pg_temp.total(8), pg_temp.total(9) $$, $$ values ('42', '42') $$,
  'FR2.3: when it is, the two languages of an external analysis share the total'
);

-- Turned off (FR4.2, FR4.3) -----------------------------------------------------------------------------------------

select pg_temp.become('bertil');
select is(
  public.editorial_claps(pg_temp.id(1)),
  '{"outcome": "done", "on": true, "turned_off_by": null, "turned_off_at": null, "other_version": true}'::jsonb,
  'FR4.2: claps are on from the start'
);
select results_eq(
  $$ select answer -> 'on', answer ->> 'turned_off_by', (answer ->> 'turned_off_at')::timestamptz from pg_temp.set_claps(1, false) as answer $$,
  $$ values ('false'::jsonb, 'Bertil Redaktör', now()) $$,
  'FR4.2: an editor turns them off, and the tool says who and when'
);
select pg_temp.set_claps(8, false);
select pg_temp.become('anna');
select is(
  pg_temp.set_claps(1, false) ->> 'turned_off_by', 'Bertil Redaktör',
  'FR4.2: who turned them off stays when somebody does it again'
);
select pg_temp.become('server');
select results_eq(
  $$ select pg_temp.total(1), pg_temp.total(2), pg_temp.total(9), pg_temp.total(3),
       pg_temp.clap(1, 2, 50) ->> 'outcome', pg_temp.clap(2, 3, 8) ->> 'outcome' $$,
  $$ values ('closed', 'closed', 'closed', '0', 'closed', 'closed') $$,
  'FR4.2, FR4.3: readers get no total and cannot clap, for the other language version either'
);
select is(
  public.claps_take_back(pg_temp.id(2), pg_temp.code(3)), '{"outcome": "taken_back", "total": null}'::jsonb,
  'FR1.4: a reader can still take back their claps'
);
-- The one that is off is taken down, and the translation stays.
select pg_temp.become('bertil');
select public.editorial_unpublish(pg_temp.id(1), pg_temp.revision(1));
select pg_temp.become('server');
select is(pg_temp.total(2), 'closed', 'FR4.2: it still applies when the article that it was set for is taken down');
select pg_temp.become('bertil');
select is(pg_temp.publish(1), 'done', 'it is published again');
select is(pg_temp.set_claps(2, true) -> 'on', 'true'::jsonb, 'FR4.2: claps are turned on from the other language version');
select pg_temp.become('server');
select results_eq(
  $$ select pg_temp.total(1), pg_temp.total(2) $$, $$ values ('50', '50') $$,
  'FR4.3, FR4.4: and the earlier claps are back, also after the article was taken down'
);
select pg_temp.become('bertil');
select public.editorial_remove_translation(pg_temp.id(1));
select pg_temp.become('server');
select pg_temp.clap(2, 3, 7);
select results_eq(
  $$ select pg_temp.total(1), pg_temp.total(2) $$, $$ values ('50', '7') $$,
  'FR2.3: without the link, each version has its own'
);

-- Not public (FR4.1) ---------------------------------------------------------------------------------------------------

select is_empty(
  $$ select n from unnest(array[4, 5, 99]) as n
     where pg_temp.total(n) <> 'closed' or pg_temp.clap(n, 5, 1) <> '{"outcome": "closed"}' $$,
  'FR4.1: a draft, a scheduled article and an unknown one get no claps'
);

-- The limit for an address (FR5.3 to FR5.5) --------------------------------------------------------------------------------

reset role;
delete from editorial.clap_addresses;
insert into editorial.clap_addresses (address_hash, hour, claps) values (pg_temp.address('c'), now() - interval '20 hours', 960);
select pg_temp.become('server');
create temporary table limited as
select 1 as place, pg_temp.clap(3, 6, 41, 'c') as answer, pg_temp.total(3) as total;
insert into limited values (2, pg_temp.clap(3, 6, 40, 'c'), null);
insert into limited values (3, pg_temp.clap(3, 6, 40, 'c'), null);
insert into limited values (4, pg_temp.clap(3, 6, 41, 'c'), null);
insert into limited values (5, pg_temp.clap(3, 7, 1, 'd'), null);
select results_eq(
  $$ select answer ->> 'outcome', answer -> 'total', total from limited order by place $$,
  $$ values ('limit', null, '0'), ('saved', '40'::jsonb, null), ('saved', '40', null), ('limit', null, null), ('saved', '41', null) $$,
  'FR5.5: the 1,001st clap within 24 hours saves nothing, what is saved can be confirmed, and another address is not stopped'
);

-- Deleted in time (FR5.4) ---------------------------------------------------------------------------------------------------

reset role;
delete from editorial.clap_addresses;
insert into editorial.clap_addresses (address_hash, hour, claps) values
  (pg_temp.address('a'), now() - interval '23 hours', 1),
  (pg_temp.address('b'), now() - interval '22 hours 59 minutes', 1);
do $$
begin
  execute (select command from cron.job where jobname = 'clap-addresses-delete');
end;
$$;
select results_eq(
  $$ select (select schedule from cron.job where jobname = 'clap-addresses-delete'), array_agg(address_hash) from editorial.clap_addresses $$,
  $$ values ('7 * * * *', array[pg_temp.address('b')]) $$,
  'FR5.4: every hour, what would be 24 hours old before the next time is deleted'
);

-- Archived and deleted for good (FR4.4) ----------------------------------------------------------------------------------------

select pg_temp.become('anna');
select pg_temp.set_claps(3, false);
create temporary table gone as
select public.editorial_archive(pg_temp.id(3), pg_temp.revision(3), null) ->> 'outcome' as archived;
grant select on gone to authenticated;
reset role;
create temporary table kept as select count(*)::integer as claps from editorial.article_claps where article_id = pg_temp.id(3);
grant select on kept to authenticated;
select pg_temp.become('anna');
select results_eq(
  $$ select gone.archived, kept.claps, pg_temp.set_claps(3, true) ->> 'outcome',
       public.editorial_delete(pg_temp.id(3), pg_temp.revision(3), null) ->> 'outcome'
     from gone, kept $$,
  $$ values ('done', 2, 'archived', 'done') $$,
  'FR4.4: an archived article keeps its claps, and they do not stop it from being deleted for good'
);
reset role;
select results_eq(
  $$ select (select count(*)::integer from editorial.article_claps where article_id = pg_temp.id(3)),
       (select count(*)::integer from editorial.claps_off where article_id = pg_temp.id(3)) $$,
  $$ values (0, 0) $$,
  'FR4.4: which takes the claps and the setting with it'
);

select * from finish();
rollback;
