-- pgTAP tests for leaving and personal data (US-0201, the sixth part): removing access and giving it back, what each night
-- deletes, accounts that are shared with Fulcrum, the guard, and deleting for good. Ids such as BR3.4 are those of that part's
-- rules.
-- Run with: npx supabase start && npx supabase test db supabase/tests/leaving.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to pass by moving rows back.
-- The procedures save along the way and cannot run here: contributorWriting.integration.test.ts runs them. Here the night is
-- played by pg_temp.night, which does the same things in the same order.

begin;

create extension if not exists pgtap with schema extensions;

select plan(72);

-- People and helpers -----------------------------------------------------------------------------------

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('a8000000-0000-4000-8000-' || lpad(array_position(
    array['anna', 'bo', 'left', 'nobody', 'karin', 'nils', 'gone', 'maja', 'olle', 'ny', 'ida', 'sven', 'back', 'spare'], p_who)::text, 12, '0'))::uuid;
$$;
create function pg_temp.writer(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'a8000000', 'a8100000')::uuid;
$$;
create function pg_temp.profile(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'a8000000', 'c8000000')::uuid;
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b8000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      when 'service' then '{"role":"service_role"}'
      else json_build_object('role', 'authenticated', 'sub', pg_temp.person(p_who))::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' when 'service' then 'service_role' else 'authenticated' end, true);
$$;
-- What a call answers for one person, or how it is refused. Whatever it did is taken back.
create function pg_temp.attempt(p_who text, p_call text) returns text language plpgsql as $$
declare
  v_answer text;
begin
  perform pg_temp.become(p_who);
  execute p_call into v_answer;
  raise exception using errcode = 'ZZ001', message = 'answered ' || coalesce(v_answer, 'nothing');
exception
  when sqlstate 'ZZ001' then return sqlerrm;
  when others then return sqlstate;
end;
$$;
create function pg_temp.outcome(p_who text, p_call text) returns text language plpgsql as $$
declare
  v_answer text := pg_temp.attempt(p_who, p_call);
begin
  if v_answer !~ '^answered [\[{]' then
    return v_answer;
  end if;
  return coalesce(substr(v_answer, 10)::jsonb ->> 'outcome', case when v_answer = 'answered []' then 'empty' else 'shown' end);
end;
$$;
-- The same, but what it did stays.
create function pg_temp.does(p_who text, p_call text) returns jsonb language plpgsql as $$
declare
  v_answer text;
begin
  perform pg_temp.become(p_who);
  execute p_call into v_answer;
  perform set_config('role', 'none', true);
  return nullif(v_answer, '')::jsonb;
end;
$$;
-- A direct write: whether it goes through. It is taken back.
create function pg_temp.write(p_statement text) returns text language plpgsql as $$
begin
  execute p_statement;
  raise exception using errcode = 'ZZ001', message = 'written';
exception
  when sqlstate 'ZZ001' then return 'written';
  when others then return case when sqlerrm like 'A contributor''s article cannot be changed like this%' then 'refused' else sqlstate end;
end;
$$;

insert into auth.users (id, email, email_confirmed_at, created_at, raw_app_meta_data)
select pg_temp.person(who), 'leave-' || who || '@example.org', now(), now(),
  case when who in ('karin', 'nils', 'gone', 'maja', 'olle', 'ida', 'sven', 'back') then jsonb_build_object('torgny_contributor', pg_temp.writer(who)) else '{}' end
from unnest(array['anna', 'bo', 'left', 'nobody', 'karin', 'nils', 'gone', 'maja', 'olle', 'ida', 'sven', 'back', 'spare']) as who;
select editorial.add_editor('leave-' || who || '@example.org', 'Redaktör ' || who) from unnest(array['anna', 'bo', 'left']) as who;
select editorial.remove_editor('leave-left@example.org');
select editorial.allow_admin('leave-anna@example.org', true);

insert into editorial.contributors (id, name, email, message_language, account_id, account_made_for_torgny, invited_by, invited_at, accepted_at)
select pg_temp.writer(who), 'Skribent ' || who, 'leave-' || who || '@example.org', 'sv', pg_temp.person(who), true, pg_temp.person('anna'),
  now() - interval '3 years', now() - interval '3 years'
from unnest(array['karin', 'nils', 'gone', 'maja', 'olle', 'ida', 'sven', 'back']) as who;
insert into editorial.terms_acceptances (contributor_id, version)
select id, (select max(version) from editorial.terms_versions) from editorial.contributors where email like 'leave-%';
-- Somebody who is invited, and has never been here.
insert into editorial.contributors (id, name, email, message_language, invited_by)
values (pg_temp.writer('ny'), 'Skribent ny', 'leave-ny@example.org', 'sv', pg_temp.person('anna'));
select pg_temp.does('anna', format('select public.editorial_save_profile(%L, %L, null, %L)', pg_temp.writer(who), pg_temp.profile(who),
  jsonb_build_object('name', 'Profil ' || who, 'slug', 'lamnar-' || who, 'role', 'Krönikör', 'language', 'sv', 'bio', 'En text.', 'topics', '[]'::jsonb)))
from unnest(array['karin', 'nils', 'gone', 'maja', 'olle', 'ny', 'ida', 'sven']) as who;

create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select revision from editorial.articles where id = pg_temp.id(p_number);
$$;
create function pg_temp.text_revision(p_number integer) returns integer language sql as $$
  select revision from editorial.contributor_texts where id = pg_temp.id(p_number);
$$;
create function pg_temp.held(p_number integer) returns text language sql as $$
  select editorial.held_state(w) from editorial.articles w where w.id = pg_temp.id(p_number);
$$;
-- The calls about one text, with its newest version.
create function pg_temp.call(p_action text, p_who text, p_number integer, p_value text default null) returns text language sql as $$
  select case p_action
    when 'save' then format('select public.contributor_save(%L, %L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number), coalesce((select to_jsonb(t) from editorial.contributor_texts t where t.id = pg_temp.id(p_number)),
        jsonb_build_object('language', 'sv', 'headline', 'By ' || p_number, 'standfirst', 'En ingress', 'body', 'Första stycket.',
          'suggested_section', 'politik')) || coalesce(p_value, '{}')::jsonb)
    when 'submit' then format('select public.contributor_submit(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), pg_temp.text_revision(p_number))
    when 'remove' then format('select public.contributor_delete(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), pg_temp.text_revision(p_number))
    when 'read' then format('select public.contributor_text(%L)', pg_temp.id(p_number))
    when 'edit' then format('select public.editorial_save(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      (select to_jsonb(w) || coalesce(p_value, '{"standfirst": "Redaktionens ingress"}')::jsonb from editorial.articles w where w.id = pg_temp.id(p_number)))
    when 'get' then format('select public.editorial_get(%L)', pg_temp.id(p_number))
    when 'records' then format('select public.editorial_records(%L)', pg_temp.id(p_number))
    when 'declined' then format('select public.editorial_declined_text(%L)', pg_temp.id(p_number))
    when 'return' then format('select public.editorial_return(%L, %L, ''Skäl'')', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'decline' then format('select public.editorial_decline(%L, %L, ''Skäl'')', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'unpublish' then format('select public.editorial_unpublish(%L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'archive' then format('select public.editorial_archive(%L, %L, null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'delete' then format('select public.editorial_delete(%L, %L, ''Begärt'', %L)', pg_temp.id(p_number), pg_temp.revision(p_number), pg_temp.held(p_number))
    when 'correction' then format('select public.editorial_publish_correction(%L, ''Ord'', ''Fel'', null)', pg_temp.id(p_number))
    -- publish, update and schedule
    else format('select public.editorial_publish(%L, %L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number), p_action, p_value)
  end;
$$;
create function pg_temp.act(p_who text, p_action text, p_number integer, p_value text default null) returns jsonb language sql as $$
  select pg_temp.does(p_who, pg_temp.call(p_action, p_who, p_number, p_value));
$$;
-- Makes a text and takes it through some steps, each by whoever may take it.
create function pg_temp.steps(p_who text, p_number integer, p_steps text[]) returns text language plpgsql as $$
declare
  v_step text;
  v_outcomes text[] := '{}';
begin
  foreach v_step in array p_steps loop
    v_outcomes := v_outcomes || (pg_temp.act(case when v_step in ('save', 'change', 'submit') then p_who else 'anna' end, replace(v_step, 'change', 'save'), p_number,
      case v_step when 'schedule' then (now() + interval '3 days')::text when 'change' then '{"headline": "Ändrad av skribenten"}' end) ->> 'outcome');
  end loop;
  return array_to_string(v_outcomes, ' ');
end;
$$;
create function pg_temp.about(p_who text, p_function text) returns text language sql as $$
  select format('select public.%I(%L)', p_function, pg_temp.writer(p_who));
$$;
create function pg_temp.kinds(p_number integer) returns text language sql as $$
  select string_agg(kind, ' ' order by id) from editorial.review_records where text_id = pg_temp.id(p_number);
$$;
create function pg_temp.preview(p_who text) returns jsonb language sql as $$
  select pg_temp.does('bo', pg_temp.about(p_who, 'editorial_removal_preview'));
$$;
create function pg_temp.removed(p_who text, p_ago interval) returns void language sql as $$
  update editorial.contributors set removed_at = now() - p_ago where id = pg_temp.writer(p_who);
$$;
-- What is on the list for a person's texts and the person, as a night would see it.
create function pg_temp.due(p_step text, p_at timestamptz default now()) returns text language sql as $$
  select string_agg(kind || ' ' || ltrim(right(id::text, 12), '0'), ', ' order by kind, id) from editorial.due(p_step, p_at);
$$;
-- A night without saving in between. What it deleted.
create function pg_temp.night(p_step text) returns text language sql as $$
  select string_agg(kind || ' ' || ltrim(right(id::text, 12), '0'), ', ' order by kind, id)
  from (select kind, id from editorial.due(p_step, now())) as due where editorial.clean_one(kind, id);
$$;
-- Everything readers can see of the articles in these tests, and of who wrote them.
create function pg_temp.public_rows() returns jsonb language sql as $$
  select jsonb_build_array(
    (select jsonb_agg(to_jsonb(p) order by p.id) from public.articles p where p.id::text like 'b8000000%'),
    (select jsonb_agg(to_jsonb(c) order by c.id) from public.contributors c where c.id::text like 'c8000000%' and c.visible_from <= now()));
$$;
-- The tables that hold a word anywhere.
create function pg_temp.holding(p_word text) returns text language plpgsql as $$
declare
  v_table regclass;
  v_found boolean;
  v_tables text[] := '{}';
begin
  for v_table in select oid from pg_class where relkind = 'r' and relnamespace in ('public'::regnamespace, 'editorial'::regnamespace) loop
    execute format('select exists (select 1 from %s as t where t::text ~* %L)', v_table, p_word) into v_found;
    if v_found then
      v_tables := v_tables || v_table::text;
    end if;
  end loop;
  return (select string_agg(name, ' ' order by name collate "C") from unnest(v_tables) as name);
end;
$$;

-- Who may call what (NFR1.56 to NFR1.61) ------------------------------------------------------------------------

select editorial.set_contributor_removed(pg_temp.writer('gone'));
select results_eq(
  $$ select who, string_agg(pg_temp.outcome(who, replace(call, '$N', quote_literal(gen_random_uuid()))), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'karin', 'nils', 'gone', 'left', 'bo', 'anna']) with ordinality as people (who, nr)
     cross join unnest(array['select public.editorial_removal_preview($N)', 'select public.editorial_remove_access($N)', 'select public.editorial_restore_access($N)',
       'select public.editorial_declined_text($N)', 'select public.editorial_delete($N, 1, null, null)']) with ordinality as calls (call, place)
     group by who, nr order by nr $$,
  $$ select who, '42501 42501 42501 42501 42501' from unnest(array['visitor', 'nobody', 'karin', 'nils', 'gone', 'left']) as who
     union all values ('bo', 'not_found not_found not_found not_found not_allowed'), ('anna', 'not_found not_found not_found not_found not_found') $$,
  'BR1.1, BR2.1, BR4.1: only editors remove access and give it back, and only an administrator deletes for good'
);
select results_eq(
  $$ select who, string_agg(pg_temp.attempt(who, call), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'karin', 'nils', 'gone', 'left', 'bo', 'anna']) with ordinality as people (who, nr)
     cross join unnest(array['select public.access_accounts_to_delete()', 'select public.access_account_check(gen_random_uuid())',
       'select public.access_account_done(gen_random_uuid())', 'select public.access_status()']) with ordinality as calls (call, place)
     group by who, nr order by nr $$,
  $$ select who, '42501 42501 42501 42501' from unnest(array['visitor', 'nobody', 'karin', 'nils', 'gone', 'left', 'bo', 'anna']) as who $$,
  'BR3.8: only the function "access" may deal with accounts'
);
select results_eq(
  $$ select who, string_agg(pg_temp.write(format('select pg_temp.become(%L); call editorial.%I()', who, name)), ' ' order by name)
     from unnest(array['visitor', 'nobody', 'karin', 'gone', 'left', 'bo', 'anna', 'service']) with ordinality as people (who, nr)
     cross join unnest(array['clean_texts', 'clean_people']) as name group by who, nr order by nr $$,
  $$ select who, '42501 42501' from unnest(array['visitor', 'nobody', 'karin', 'gone', 'left', 'bo', 'anna', 'service']) as who $$,
  'NFR1.61: nobody can run a night'
);
select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace = 'editorial'::regnamespace and p.proname not in ('is_editor', 'may_remove_image', 'may_open_picture', 'may_add_picture')
       and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
         or has_function_privilege('service_role', p.oid, 'execute')) $$,
  'NFR1.61: none of the functions and procedures inside can be called'
);
select results_eq(
  $$ select c.relrowsecurity, (select count(*)::integer from pg_policy where polrelid = c.oid), pg_temp.attempt('anna', 'select count(*) from editorial.cleaning_runs')
     from pg_class c where c.oid = 'editorial.cleaning_runs'::regclass $$,
  $$ values (true, 0, '42501') $$, 'NFR1.61: nobody can read the table of the nights'
);
select results_eq(
  $$ select jobname::text, schedule::text, command::text from cron.job where jobname in ('texts-clean', 'people-clean', 'accounts-clean') order by schedule $$,
  $$ values ('accounts-clean', '1 3 * * *', 'select editorial.start_account_cleaning()'), ('texts-clean', '41 2 * * *', 'call editorial.clean_texts()'),
       ('people-clean', '51 2 * * *', 'call editorial.clean_people()') $$, 'BR3.10: the three jobs'
);
select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'editorial'::regnamespace) and p.prosrc ~* 'fulcrum' and p.proname <> 'account_use'
     union all
     select p.proname from pg_proc p where p.proname = 'account_use' and p.prosrc ~* '(insert|update|delete from|truncate|alter|drop)\s+(into\s+)?fulcrum' $$,
  'BR3.8: only one function reads Fulcrum''s tables, and it only reads'
);

-- When a writer loses access: the table, line by line (BR1.2 to BR1.6, BR3.1 to BR3.4) -------------------------------------------

create temp table lines (n integer, name text, steps text[], fate text);
insert into lines values
  (1, 'draft', '{save}', 'delete'),
  (2, 'waiting', '{save,submit}', 'delete'),
  (3, 'returned', '{save,submit,return}', 'delete'),
  (4, 'declined', '{save,submit,decline}', 'delete'),
  (5, 'published', '{save,submit,publish}', null),
  (6, 'scheduled', '{save,submit,schedule}', null),
  (7, 'taken down, unchanged', '{save,submit,publish,unpublish}', null),
  (8, 'taken down, changed', '{save,submit,publish,unpublish,change}', 'to_editors'),
  (9, 'taken down, waiting', '{save,submit,publish,unpublish,change,submit,edit}', 'to_editors'),
  (10, 'accepted, changed', '{save,submit,schedule,unpublish,change}', 'to_editors'),
  (11, 'accepted, declined', '{save,submit,schedule,unpublish,change,submit,decline}', null),
  (12, 'taken down, declined', '{save,submit,publish,unpublish,change,submit,decline}', null),
  (13, 'taken down, returned', '{save,submit,publish,unpublish,change,submit,return}', 'to_editors');
create temp table made as select n, pg_temp.steps('karin', n, steps) as outcomes from lines;
select is_empty($$ select n, outcomes from made where outcomes !~ '^(saved|submitted|done| )+$' $$, 'the texts are made');

create function pg_temp.fates(p_removed timestamptz, p_at timestamptz) returns text language sql as $$
  select string_agg(coalesce(editorial.text_fate(t, p_removed, p_at), '-'), ' ' order by t.id)
  from editorial.contributor_texts t where t.contributor_id = pg_temp.writer('karin');
$$;
select results_eq(
  $$ select pg_temp.fates(null, now() + interval '20 years') = pg_temp.fates(null, now()),
       pg_temp.fates('2026-03-01 12:00+00', '2026-03-31 11:59+00') = pg_temp.fates(null, now()),
       pg_temp.fates('2026-03-01 12:00+00', '2026-03-31 12:00+00') = (select string_agg(coalesce(fate, '-'), ' ' order by n) from lines) $$,
  $$ values (false, true, true) $$, 'BR3.2 to BR3.4: a minute before 30 days nothing is due, and then each text gets what the table says'
);
select results_eq(
  $$ select t.id, editorial.text_fate(t, null, r.at + interval '12 months' - interval '1 minute'), editorial.text_fate(t, null, r.at + interval '12 months')
     from editorial.contributor_texts t join lateral (select max(at) as at from editorial.review_records where text_id = t.id and kind = 'declined') r on true
     where t.contributor_id = pg_temp.writer('karin') and t.state = 'declined' order by t.id $$,
  $$ values (pg_temp.id(4), null, 'delete'), (pg_temp.id(11), null, 'delete'), (pg_temp.id(12), null, null) $$,
  'BR3.1: a declined text goes 12 months after the decision, also for somebody with access, but never one that has been public'
);

select results_eq(
  $$ select editorial.a_year_after('2028-02-29 12:00+00'), editorial.a_year_after('2027-02-28 12:00+00'),
       editorial.texts_end('2026-03-01 22:30+00'), editorial.swedish_day(editorial.texts_end('2026-03-01 22:30+00')),
       editorial.texts_end('2026-10-01 22:30+00'), editorial.swedish_day(editorial.texts_end('2026-10-01 22:30+00')) $$,
  $$ values ('2029-02-28 12:00+00'::timestamptz, '2028-02-28 12:00+00'::timestamptz,
       '2026-03-31 22:30+00'::timestamptz, '2026-04-01'::date, '2026-10-31 22:30+00'::timestamptz, '2026-10-31'::date) $$,
  'NFR7.98: 29 February, and the changes to summer time and back. The day that is shown is the Swedish day of the exact time'
);

create temp table question as select pg_temp.preview('karin') as answer;
select is(
  (select answer from question),
  jsonb_build_object('outcome', 'done', 'terms_accepted', true, 'has_profile', true,
    'delete_on', ((now() + interval '30 days') at time zone 'Europe/Stockholm')::date, 'to_take_back', 2, 'to_delete', 4, 'to_keep', 6,
    'unsubmitted_changes', true, 'declined', 1, 'published', 1, 'scheduled', 1, 'changes', 0),
  'BR1.2: the question gives every number, and each text is counted once'
);
select results_eq(
  $$ select count(*) filter (where fate = 'delete')::integer, count(*)::integer from lines $$, $$ values (4, 13) $$, 'BR1.2: the same numbers as the night'
);

insert into editorial.access_links (fingerprint, purpose, contributor_id, valid_until) values (repeat('a', 64), 'invitation', pg_temp.writer('karin'), now() + interval '7 days');
create temp table readers as select pg_temp.public_rows() as rows;
create function pg_temp.stop() returns trigger language plpgsql as $$ begin raise exception 'Stopped by the test.'; end; $$;
create trigger stopped_by_test before update on editorial.outgoing_mail for each row execute function pg_temp.stop();
create temp table failing as select pg_temp.outcome('bo', pg_temp.about('karin', 'editorial_remove_access')) as outcome;
drop trigger stopped_by_test on editorial.outgoing_mail;
select results_eq(
  $$ select outcome, c.removed_at, t.state, (select stopped_at from editorial.access_links where fingerprint = repeat('a', 64))
     from failing, editorial.contributors c, editorial.contributor_texts t where c.id = pg_temp.writer('karin') and t.id = pg_temp.id(2) $$,
  $$ values ('P0001', null::timestamptz, 'waiting', null::timestamptz) $$, 'NFR7.102: a removal is done as a whole or not at all'
);
create temp table removing as select pg_temp.does('bo', pg_temp.about('karin', 'editorial_remove_access')) as answer;
select results_eq(
  $$ select (select answer ->> 'outcome' from removing), pg_temp.outcome('bo', pg_temp.about('karin', 'editorial_remove_access')),
       pg_temp.outcome('karin', 'select public.tool_me()'), pg_temp.does('karin', 'select public.tool_me()') ->> 'role',
       pg_temp.outcome('karin', pg_temp.call('read', 'karin', 1)), pg_temp.outcome('karin', pg_temp.call('save', 'karin', 1)),
       pg_temp.outcome('karin', pg_temp.call('submit', 'karin', 1)) $$,
  $$ values ('removed', 'state_changed', 'shown', 'none', '42501', '42501', '42501') $$, 'BR1.3: the access ends at once, and removing twice changes nothing'
);
select results_eq(
  $$ select n, t.state, w.held_by, pg_temp.held(n), pg_temp.kinds(n), t.headline, t.changed_by_editor
     from unnest(array[2, 9]) as n join editorial.contributor_texts t on t.id = pg_temp.id(n) join editorial.articles w on w.id = t.id $$,
  $$ values (2, 'draft', 'contributor', 'left', 'submitted access_removed', 'By 2', false),
       (9, 'draft', 'contributor', 'left', 'submitted accepted taken_down submitted access_removed', 'Ändrad av skribenten', true) $$,
  'BR1.4: a text that waited is a draft again, with what an editor had saved in it, and it is recorded'
);
select results_eq(
  $$ select r.actor, (select stopped_at is not null from editorial.access_links where fingerprint = repeat('a', 64)),
       (select count(*)::integer from editorial.outgoing_mail m where m.contributor_id = pg_temp.writer('karin') and editorial.mail_waits(m)),
       (select count(*)::integer from editorial.outgoing_mail m where m.text_id = pg_temp.id(2) and m.kind = 'submitted' and m.given_up_at is not null)
     from editorial.review_records r where r.text_id = pg_temp.id(2) and r.kind = 'access_removed' $$,
  $$ values (pg_temp.person('bo'), true, 0, 1) $$, 'BR1.4, BR1.5: the record names the editor, the link stops, and no e-mail to the person waits'
);
select is(pg_temp.public_rows(), (select rows from readers), 'BR1.6: nothing that readers see has changed');
select results_eq(
  $$ select n, pg_temp.held(n), pg_temp.act('bo', 'records', n) ->> 'has_access', pg_temp.act('bo', 'records', n) ->> 'editors_from',
       pg_temp.act('bo', 'records', n) ->> 'deleted_on'
     from unnest(array[2, 3, 7, 8, 9, 10, 11, 12, 13]) as n $$,
  $$ select n, held, 'false', case when fate = 'to_editors' then answer ->> 'delete_on' end, case when fate = 'delete' then answer ->> 'delete_on' end
     from question, (values (2, 'left', 'delete'), (3, 'left', 'delete'), (7, null, null), (8, 'left', 'to_editors'), (9, 'left', 'to_editors'),
       (10, 'left', 'to_editors'), (11, 'declined', null), (12, 'declined', null), (13, 'left', 'to_editors')) as expected (n, held, fate) order by n $$,
  'BR3.2, BR4.4: editors see that the writer has left, and from which day the text is theirs or deleted. An unchanged one is theirs already'
);

-- The first 30 days are not over: the whole night does nothing.
select pg_temp.removed('karin', interval '30 days' - interval '1 minute');
create temp table before_night as
  select (select jsonb_agg(to_jsonb(t) order by t.id) from editorial.contributor_texts t) as texts, (select jsonb_agg(to_jsonb(w) order by w.id) from editorial.articles w) as articles;
select results_eq(
  $$ select pg_temp.due('texts'), bool_and(editorial.clean_text(pg_temp.id(n)) is null),
       (select jsonb_agg(to_jsonb(t) order by t.id) from editorial.contributor_texts t) = (select texts from before_night),
       (select jsonb_agg(to_jsonb(w) order by w.id) from editorial.articles w) = (select articles from before_night) from generate_series(1, 13) as n $$,
  $$ values (null::text, true, true, true) $$, 'BR3.2: a minute too early nothing is deleted, also when it is asked for each text'
);

-- Two pictures that an editor added to a text that goes, one of them also in a text that stays. Written past the guard.
create function pg_temp.image(p_nr integer) returns text language sql as $$
  select 'e8000000-0000-4000-8000-' || lpad(p_nr::text, 12, '0') || '.webp';
$$;
create function pg_temp.with_images(p_number integer, p_images integer[]) returns void language sql as $$
  update editorial.articles set body = (select string_agg('![Bild](https://x.supabase.co/storage/v1/object/public/images/' || pg_temp.image(nr) || ')', E'\n\n') from unnest(p_images) as nr)
  where id = pg_temp.id(p_number);
$$;
alter table editorial.articles disable trigger user;
select pg_temp.with_images(2, '{71,72}'), pg_temp.with_images(7, '{72}');
alter table editorial.articles enable trigger user;

select pg_temp.removed('karin', interval '30 days');
create temp table due_then as select pg_temp.due('texts') as list, pg_temp.due('texts', now() - interval '26 hours') as late;
create temp table first_night as select pg_temp.night('texts') as deleted;
select results_eq(
  $$ select list, late, deleted, pg_temp.due('texts') from due_then, first_night $$,
  $$ values ('text 1, text 2, text 3, text 4, text 8, text 9, text 10, text 13', null::text, 'text 1, text 2, text 3, text 4', null::text) $$,
  'BR3.2 to BR3.4: then exactly those that the question counted are deleted, and nothing is left to do'
);
select results_eq(
  $$ select (select string_agg(ltrim(right(id::text, 12), '0'), ' ' order by id) from editorial.contributor_texts where contributor_id = pg_temp.writer('karin')),
       (select count(*)::integer from editorial.review_records where text_id = any (array[pg_temp.id(1), pg_temp.id(2), pg_temp.id(3), pg_temp.id(4)])),
       (select count(*)::integer from editorial.articles where id = any (array[pg_temp.id(1), pg_temp.id(2), pg_temp.id(3), pg_temp.id(4)])) $$,
  $$ values ('5 6 7 8 9 10 11 12 13', 0, 0) $$, 'BR3.2: a deleted text takes its article and its records with it'
);
select results_eq(
  $$ select name, article_id, requested_by from editorial.image_deletions where name in (pg_temp.image(71), pg_temp.image(72)) $$,
  $$ values (pg_temp.image(71), pg_temp.id(2), null::uuid) $$, 'NFR4.28: a picture that editors added goes too, but not one that another text uses'
);
select results_eq(
  $$ select n, w.held_by, t.state, w.headline, t.headline, w.standfirst, w.archived_at is null, pg_temp.held(n), editorial.content_of(to_jsonb(w)) = editorial.content_of(to_jsonb(p))
     from unnest(array[8, 9, 10, 13]) as n join editorial.articles w on w.id = pg_temp.id(n) join editorial.contributor_texts t on t.id = w.id join public.articles p on p.id = w.id $$,
  $$ select n, 'editors', 'draft', 'By ' || n, 'By ' || n, 'En ingress', true, null::text, true from unnest(array[8, 9, 10, 13]) as n $$,
  'BR3.3: editors get the version that was last public or accepted. Changes that nobody accepted are gone'
);
select is(pg_temp.public_rows(), (select rows from readers), 'BR3.3: and readers see no difference');
select results_eq(
  $$ select pg_temp.steps('karin', 8, '{edit,publish,unpublish}'), pg_temp.steps('karin', 10, '{publish}'), pg_temp.steps('karin', 5, '{correction,edit,update}') $$,
  $$ values ('saved done done', 'done', 'done saved done') $$, 'BR3.3: editors can go on with them, and correct what is public'
);

-- Giving access back (BR2.1 to BR2.6) ---------------------------------------------------------------------------------------------

select pg_temp.steps('nils', 21, '{save}'), pg_temp.steps('nils', 22, '{save,submit,publish,unpublish,change}');
select pg_temp.does('bo', pg_temp.about('nils', 'editorial_remove_access'));
select pg_temp.removed('nils', interval '40 days');
create temp table known as select n, pg_temp.does('service', format('select public.access_invite(%L, %L, ''Namn'', ''leave-nils@example.org'', ''sv'', %L)', pg_temp.person('anna'),
  gen_random_uuid(), repeat('b', 64))) as answer from generate_series(1, 1) as n;
select pg_temp.removed('nils', interval '29 days');
insert into known select 2, pg_temp.does('service', format('select public.access_invite(%L, %L, ''Namn'', ''leave-nils@example.org'', ''sv'', %L)', pg_temp.person('anna'),
  gen_random_uuid(), repeat('b', 64)));
select results_eq(
  $$ select answer ->> 'outcome', answer ->> 'must_be_invited', answer ->> 'texts_kept', (answer ->> 'texts_until')::date from known order by n $$,
  $$ values ('was_removed', 'false', 'false', ((now() - interval '10 days') at time zone 'Europe/Stockholm')::date),
       ('was_removed', 'false', 'true', ((now() + interval '1 day') at time zone 'Europe/Stockholm')::date) $$,
  'BR2.4: for a known address editors see until when unpublished texts are kept, and never whether there were any'
);
select pg_temp.removed('nils', interval '40 days');
create temp table restoring as select pg_temp.due('texts') as due, pg_temp.does('bo', pg_temp.about('nils', 'editorial_restore_access')) ->> 'outcome' as outcome;
select results_eq(
  $$ select due, outcome, pg_temp.due('texts'), pg_temp.night('texts'), editorial.clean_text(pg_temp.id(21)), pg_temp.outcome('nils', pg_temp.call('read', 'nils', 21)), pg_temp.held(22),
       pg_temp.outcome('bo', pg_temp.about('nils', 'editorial_restore_access')), (select accepted_at = now() from editorial.contributors where id = pg_temp.writer('nils'))
     from restoring $$,
  $$ values ('text 21, text 22', 'active', null::text, null::text, null::text, 'shown', 'working', 'state_changed', true) $$,
  'BR2.2, BR2.3: given back at once, also after the 30 days if the night has not come. Everything is there, and nothing is deleted'
);

-- Somebody who has never accepted the terms (BR1.8, BR2.2, BR3.6).
update editorial.contributors set invited_at = now() - interval '13 months' where id = pg_temp.writer('ny');
create temp table unused as select pg_temp.preview('ny') as question, pg_temp.due('texts') as due, pg_temp.does('bo', pg_temp.about('ny', 'editorial_remove_access')) ->> 'outcome' as outcome;
select results_eq(
  $$ select question ->> 'terms_accepted', question ->> 'has_profile', due, outcome, c.profile_id, p.id is not null, pg_temp.due('people'),
       pg_temp.does('bo', pg_temp.about('ny', 'editorial_restore_access')) ->> 'outcome'
     from unused join editorial.contributors c on c.id = pg_temp.writer('ny') left join public.contributors p on p.id = pg_temp.profile('ny') $$,
  $$ values ('false', 'true', 'invitation 10', 'removed', null::uuid, true, 'person 10', 'must_be_invited') $$,
  'BR1.8, BR3.6: the profile is let go of, and an old invitation is erased the next night unless access is given back'
);
select results_eq(
  $$ select removed_at, accepted_at, invited_at = now(), pg_temp.due('texts'), pg_temp.due('people'), editorial.erase_person(id), editorial.remove_access(id, null, now()) from editorial.contributors where id = pg_temp.writer('ny') $$,
  $$ values (null::timestamptz, null::timestamptz, true, null::text, null::text, false, 'state_changed') $$,
  'BR2.2, ND R-01: 12 new months begin when access is given back, also when no invitation was sent'
);
select results_eq(
  $$ select one ->> 'state', one ->> 'was_sent', one -> 'restore_until' from jsonb_array_elements(pg_temp.does('bo', 'select public.editorial_access()')) as one
     where one ->> 'contributor_id' = pg_temp.writer('ny')::text $$,
  $$ values ('invited', 'false', 'null'::jsonb) $$, 'BR2.2: the list says that no invitation has been sent'
);
-- The newest invitation that was sent counts, if it is newer.
insert into editorial.access_links (fingerprint, purpose, contributor_id, made_at, valid_until, sent_at)
values (repeat('c', 64), 'invitation', pg_temp.writer('ny'), '2026-01-10 12:00+00', '2026-01-17 12:00+00', '2026-01-10 12:00+00');
update editorial.contributors set invited_at = '2026-01-01 12:00+00' where id = pg_temp.writer('ny');
select is((select editorial.person_due(c) from editorial.contributors c where id = pg_temp.writer('ny')), '2027-01-10 12:00+00'::timestamptz, 'BR3.6: 12 months from the last invitation that was sent');
delete from editorial.access_links where contributor_id = pg_temp.writer('ny');
update editorial.contributors set invited_at = now() where id = pg_temp.writer('ny');

-- Somebody whose account is gone is invited again, and the invitation is never used (ID R-01).
select pg_temp.steps('back', 31, '{save,submit}');
update editorial.contributors set removed_at = now() - interval '1 day' where id = pg_temp.writer('back');
update editorial.contributors set account_id = null where id = pg_temp.writer('back');
create temp table again as select pg_temp.does('bo', pg_temp.about('back', 'editorial_restore_access')) ->> 'outcome' as outcome;
update editorial.contributors set invited_at = now() - interval '13 months' where id = pg_temp.writer('back');
create temp table unused_again as select pg_temp.due('texts') as due;
create temp table that_night as select pg_temp.night('texts') as deleted;
select results_eq(
  $$ select (select outcome from again), (select due from unused_again), (select deleted from that_night), pg_temp.kinds(31), t.state, c.removed_at = now(), pg_temp.due('texts'), pg_temp.due('people'),
       (select actor from editorial.review_records where text_id = t.id and kind = 'access_removed')
     from editorial.contributor_texts t join editorial.contributors c on c.id = t.contributor_id where t.id = pg_temp.id(31) $$,
  $$ values ('must_be_invited', 'invitation 13', null::text, 'submitted access_removed', 'draft', true, null::text, null::text, null::uuid) $$,
  'BR3.6, ID R-01: the night takes the access away as an editor does, without a name, and the 30 days and the 12 months begin then'
);
select results_eq(
  $$ select pg_temp.write(format('insert into editorial.review_records (text_id, kind, actor, revision, headline) values (%L, %L, null, 1, ''x'')', pg_temp.id(31), kind))
     from unnest(array['access_removed', 'submitted']) as kind $$, $$ values ('written'), ('23514') $$, 'BR1.4: only that record can be without a name'
);

-- An editor, and somebody who is erased.
update auth.users set email = 'leave-old@example.org' where id = pg_temp.person('spare');
select editorial.add_editor('leave-old@example.org', 'Redaktör med gammalt konto');
insert into editorial.contributors (id, name, email, message_language, invited_by, removed_at)
values (pg_temp.writer('spare'), 'Skribent spare', 'leave-old@example.org', 'sv', pg_temp.person('anna'), now());
select results_eq(
  $$ select pg_temp.outcome('bo', pg_temp.about('spare', 'editorial_restore_access')), removed_at is not null from editorial.contributors where id = pg_temp.writer('spare') $$,
  $$ values ('is_editor', true) $$, 'BR2.5: nobody is both an editor and a contributor'
);
delete from editorial.contributors where id = pg_temp.writer('spare');

-- Erasing a person (BR3.5, BR3.7, BR3.9) ---------------------------------------------------------------------------------------------

select is((select editorial.person_due(c) from editorial.contributors c where c.id = pg_temp.writer('nils')), null, 'BR3.5: somebody with access is never erased');
select results_eq(
  $$ select editorial.person_due(c), c.id in (select id from editorial.due('people', editorial.person_due(c) - interval '1 minute')), c.id in (select id from editorial.due('people', editorial.person_due(c)))
     from editorial.contributors c where c.id = pg_temp.writer('karin') $$,
  $$ select removed_at + interval '12 months', false, true from editorial.contributors where id = pg_temp.writer('karin') $$, 'BR3.5: 12 months from the removal'
);

-- Maja has a rare word everywhere, one public text, one that is scheduled, and one that is deleted first.
update editorial.contributors set name = 'Maja Zorvexi', email = 'zorvexi@example.org' where id = pg_temp.writer('maja');
select pg_temp.act('maja', 'save', 43, '{"headline": "Zorvexi om byn"}');
select pg_temp.steps('maja', 41, '{save,submit,publish}'), pg_temp.steps('maja', 42, '{save,submit,schedule}'), pg_temp.steps('maja', 43, '{submit}');
select pg_temp.does('anna', format('select public.editorial_return(%L, %L, ''Hej Zorvexi'')', pg_temp.id(43), pg_temp.revision(43)));
create temp table rare as select pg_temp.holding('zorvexi') as tables;
select pg_temp.does('bo', pg_temp.about('maja', 'editorial_remove_access'));
select pg_temp.removed('maja', interval '11 months');
create temp table too_early as select editorial.erase_person(pg_temp.writer('maja')) as erased;
select pg_temp.removed('maja', interval '13 months');
create temp table texts_first as select editorial.erase_person(pg_temp.writer('maja')) as erased, pg_temp.night('texts') as deleted;
create temp table maja_public as select pg_temp.public_rows() as rows;
create temp table erasing as select pg_temp.night('people') as erased;
select results_eq(
  $$ select (select tables from rare), (select erased from too_early), (select erased from texts_first), (select deleted from texts_first), (select erased from erasing), pg_temp.holding('zorvexi') $$,
  $$ values ('editorial.articles editorial.contributor_texts editorial.contributors editorial.outgoing_mail editorial.review_records', false, false, 'text 43', 'person 8', null::text) $$,
  'BR3.5, NFR4.23: not too early, not before the texts, and then the name and the address are nowhere'
);
select results_eq(
  $$ select num_nonnulls(c.name, c.email, c.message_language), c.erased_at = now(), c.account_id, c.profile_id, pg_temp.public_rows() = (select rows from maja_public),
       (select count(*)::integer from editorial.review_records r join editorial.contributor_texts t on t.id = r.text_id where t.contributor_id = c.id),
       (select count(*)::integer from editorial.terms_acceptances where contributor_id = c.id)
     from editorial.contributors c where c.id = pg_temp.writer('maja') $$,
  $$ values (0, true, pg_temp.person('maja'), pg_temp.profile('maja'), true, 0, 1) $$,
  'BR3.5, BR3.7: the row, the accepted terms, the articles and the public profile remain, and readers see no difference'
);
select results_eq(
  $$ select pg_temp.outcome('bo', pg_temp.about('maja', name)) from unnest(array['editorial_restore_access', 'editorial_remove_access', 'editorial_removal_preview']) as name
     union all select (jsonb_path_exists(pg_temp.does('bo', 'select public.editorial_access()'), '$[*] ? (@.contributor_id == $id)', jsonb_build_object('id', pg_temp.writer('maja'))))::text $$,
  $$ values ('not_found'), ('not_found'), ('not_found'), ('false') $$, 'BR2.6: an erased person is in no list and never gets access again'
);
select results_eq(
  $$ select pg_temp.act('bo', 'get', 41) #>> '{submission,contributor_name}', pg_temp.act('bo', 'get', 41) #>> '{submission,profile_missing}', pg_temp.act('bo', 'records', 41) ->> 'contributor_name' $$,
  $$ values ('Profil maja', 'false', 'Profil maja') $$, 'NFR7.107: editors see the name that readers see'
);
select results_eq(
  $$ select pg_temp.write(statement) from unnest(array[
       format('update editorial.contributors set name = ''Zorvexi'' where id = %L', pg_temp.writer('maja')),
       format('update editorial.contributors set removed_at = null where id = %L', pg_temp.writer('maja')),
       format('update editorial.contributors set name = null where id = %L', pg_temp.writer('nils')),
       format('update editorial.contributors set account_done_at = now() where id = %L', pg_temp.writer('nils'))]) as statement $$,
  $$ values ('23514'), ('23514'), ('23514'), ('23514') $$, 'NFR4.23: an erased row can have no name, and no other row can be without one'
);

-- The profile moves to a new row for the same person (ND R-07). Text 42 is still to be published.
insert into auth.users (id, email, email_confirmed_at, created_at) values (gen_random_uuid(), 'leave-maja2@example.org', now(), now());
insert into editorial.contributors (id, name, email, message_language, account_id, invited_by, accepted_at)
select pg_temp.id(9000), 'Maja igen', u.email, 'sv', u.id, pg_temp.person('anna'), now() from auth.users u where u.email = 'leave-maja2@example.org';
create temp table moving as
  select (select visible_from from public.contributors where id = pg_temp.profile('maja')) as visible_from,
    pg_temp.does('bo', format('select public.editorial_connect_profile(%L, %L)', pg_temp.id(9000), pg_temp.profile('maja'))) ->> 'outcome' as outcome;
select results_eq(
  $$ select outcome, (select profile_id from editorial.contributors where id = pg_temp.writer('maja')), (select profile_id from editorial.contributors where id = pg_temp.id(9000)),
       (select p.visible_from = moving.visible_from from public.contributors p where p.id = pg_temp.profile('maja')), pg_temp.public_rows() = (select rows from maja_public),
       pg_temp.outcome('bo', format('select public.editorial_connect_profile(%L, %L)', pg_temp.writer('ida'), pg_temp.profile('maja')))
     from moving $$,
  $$ values ('done', null::uuid, pg_temp.profile('maja'), true, true, 'profile_taken') $$, 'BR3.7: a profile that only an erased person had is free. Its time and its articles stay'
);
select is(
  pg_temp.steps('maja', 41, '{edit,update,correction,unpublish,publish}') || ' ' || pg_temp.steps('maja', 42, '{unpublish,publish}'), 'saved done done done done done done',
  'NFR7.94: an erased person''s articles can be saved, published, corrected, taken down and published again after the profile has moved'
);
select results_eq(
  $$ select n, pg_temp.write(format(statement, pg_temp.profile('nils'), pg_temp.id(41))) from unnest(array['update editorial.articles set contributor_id = %L where id = %L',
       'update public.articles set contributor_id = %L where id = %L']) with ordinality as writes (statement, n) $$,
  $$ values (1::bigint, 'refused'), (2, 'refused') $$, 'NFR7.94: but nobody else''s name can be put on them'
);

-- A profile that has a time and moves before it (ND R-07).
select pg_temp.steps('olle', 51, '{save,submit,schedule}');
select pg_temp.does('bo', pg_temp.about('olle', 'editorial_remove_access'));
select pg_temp.removed('olle', interval '13 months');
select pg_temp.night('people');
insert into auth.users (id, email, email_confirmed_at, created_at) values (gen_random_uuid(), 'leave-olle2@example.org', now(), now());
insert into editorial.contributors (id, name, email, message_language, account_id, invited_by, accepted_at)
select pg_temp.id(9001), 'Olle igen', u.email, 'sv', u.id, pg_temp.person('anna'), now() from auth.users u where u.email = 'leave-olle2@example.org';
select results_eq(
  $$ select pg_temp.does('bo', format('select public.editorial_connect_profile(%L, %L)', pg_temp.id(9001), pg_temp.profile('olle'))) ->> 'outcome', p.visible_from
     from public.contributors p where p.id = pg_temp.profile('olle') $$,
  $$ values ('done', now() + interval '3 days') $$, 'NFR7.94: a profile that is to become visible with an article still does'
);
select pg_temp.steps('olle', 51, '{unpublish}');
select is((select visible_from from public.contributors where id = pg_temp.profile('olle')), null, 'NFR7.94: and the profile is hidden again when the article loses its time');

-- Profiles that nobody has (BR3.7).
insert into public.contributors (id, slug, name, role, bio, portrait_url, portrait_alt)
values (pg_temp.profile('spare'), 'lamnar-spare', 'Ingens', 'Krönikör', 'Text.', 'https://x.supabase.co/storage/v1/object/public/images/e8000000-0000-4000-8000-000000000001.jpg', 'Porträtt');
update public.contributors set visible_from = null where id = pg_temp.profile('spare');
alter table public.contributors disable trigger contributors_set_updated_at;
update public.contributors set updated_at = now() - interval '11 months' where id = pg_temp.profile('spare');
create temp table free_early as select pg_temp.due('people') as due, editorial.delete_profile(pg_temp.profile('spare'), false) as deleted;
update public.contributors set updated_at = now() - interval '13 months' where id in (pg_temp.profile('spare'), pg_temp.profile('nils'), pg_temp.profile('maja'));
create temp table free_late as select pg_temp.due('people') as due, pg_temp.night('people') as deleted;
alter table public.contributors enable trigger contributors_set_updated_at;
select results_eq(
  $$ select e.due, e.deleted, l.due, l.deleted, (select string_agg(name, ' ') from editorial.image_deletions where article_id = pg_temp.profile('spare')),
       (select count(*)::integer from public.contributors where id in (pg_temp.profile('nils'), pg_temp.profile('maja'))) from free_early e, free_late l $$,
  $$ values (null::text, false, 'profile 14', 'profile 14', 'e8000000-0000-4000-8000-000000000001.jpg', 2) $$,
  'BR3.7: a profile that nobody has had for 12 months goes with its portrait, and never one that somebody has or readers have seen'
);
-- A hidden profile goes with its person.
select pg_temp.does('bo', pg_temp.about('ida', 'editorial_remove_access'));
select pg_temp.removed('ida', interval '13 months');
create temp table idas_night as select pg_temp.night('people') as deleted;
select results_eq(
  $$ select deleted, (select count(*)::integer from public.contributors where id = pg_temp.profile('ida')) from idas_night $$, $$ values ('person 11', 0) $$,
  'BR3.7: a profile that readers have never seen goes with the person'
);

-- Links (BR3.9).
delete from editorial.access_links;
insert into editorial.access_links (fingerprint, purpose, contributor_id, account_id, address_fingerprint, made_at, valid_until, sent_at, stopped_at)
select repeat(letter, 64), purpose, pg_temp.writer('nils'), case purpose when 'password' then pg_temp.person('nils') end, case purpose when 'password' then 'x' end,
  now() - made, now() - made + interval '7 days', case when sent then now() - made end, case when stopped then now() - made end
from (values ('1', 'invitation', interval '90 days', true, true), ('2', 'invitation', interval '80 days', true, true), ('3', 'invitation', interval '70 days', false, true),
  ('4', 'password', interval '37 days' + interval '1 minute', true, false), ('5', 'password', interval '37 days' - interval '1 minute', true, false),
  ('6', 'password', interval '31 days', true, true)) as links (letter, purpose, made, sent, stopped);
select editorial.delete_old_links();
select is(
  (select string_agg(left(fingerprint, 1), ' ' order by fingerprint) from editorial.access_links), '2 3 5',
  'BR3.9: links go 30 days after they stopped working, but not the newest invitation and the newest that was sent'
);

-- Accounts (BR3.8) ------------------------------------------------------------------------------------------------------------

-- "maja" is erased, and her account is hers alone.
delete from editorial.cleaning_runs;
create temp table answers (n serial, name text, answer text);
insert into answers (name, answer) select 'no schema', editorial.account_use(pg_temp.person('maja'));
insert into answers (name, answer) select 'status', pg_temp.does('service', 'select public.access_status()')::text;
insert into answers (name, answer) select 'nothing to delete', pg_temp.does('service', 'select public.access_accounts_to_delete()')::text;
create schema fulcrum;
create table fulcrum.readers (user_id uuid);
insert into answers (name, answer) select 'one table', editorial.account_use(pg_temp.person('maja'));
create table fulcrum.invitations (address text);
insert into answers (name, answer) select 'a column with another name', editorial.account_use(pg_temp.person('maja'));
alter table fulcrum.invitations rename column address to email;
insert into answers (name, answer) select 'used by nobody', editorial.account_use(pg_temp.person('maja'));
insert into fulcrum.readers values (pg_temp.person('maja'));
insert into answers (name, answer) select 'a reader', editorial.account_use(pg_temp.person('maja'));
delete from fulcrum.readers;
insert into fulcrum.invitations values (' Leave-Maja@example.org');
insert into answers (name, answer) select 'invited there', editorial.account_use(pg_temp.person('maja'));
delete from fulcrum.invitations;
alter table fulcrum.readers alter column user_id type integer using 1;
insert into answers (name, answer) select 'a column of another kind', editorial.account_use(pg_temp.person('maja'));
drop table fulcrum.readers;
create table fulcrum.readers (user_id uuid);
select results_eq(
  $$ select name, answer from answers order by n $$,
  $$ values ('no schema', 'uncertain'), ('status', '{"late": false, "uncertain_account": true}'), ('nothing to delete', '[]'), ('one table', 'uncertain'),
       ('a column with another name', 'uncertain'), ('used by nobody', 'delete'), ('a reader', 'keep'), ('invited there', 'keep'), ('a column of another kind', 'uncertain') $$,
  'BR3.8, NFR7.99: an account is deleted only when Fulcrum surely does not use it. When that is uncertain it is kept, and the monitor says so'
);

update auth.users set raw_app_meta_data = jsonb_build_object('torgny_contributor', gen_random_uuid()) where id in (pg_temp.person('nobody'), pg_temp.person('bo'), pg_temp.person('left'));
insert into editorial.contributors (id, name, email, message_language, invited_by) values (pg_temp.id(9002), 'Inbjuden', 'leave-invited@example.org', 'sv', pg_temp.person('anna'));
insert into auth.users (id, email, email_confirmed_at, created_at, raw_app_meta_data)
values (pg_temp.id(9003), 'leave-invited@example.org', now(), now(), jsonb_build_object('torgny_contributor', gen_random_uuid())), (pg_temp.id(9004), 'leave-own@example.org', now(), now(), '{}');
select results_eq(
  $$ select name, editorial.account_use(id) from (values (1, 'an earlier person''s id', pg_temp.person('nobody')), (2, 'an editor', pg_temp.person('bo')), (3, 'a former editor', pg_temp.person('left')),
       (4, 'another person''s', pg_temp.person('nils')), (5, 'invited to its address', pg_temp.id(9003)), (6, 'not made for Torgny', pg_temp.id(9004)), (7, 'no account', gen_random_uuid())
     ) as accounts (nr, name, id) order by nr $$,
  $$ values ('an earlier person''s id', 'delete'), ('an editor', 'keep'), ('a former editor', 'keep'), ('another person''s', 'keep'), ('invited to its address', 'keep'),
       ('not made for Torgny', 'keep'), ('no account', 'keep') $$,
  'BR3.8, ND R-04: never an editor''s, never one that somebody else has, and never one that Torgny did not make'
);

-- The whole way for Maja, Olle and Ida, who are erased with an account each.
delete from editorial.cleaning_runs;
create temp table asking as select n, pg_temp.does('service', 'select public.access_accounts_to_delete()') as list from generate_series(1, 2) as n;
select results_eq(
  $$ select n, (select string_agg(ltrim(right(one ->> 'account_id', 12), '0'), ' ' order by one ->> 'account_id') from jsonb_array_elements(list) as one),
       (select count(*)::integer from editorial.cleaning_runs where step = 'accounts'), (select count(succeeded_at)::integer from editorial.cleaning_runs) from asking order by n $$,
  $$ values (1, '8 9 11', 1, 0), (2, '8 9 11', 1, 0) $$, 'BR3.8, BR3.10: the accounts are given, and somebody who asks again starts no new run'
);
insert into fulcrum.readers values (pg_temp.person('olle'));
create temp table checking as select who, pg_temp.does('service', format('select public.access_account_check(%L)', pg_temp.writer(who))) as answer from unnest(array['maja', 'olle', 'nils']) as who;
select results_eq(
  $$ select who, answer ->> 'outcome', answer ->> 'account_id' from checking $$,
  $$ values ('maja', 'delete', pg_temp.person('maja')::text), ('olle', 'keep', null), ('nils', 'keep', null) $$, 'BR3.8: the second question sees what has changed since the first'
);
delete from auth.users where id = pg_temp.person('maja');
select pg_temp.does('service', format('select public.access_account_done(%L)', pg_temp.writer('maja')));
create temp table after_one as select pg_temp.does('service', 'select public.access_accounts_to_delete()') as list;
select results_eq(
  $$ select jsonb_array_length(list), (select deleted from editorial.cleaning_runs), (select succeeded_at from editorial.cleaning_runs),
       (select string_agg(ltrim(right(id::text, 12), '0'), ' ' order by id) from editorial.contributors where account_done_at = now() and account_id is null) from after_one $$,
  $$ values (1, 1, null::timestamptz, '8 9') $$, 'BR3.8: Maja''s is gone, Olle''s is kept, and only Ida''s is left. The run is not done yet'
);
-- Ida is late after a day and two hours.
update editorial.contributors set erased_at = now() - interval '26 hours' where id = pg_temp.writer('ida');
create temp table status as select 1 as n, pg_temp.does('service', 'select public.access_status()') as answer;
update editorial.contributors set erased_at = now() - interval '26 hours' - interval '1 minute' where id = pg_temp.writer('ida');
insert into status select 2, pg_temp.does('service', 'select public.access_status()');
delete from auth.users where id = pg_temp.person('ida');
select pg_temp.does('service', format('select public.access_account_done(%L)', pg_temp.writer('ida')));
insert into status select 3, pg_temp.does('service', 'select public.access_status()');
select results_eq(
  $$ select n, answer from status order by n $$,
  $$ values (1, '{"late": false, "uncertain_account": false}'::jsonb), (2, '{"late": true, "uncertain_account": false}'), (3, '{"late": false, "uncertain_account": false}') $$,
  'BR3.11: an account that should have been deleted is late after 26 hours'
);
select results_eq($$ select deleted, succeeded_at = now() from editorial.cleaning_runs $$, $$ values (2, true) $$, 'BR3.10: the run is done when nothing is left, with the number and nothing else');
select pg_temp.steps('sven', 61, '{save}');
select editorial.set_contributor_removed(pg_temp.writer('sven'));
select pg_temp.removed('sven', interval '30 days' + interval '26 hours');
select is(pg_temp.does('service', 'select public.access_status()') ->> 'late', 'true', 'BR3.11: and so is a text');
select pg_temp.night('texts');
select is(pg_temp.does('service', 'select public.access_status()') ->> 'late', 'false', 'BR3.11: until it is done');

-- A new person with an account that an erased one had (ND R-04). They have the same address, and accept the terms.
select pg_temp.removed('sven', interval '13 months');
select pg_temp.night('people');
insert into editorial.contributors (id, name, email, message_language, invited_by) values (pg_temp.id(9005), 'Sven igen', 'leave-sven@example.org', 'sv', pg_temp.person('anna'));
create temp table while_invited as
  select editorial.account_use(pg_temp.person('sven')) as used, pg_temp.does('service', 'select public.access_accounts_to_delete()')::text as list;
create temp table not_yet as select account_done_at as done_at from editorial.contributors where id = pg_temp.writer('sven');
create temp table me as select pg_temp.does('sven', 'select public.tool_me()') as answer;
create temp table accepting as select pg_temp.does('sven', format('select public.contributor_accept_terms(%L, %L)', pg_temp.id(9005), (select max(version) from editorial.terms_versions))) ->> 'outcome' as outcome;
select results_eq(
  $$ select used, list, done_at, (select answer ->> 'contributor_id' from me), (select outcome from accepting),
       (select account_id = pg_temp.person('sven') and account_made_for_torgny from editorial.contributors where id = pg_temp.id(9005)),
       (select account_id is null and account_done_at = now() from editorial.contributors where id = pg_temp.writer('sven')) from while_invited, not_yet $$,
  $$ values ('keep', '[]', null::timestamptz, pg_temp.id(9005)::text, 'accepted', true, true) $$,
  'BR3.8, NFR4.25: the account waits while its address is invited, and belongs to the new person when they accept'
);

-- The guard, with direct writes (NFR7.92, ND R-02) ------------------------------------------------------------------------------------

create temp table guarded (n integer, name text, steps text[]);
insert into guarded values
  (71, 'returned', '{save,submit,return}'), (72, 'waiting', '{save,submit}'), (73, 'declined', '{save,submit,decline}'), (74, 'published', '{save,submit,publish}'),
  (75, 'scheduled', '{save,submit,schedule}'), (76, 'taken down', '{save,submit,publish,unpublish}'), (77, 'taken down, changed', '{save,submit,publish,unpublish,change}'),
  (78, 'taken down, waiting', '{save,submit,publish,unpublish,change,submit}'), (79, 'taken down, declined', '{save,submit,publish,unpublish,change,submit,decline}'),
  (80, 'taken down, with a new time', '{save,submit,publish,unpublish,schedule}'), (81, 'accepted, waiting', '{save,submit,schedule,unpublish,change,submit}'),
  (82, 'accepted, declined', '{save,submit,schedule,unpublish,change,submit,decline}'), (83, 'archived', '{save,submit,publish,archive}');
select pg_temp.steps('nils', n, steps) from guarded order by n;
select results_eq(
  $$ select name, pg_temp.write(format('delete from editorial.article_events where article_id = %1$L; delete from public.articles where id = %1$L;
       update editorial.outgoing_mail set text_id = null, record_id = null where text_id = %1$L; delete from editorial.review_records where text_id = %1$L; delete from editorial.articles where id = %1$L', pg_temp.id(n)))
     from guarded order by n $$,
  $$ values ('returned', 'written'), ('waiting', 'refused'), ('declined', 'written'), ('published', 'refused'), ('scheduled', 'refused'), ('taken down', 'written'),
       ('taken down, changed', 'written'), ('taken down, waiting', 'written'), ('taken down, declined', 'written'), ('taken down, with a new time', 'refused'),
       ('accepted, waiting', 'refused'), ('accepted, declined', 'written'), ('archived', 'written') $$,
  'NFR7.92: the guard lets through exactly what the steps delete, and never what readers see or will see'
);

-- Deleting for good (BR4.1, BR4.2) ---------------------------------------------------------------------------------------------------------

select results_eq(
  $$ select name, pg_temp.outcome('anna', pg_temp.call('delete', 'anna', n)), pg_temp.outcome('bo', pg_temp.call('delete', 'bo', n)), pg_temp.outcome('nils', pg_temp.call('delete', 'nils', n)),
       coalesce(pg_temp.act('anna', 'records', n) ->> 'can_delete', '-'), coalesce(pg_temp.act('bo', 'records', n) ->> 'can_delete', '-')
     from guarded order by n $$,
  $$ values ('returned', 'state_changed', 'not_allowed', '42501', 'false', 'false'), ('waiting', 'not_archived', 'not_allowed', '42501', 'false', 'false'),
       ('declined', 'state_changed', 'not_allowed', '42501', 'false', 'false'), ('published', 'state_changed', 'not_allowed', '42501', 'false', 'false'),
       ('scheduled', 'not_archived', 'not_allowed', '42501', 'false', 'false'), ('taken down', 'done', 'not_allowed', '42501', 'true', 'false'),
       ('taken down, changed', 'done', 'not_allowed', '42501', 'true', 'false'), ('taken down, waiting', 'done', 'not_allowed', '42501', 'true', 'false'),
       ('taken down, declined', 'done', 'not_allowed', '42501', 'true', 'false'), ('taken down, with a new time', 'state_changed', 'not_allowed', '42501', 'false', 'false'),
       ('accepted, waiting', 'not_archived', 'not_allowed', '42501', 'false', 'false'), ('accepted, declined', 'state_changed', 'not_allowed', '42501', 'false', 'false'),
       ('archived', 'done', 'not_allowed', '42501', 'true', 'false') $$,
  'BR4.1: an administrator deletes what has once been public and is not now, whoever holds it'
);
select results_eq(
  $$ select pg_temp.outcome('anna', format('select public.editorial_delete(%L, %L, null, %L)', pg_temp.id(76), pg_temp.revision(76), 'working')),
       pg_temp.outcome('anna', format('select public.editorial_delete(%L, %L, null, null)', pg_temp.id(76), pg_temp.revision(76))),
       pg_temp.outcome('anna', format('select public.editorial_delete(%L, %L, null, %L)', pg_temp.id(76), pg_temp.revision(76) - 1, 'unchanged')) $$,
  $$ values ('state_changed', 'state_changed', 'conflict') $$, 'BR4.2: not if somebody else has it now, or it has changed'
);
create temp table deleting as select pg_temp.act('anna', 'delete', 77) ->> 'outcome' as outcome;
select results_eq(
  $$ select outcome, (select count(*)::integer from editorial.contributor_texts where id = pg_temp.id(77)), (select count(*)::integer from public.articles where id = pg_temp.id(77)),
       (select action || ' ' || reason from editorial.article_removals where article_id = pg_temp.id(77) order by id desc limit 1), exists (select 1 from editorial.deleted_slugs where slug = 'by-77') from deleting $$,
  $$ values ('done', 0, 0, 'deleted Begärt', true) $$, 'BR4.1: everything goes, the deletion is recorded, and the address is never given out again'
);

-- Reading what was declined (BR4.3) -----------------------------------------------------------------------------------------------------------

select results_eq(
  $$ select name, pg_temp.outcome('bo', pg_temp.call('declined', 'bo', n)) from guarded where n <> 77 order by n $$,
  $$ values ('returned', 'not_found'), ('waiting', 'not_found'), ('declined', 'not_found'), ('published', 'not_found'), ('scheduled', 'not_found'), ('taken down', 'not_found'),
       ('taken down, waiting', 'not_found'), ('taken down, declined', 'done'), ('taken down, with a new time', 'not_found'), ('accepted, waiting', 'not_found'),
       ('accepted, declined', 'done'), ('archived', 'not_found') $$, 'BR4.3: editors read a declined text only if it is in the list of articles'
);
select results_eq(
  $$ select answer #>> '{article,headline}', answer #>> '{article,submission,contributor_state}', answer #>> '{article,submission,records,-1,kind}' from pg_temp.act('bo', 'declined', 79) as answer $$,
  $$ values ('Ändrad av skribenten', 'declined', 'declined') $$, 'BR4.3: as it was when it was declined, with the decisions'
);
-- The pictures in it, and no others. The two texts get one each, written past the guard.
create function pg_temp.picture(p_number integer, p_nr integer) returns text language sql as $$
  select pg_temp.id(p_number) || '/d8000000-0000-4000-8000-' || lpad(p_nr::text, 12, '0') || '.jpg';
$$;
alter table editorial.articles disable trigger user;
update editorial.articles set body = '![Bild](/bilder/' || pg_temp.picture(79, 1) || ')' where id = pg_temp.id(79);
update editorial.articles set body = '![Bild](/bilder/' || pg_temp.picture(73, 1) || ')' where id = pg_temp.id(73);
alter table editorial.articles enable trigger user;
update editorial.contributor_texts set body = '![Bild](/bilder/' || pg_temp.picture(79, 2) || ')' where id = pg_temp.id(79);
select results_eq(
  $$ select who, pg_temp.attempt(who, format('select editorial.may_open_picture(%L)', pg_temp.picture(79, 1))), pg_temp.attempt(who, format('select editorial.may_open_picture(%L)', pg_temp.picture(79, 2))),
       pg_temp.attempt(who, format('select editorial.may_open_picture(%L)', pg_temp.picture(73, 1))) from unnest(array['bo', 'left', 'nobody']) as who $$,
  $$ values ('bo', 'answered true', 'answered false', 'answered false'), ('left', 'answered false', 'answered false', 'answered false'), ('nobody', 'answered false', 'answered false', 'answered false') $$,
  'NFR1.60: editors open the pictures in the version that was declined, and no others'
);

-- E-mails that got no answer (BR6.2) -------------------------------------------------------------------------------------------------------------

delete from editorial.outgoing_mail;
insert into editorial.outgoing_mail (kind, contributor_id, language, recipient, headline, tried_at) values ('returned', pg_temp.writer('nils'), 'sv', 'x@example.org', 'x', now() - interval '1 hour');
create temp table trying as select pg_temp.does('service', 'select public.mail_next()') ->> 'id' as id;
select pg_temp.does('service', format('select public.mail_result(%L, ''refused_400'')', id)) from trying;
select results_eq(
  $$ select unanswered_at = now() - interval '1 hour', tried_at = now(), failure, editorial.mail_counts(m) from editorial.outgoing_mail m $$, $$ values (true, true, 'refused_400', true) $$,
  'BR6.2: an attempt without an answer counts for 24 hours, also when a later one is refused'
);
update editorial.outgoing_mail set unanswered_at = now() - interval '24 hours', tried_at = now() - interval '1 hour';
select results_eq($$ select editorial.mail_counts(m) from editorial.outgoing_mail m $$, $$ values (false) $$, 'BR6.2: and not longer');
select pg_temp.does('service', 'select public.mail_next()');
select results_eq($$ select unanswered_at = now() - interval '24 hours' from editorial.outgoing_mail $$, $$ values (true) $$, 'BR6.2: a refused attempt is no unanswered one');

-- Many (NFR9.15) ---------------------------------------------------------------------------------------------------------------------------------

insert into editorial.contributor_texts (id, contributor_id, language, headline, state) select pg_temp.id(1000 + n), pg_temp.writer('sven'), 'sv', 'Text ' || n, 'draft' from generate_series(1, 250) as n;
select is((select count(*)::integer from editorial.due('texts', now())), 200, 'NFR9.15: one night takes at most 200 texts');
insert into auth.users (id, email, created_at, raw_app_meta_data)
select pg_temp.id(5000 + n), 'leave-many-' || n || '@example.org', now(), jsonb_build_object('torgny_contributor', pg_temp.id(6000 + n)) from generate_series(1, 25) as n;
insert into editorial.contributors (id, invited_by, removed_at, erased_at) select pg_temp.id(6000 + n), pg_temp.person('anna'), now(), now() from generate_series(1, 25) as n;
select is(jsonb_array_length(pg_temp.does('service', 'select public.access_accounts_to_delete()')), 20, 'BR3.8: and at most 20 accounts, also those that an interrupted invitation made');

select * from finish();
rollback;
