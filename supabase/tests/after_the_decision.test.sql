-- pgTAP tests for what happens after the decision (US-0201, the fifth part): e-mails about texts and their limits, taking
-- down, going on with a text that was taken down, and deleting. Ids such as BR2.4 are those of that part's rules.
-- Run with: npx supabase start && npx supabase test db supabase/tests/after_the_decision.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to pass by moving rows
-- back. No e-mail is sent: the function "mail" is played by calling what it calls.

begin;

create extension if not exists pgtap with schema extensions;

select plan(74);

-- People and helpers -----------------------------------------------------------------------------------

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('a7000000-0000-4000-8000-' || lpad(array_position(
    array['anna', 'bo', 'left', 'nobody', 'karin', 'nils', 'gone'], p_who)::text, 12, '0'))::uuid;
$$;
create function pg_temp.writer(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'a7000000', 'a7100000')::uuid;
$$;
create function pg_temp.profile(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'a7000000', 'c7000000')::uuid;
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b7000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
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

insert into auth.users (id, email, email_confirmed_at, created_at)
select pg_temp.person(who), 'after-' || who || '@example.org', now(), now()
from unnest(array['anna', 'bo', 'left', 'nobody', 'karin', 'nils', 'gone']) as who;
select editorial.add_editor('after-anna@example.org', 'Anna Efterredaktör');
select editorial.add_editor('after-bo@example.org', 'Bo Efterredaktör');
select editorial.add_editor('after-left@example.org', 'Slutat Redaktör');
select editorial.remove_editor('after-left@example.org');
select editorial.allow_admin('after-anna@example.org', true);
-- Karin gets her messages in English.
insert into editorial.contributors (id, name, email, message_language, account_id, account_made_for_torgny, invited_by, accepted_at)
select pg_temp.writer(who), name, 'after-' || who || '@example.org', case who when 'karin' then 'en' else 'sv' end, pg_temp.person(who), true,
  pg_temp.person('anna'), now()
from (values ('karin', 'Karin Kontonamn'), ('nils', 'Nils Kontonamn'), ('gone', 'Borttagen Kontonamn')) as people (who, name);
insert into editorial.terms_acceptances (contributor_id, version)
select id, (select max(version) from editorial.terms_versions) from editorial.contributors where email like 'after-%';
select pg_temp.does('anna', format('select public.editorial_save_profile(%L, %L, null, %L)', pg_temp.writer(who), pg_temp.profile(who),
  jsonb_build_object('name', 'Profil ' || who, 'slug', 'efter-' || who, 'role', 'Krönikör', 'language', 'sv', 'bio', 'En text.', 'topics', '[]'::jsonb)))
from unnest(array['karin', 'nils', 'gone']) as who;

create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select revision from editorial.articles where id = pg_temp.id(p_number);
$$;
create function pg_temp.text_revision(p_number integer) returns integer language sql as $$
  select revision from editorial.contributor_texts where id = pg_temp.id(p_number);
$$;
-- The calls about one text, with its newest version. Without a change, "save" and "edit" send what is there.
create function pg_temp.call(p_action text, p_who text, p_number integer, p_value text default null) returns text language sql as $$
  select case p_action
    when 'save' then format('select public.contributor_save(%L, %L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number), coalesce((select to_jsonb(t) from editorial.contributor_texts t where t.id = pg_temp.id(p_number)),
        jsonb_build_object('language', 'sv', 'headline', 'Byn ' || p_number, 'standfirst', 'En ingress', 'body', 'Första stycket.',
          'suggested_section', 'politik')) || coalesce(p_value, '{}')::jsonb)
    when 'submit' then format('select public.contributor_submit(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), pg_temp.text_revision(p_number))
    when 'take_back' then format('select public.contributor_take_back(%L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number))
    when 'remove' then format('select public.contributor_delete(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), pg_temp.text_revision(p_number))
    when 'opened' then format('select public.contributor_opened(%L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number))
    when 'read' then format('select public.contributor_text(%L)', pg_temp.id(p_number))
    when 'edit' then format('select public.editorial_save(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      (select to_jsonb(w) || coalesce(p_value, '{}')::jsonb from editorial.articles w where w.id = pg_temp.id(p_number)))
    when 'get' then format('select public.editorial_get(%L)', pg_temp.id(p_number))
    when 'return' then format('select public.editorial_return(%L, %L, ''Skäl'')', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'decline' then format('select public.editorial_decline(%L, %L, ''Skäl'')', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'unpublish' then format('select public.editorial_unpublish(%L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'archive' then format('select public.editorial_archive(%L, %L, null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'restore' then format('select public.editorial_restore(%L, %L, null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'delete' then format('select public.editorial_delete(%L, %L, null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    -- publish, update, schedule and reschedule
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
    v_outcomes := v_outcomes || (pg_temp.act(
      case when v_step in ('save', 'submit', 'take_back', 'remove') then p_who else 'anna' end, v_step, p_number,
      case v_step when 'schedule' then (now() + interval '3 days')::text when 'reschedule' then (now() + interval '4 days')::text end) ->> 'outcome');
  end loop;
  return array_to_string(v_outcomes, ' ');
end;
$$;
create function pg_temp.kinds(p_number integer) returns text language sql as $$
  select string_agg(kind, ' ' order by id) from editorial.review_records where text_id = pg_temp.id(p_number);
$$;
-- The e-mails about a text: + is sent, - given up, ? waits.
create function pg_temp.mails(p_number integer) returns text language sql as $$
  select string_agg(kind || case when sent_at is not null then '+' when given_up_at is not null then '-' else '?' end, ' ' order by record_id)
  from editorial.outgoing_mail where text_id = pg_temp.id(p_number);
$$;
create function pg_temp.next() returns jsonb language sql as $$
  select pg_temp.does('service', 'select public.mail_next()');
$$;
create function pg_temp.result(p_mail uuid, p_failure text) returns void language sql as $$
  select pg_temp.does('service', format('select public.mail_result(%L, %L)', p_mail, p_failure));
$$;
-- A run of the function "mail" where everything is taken by the mail service. The kinds that were sent.
create function pg_temp.run() returns text language plpgsql as $$
declare
  v_mail jsonb;
  v_sent text[] := '{}';
begin
  loop
    v_mail := pg_temp.next();
    exit when v_mail is null or cardinality(v_sent) > 50;
    perform pg_temp.result((v_mail ->> 'id')::uuid, null);
    v_sent := v_sent || (v_mail ->> 'kind');
  end loop;
  return array_to_string(v_sent, ' ');
end;
$$;
-- An e-mail that was tried some time ago, without a text.
create function pg_temp.put(p_kind text, p_who text, p_tried interval, p_state text, p_failure text default null) returns void language sql as $$
  insert into editorial.outgoing_mail (kind, contributor_id, language, recipient, headline, contributor_name, tried_at, sent_at, given_up_at, failure)
  select p_kind, pg_temp.writer(p_who), 'sv', case when p_state = 'waiting' then 'x@example.org' end, case when p_state = 'waiting' then 'x' end,
    case when p_state = 'waiting' and p_kind = 'submitted' then 'x' end, now() - p_tried, case when p_state = 'sent' then now() end,
    case when p_state = 'given_up' then now() end, p_failure;
$$;
-- Everything that a step about a text changes.
create function pg_temp.kept(p_number integer) returns jsonb language sql as $$
  select jsonb_build_array(
    (select to_jsonb(w) from editorial.articles w where w.id = pg_temp.id(p_number)),
    (select to_jsonb(p) from public.articles p where p.id = pg_temp.id(p_number)),
    (select to_jsonb(t) from editorial.contributor_texts t where t.id = pg_temp.id(p_number)),
    (select count(*) from editorial.review_records), (select count(*) from editorial.article_events),
    (select count(*) from editorial.article_removals), (select jsonb_agg(to_jsonb(m) order by m.id) from editorial.outgoing_mail m));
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
      v_tables := v_tables || (select nspname || '.' || relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.oid = v_table);
    end if;
  end loop;
  return (select string_agg(name, ' ' order by name) from unnest(v_tables) as name);
end;
$$;
create function pg_temp.stop() returns trigger language plpgsql as $$ begin raise exception 'Stopped by the test.'; end; $$;

-- Who may call what (NFR1.48, NFR1.52, NFR1.53) ------------------------------------------------------------------------

select pg_temp.steps('karin', 1, '{save,submit}');
select pg_temp.steps('gone', 2, '{save,submit}');
select pg_temp.steps('gone', 3, '{save,submit,return}');
select editorial.set_contributor_removed(pg_temp.writer('gone'));
select results_eq(
  $$ select who, string_agg(pg_temp.attempt(who, call), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'karin', 'nils', 'gone', 'left', 'anna']) with ordinality as people (who, nr)
     cross join unnest(array['select public.mail_next()', 'select public.mail_result(gen_random_uuid(), null)', 'select public.mail_waiting()'])
       with ordinality as calls (call, place)
     group by who, nr order by nr $$,
  $$ select who, '42501 42501 42501' from unnest(array['visitor', 'nobody', 'karin', 'nils', 'gone', 'left', 'anna']) as who $$,
  'NFR1.53: only the function "mail" may take e-mails'
);
select results_eq(
  $$ select who, pg_temp.outcome(who, pg_temp.call('opened', case who when 'visitor' then 'karin' else who end, 1))
     from unnest(array['visitor', 'nobody', 'anna', 'left', 'gone', 'nils', 'karin']) as who $$,
  $$ values ('visitor', '42501'), ('nobody', '42501'), ('anna', '42501'), ('left', '42501'), ('gone', '42501'), ('nils', 'not_found'), ('karin', 'done') $$,
  'NFR1.52: only the contributor can say that a text has been opened, and it does not exist for another one'
);
select is(
  pg_temp.outcome('karin', format('select public.contributor_opened(%L, %L)', pg_temp.writer('nils'), pg_temp.id(1))), '42501',
  'NFR1.52: nor from a page that was opened for somebody else'
);
select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace = 'editorial'::regnamespace and p.proname not in ('is_editor', 'may_remove_image', 'may_open_picture', 'may_add_picture')
       and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')
         or has_function_privilege('service_role', p.oid, 'execute')) $$,
  'NFR1.53: none of the functions inside can be called'
);
select results_eq(
  $$ select c.relrowsecurity, (select count(*)::integer from pg_policy where polrelid = c.oid), pg_temp.attempt('anna', 'select count(*) from editorial.outgoing_mail'),
       pg_temp.attempt('visitor', 'select count(*) from editorial.outgoing_mail')
     from pg_class c where c.oid = 'editorial.outgoing_mail'::regclass $$,
  $$ values (true, 0, '42501', '42501') $$, 'NFR1.53: nobody can read the queue itself'
);

-- Which e-mail (BR1.1 to BR1.5, BR2.1, BR2.5) ------------------------------------------------------------------------------

select results_eq(
  $$ select kind, language, recipient, headline, contributor_name, contributor_id, publish_at, article_address from editorial.outgoing_mail where text_id = pg_temp.id(1) $$,
  $$ values ('submitted', 'sv', 'torgny-magasin@auctum.se', 'Byn 1', 'Karin Kontonamn', pg_temp.writer('karin'), null::timestamptz, null::text) $$,
  'BR1.1: a submitted text gives an e-mail in Swedish to Torgny''s mailbox, whatever language the contributor has'
);
select is(pg_temp.steps('karin', 1, '{return}') || ' ' || pg_temp.mails(1), 'done submitted- returned?', 'BR1.2, BR2.5: a newer e-mail takes the place of one that waits');
select results_eq(
  $$ select language, recipient, headline, contributor_name from editorial.outgoing_mail where text_id = pg_temp.id(1) and kind = 'returned' $$,
  $$ values ('en', 'after-karin@example.org', 'Byn 1', null::text) $$, 'BR1.2: to the contributor, in their language'
);
select pg_temp.steps('karin', 4, '{save,submit,schedule,reschedule,publish,edit}');
select pg_temp.act('anna', 'edit', 4, '{"headline": "Byn fyra"}');
select results_eq(
  $$ select n, pg_temp.steps('karin', n, steps) ~ 'done|taken_back', pg_temp.mails(n)
     from (values (1, '{submit,decline}'::text[]), (4, '{update}'), (5, '{save,submit,take_back}'), (6, '{save,submit,publish,unpublish,archive,restore}'),
       (7, '{save,submit,schedule,unpublish}'), (8, '{save,submit,publish,archive}'), (9, '{save,submit,schedule,archive}')) as texts (n, steps) order by n $$,
  $$ values (1, true, 'submitted- returned- submitted- declined?'), (4, true, 'submitted- time_set- time_changed- published?'), (5, true, 'submitted-'),
       (6, true, 'submitted- published- not_published?'), (7, true, 'submitted- time_set- not_published?'), (8, true, 'submitted- published- not_published?'),
       (9, true, 'submitted- time_set- not_published?') $$,
  'BR1.1, BR1.2, BR1.4: each decision gives its e-mail. Taking back, an editor''s save, later changes, archiving what is taken down, and restoring give none'
);
select results_eq(
  $$ select m.kind, m.publish_at, m.article_address from editorial.outgoing_mail m where m.text_id = pg_temp.id(4) and editorial.mail_waits(m) $$,
  $$ values ('published', null::timestamptz, '/articles/byn-4') $$, 'BR1.3: one about a published text has the address of the article'
);
select is_empty(
  $$ select id from editorial.outgoing_mail m where not editorial.mail_waits(m) and num_nonnulls(recipient, headline, contributor_name, article_address) > 0 $$,
  'BR2.7, NFR4.18: what is finished has no name, address or headline'
);
create function pg_temp.write(p_statement text) returns text language plpgsql as $$
begin
  execute p_statement;
  raise exception using errcode = 'ZZ001', message = 'written';
exception
  when sqlstate 'ZZ001' then return 'written';
  when others then return case when sqlerrm like 'A contributor''s article cannot be changed like this%' then 'refused' else sqlstate end;
end;
$$;
select results_eq(
  $$ select pg_temp.write(statement) from unnest(array[
       format('update editorial.outgoing_mail set recipient = ''x'' where text_id = %L and kind = ''submitted''', pg_temp.id(5)),
       format('update editorial.outgoing_mail set sent_at = now() where text_id = %L', pg_temp.id(5)),
       format('update editorial.outgoing_mail set given_up_at = now() where text_id = %L and kind = ''declined''', pg_temp.id(1)),
       format('update editorial.outgoing_mail set recipient = null where text_id = %L and kind = ''declined''', pg_temp.id(1)),
       format('update editorial.outgoing_mail set given_up_at = null, recipient = ''x'', headline = ''x'', contributor_name = ''x'' where text_id = %L and kind = ''returned''', pg_temp.id(1)),
       'insert into editorial.article_removals (article_id, action, slug, headline) values (gen_random_uuid(), ''archived'', ''x'', ''x'')',
       'insert into editorial.article_removals (article_id, action, slug, headline) values (gen_random_uuid(), ''restored'', ''x'', ''x'')']) as statement $$,
  $$ values ('23514'), ('23514'), ('23514'), ('23514'), ('23514'), ('23514'), ('written') $$,
  'NFR4.18, NFR7.76: the tables refuse a finished e-mail with personal data, one that is both sent and given up, and a record without an editor'
);
-- The one about text 3 waits since before the access was removed.
select results_eq(
  $$ select pg_temp.mails(3), pg_temp.steps('gone', 2, '{return}'), pg_temp.mails(2), pg_temp.act('anna', 'get', 3) $$,
  $$ values ('submitted- returned?', 'done', 'submitted-', null::jsonb) $$, 'BR1.5: a decision about a text of somebody without access gives no e-mail'
);
select results_eq(
  $$ select pg_temp.run() ~ 'returned', pg_temp.mails(3) $$, $$ values (false, 'submitted- returned-') $$, 'BR1.5, NFR4.22: and one that waited is given up instead of sent'
);

-- One step, and the call to "mail" (BR2.1, BR2.2) -----------------------------------------------------------------------------

select pg_temp.steps('karin', 10, '{save,submit}');
create temp table before_failure as select pg_temp.kept(10) as kept;
create trigger stopped_by_test before insert on editorial.outgoing_mail for each row execute function pg_temp.stop();
select results_eq(
  $$ select action, pg_temp.outcome('anna', pg_temp.call(action, 'anna', 10)), pg_temp.kept(10) = (select kept from before_failure)
     from unnest(array['return', 'decline', 'publish']) as action $$,
  $$ values ('return', 'P0001', true), ('decline', 'P0001', true), ('publish', 'P0001', true) $$, 'BR2.1, NFR7.67: without its e-mail nothing of a decision is saved'
);
drop trigger stopped_by_test on editorial.outgoing_mail;
select is((select count(*)::integer from net.http_request_queue), 0, 'BR2.2: without an address, as on a developer''s computer, nothing is called and every decision has counted');
select editorial.set_feed_address('https://example.org/functions/v1/feed');
select is(pg_temp.steps('karin', 10, '{return}'), 'done', 'BR2.2: with an address a decision is made in the same way');
select results_eq(
  $$ select url, convert_from(body, 'UTF8')::jsonb from net.http_request_queue $$,
  $$ values ('https://example.org/functions/v1/mail', '{"action": "send"}'::jsonb) $$, 'ID R-01, NFR7.83: and has noted one call, to the function "mail" beside "feed"'
);
delete from net.http_request_queue;

-- Taking and sending (BR2.3, BR2.4, NFR7.69 to NFR7.74) ----------------------------------------------------------------------------

delete from editorial.outgoing_mail;
select pg_temp.steps('nils', 11, '{save,submit}');
create temp table taken (nr integer, mail jsonb);
insert into taken values (1, pg_temp.next());
select results_eq(
  $$ select mail - 'id', pg_temp.next() from taken where nr = 1 $$,
  $$ values (jsonb_build_object('kind', 'submitted', 'text_id', pg_temp.id(11), 'language', 'sv', 'recipient', 'torgny-magasin@auctum.se', 'headline', 'Byn 11',
       'contributor_name', 'Nils Kontonamn', 'publish_at', null, 'article_address', null), null::jsonb) $$,
  'BR2.4: an e-mail is given to one caller, with all that its words are made from'
);
select pg_temp.result((select (mail ->> 'id')::uuid from taken where nr = 1), 'http_500');
update editorial.outgoing_mail set tried_at = now() - interval '49 minutes';
insert into taken values (2, pg_temp.next());
update editorial.outgoing_mail set tried_at = now() - interval '51 minutes';
create temp table failed as select failure from editorial.outgoing_mail;
insert into taken values (3, pg_temp.next());
select results_eq(
  $$ select (select failure from failed), (select mail from taken where nr = 2), (select mail from taken where nr = 3) = (select mail from taken where nr = 1), failure
     from editorial.outgoing_mail $$,
  $$ values ('http_500', null::jsonb, true, null::text) $$, 'BR2.3, NFR7.71, NFR7.74: one that failed is given again after 50 minutes, exactly as before, and its code is cleared'
);
select pg_temp.result((select (mail ->> 'id')::uuid from taken where nr = 1), null);
select pg_temp.result((select (mail ->> 'id')::uuid from taken where nr = 1), 'http_500');
select results_eq(
  $$ select sent_at, given_up_at, failure, num_nonnulls(recipient, headline, contributor_name), pg_temp.mails(11) from editorial.outgoing_mail $$,
  $$ values (now(), null::timestamptz, null::text, 0, 'submitted+') $$, 'BR2.7: one that is sent stays sent, without personal data'
);
-- Taken back while the e-mail is being sent.
select pg_temp.steps('nils', 12, '{save,submit}');
insert into taken values (4, pg_temp.next());
select pg_temp.steps('nils', 12, '{take_back}');
select pg_temp.result((select (mail ->> 'id')::uuid from taken where nr = 4), null);
select results_eq(
  $$ select pg_temp.mails(12), sent_at from editorial.outgoing_mail where text_id = pg_temp.id(12) $$, $$ values ('submitted-', null::timestamptz) $$,
  'NFR7.69, NFR7.70: an e-mail that was given up while it was being sent stays given up, and nothing stops the decision'
);
-- The time comes while the e-mail about it waits.
select pg_temp.steps('nils', 13, '{save,submit,schedule}');
insert into taken values (5, pg_temp.next());
select pg_temp.result((select (mail ->> 'id')::uuid from taken where nr = 5), 'http_500');
update editorial.outgoing_mail set tried_at = now() - interval '1 hour', publish_at = now() where text_id = pg_temp.id(13);
update public.articles set published_at = now() where id = pg_temp.id(13);
insert into taken values (6, pg_temp.next());
select results_eq(
  $$ select nr, mail ->> 'kind', mail ->> 'article_address', mail ->> 'id' = (select mail ->> 'id' from taken where nr = 5) from taken where nr in (5, 6) order by nr $$,
  $$ values (5, 'time_set', null, true), (6, 'published', '/articles/byn-13', true) $$, 'NFR7.73: an e-mail about a time that has passed says that the text is published'
);
-- Those never tried go first, then the one that waited longest.
delete from editorial.outgoing_mail;
select pg_temp.put('returned', 'karin', interval '2 hours', 'waiting', 'http_500'), pg_temp.put('declined', 'karin', interval '3 hours', 'waiting', 'http_500');
select pg_temp.steps('nils', 12, '{submit}');
select is(pg_temp.run(), 'submitted declined returned', 'NFR9.10: one that always fails stops nobody');

-- Giving up, the alert and the jobs (BR2.3, BR2.8, BR2.9) ----------------------------------------------------------------------------------

delete from editorial.outgoing_mail;
delete from net.http_request_queue;
select pg_temp.put('returned', 'karin', interval '1 hour', 'waiting', 'http_422');
update editorial.outgoing_mail set created_at = now() - interval '2 hours';
create temp table alerts as select 1 as nr, public.mail_waiting() as waiting;
update editorial.outgoing_mail set created_at = now() - interval '2 hours 1 second';
insert into alerts values (2, public.mail_waiting());
update editorial.outgoing_mail set created_at = now() - interval '3 days';
insert into alerts values (3, public.mail_waiting());
insert into taken values (7, pg_temp.next());
select editorial.retry_mail();
insert into alerts values (4, public.mail_waiting());
select results_eq(
  $$ select nr, waiting from alerts order by nr $$, $$ values (1, false), (2, true), (3, true), (4, false) $$,
  'BR2.9: there is an alert after two hours, until the e-mail is given up'
);
select results_eq(
  $$ select (select mail from taken where nr = 7), given_up_at, failure, recipient, (select count(*)::integer from net.http_request_queue) from editorial.outgoing_mail $$,
  $$ values (null::jsonb, now(), 'http_422', null::text, 0) $$,
  'BR2.3, NFR4.18: after three days it is given up by the database itself, with its latest code, and "mail" is not asked when nothing is left'
);
select pg_temp.put('returned', 'karin', interval '51 minutes', 'waiting', 'http_500');
select editorial.retry_mail();
select is((select string_agg(url, ' ') from net.http_request_queue), 'https://example.org/functions/v1/mail', 'BR2.3: the hourly job asks "mail" when something is due');
select is(
  (select jsonb_object_agg(jobname, schedule) from cron.job where jobname in ('mail-retry', 'mail-delete')),
  '{"mail-retry": "52 * * * *", "mail-delete": "29 2 * * *"}'::jsonb, 'BR2.3, BR2.8: every hour and every night'
);
-- Both sides of 71 hours. Only an e-mail about a submitted text has a name, and only one about a published text an article address.
delete from editorial.outgoing_mail;
insert into editorial.outgoing_mail (kind, contributor_id, language, recipient, headline, contributor_name, article_address, created_at)
select kind, pg_temp.writer('karin'), 'sv', 'x@example.org', 'x', case when kind = 'submitted' then 'x' end,
  case when kind = 'published' then '/articles/x' end, now() - age
from (values ('returned', interval '71 hours' - interval '1 second'), ('submitted', interval '71 hours'), ('published', interval '71 hours')) as mail (kind, age);
create temp table before_retry as select m.kind, editorial.mail_is_due(m) as due from editorial.outgoing_mail m;
select editorial.retry_mail();
select results_eq(
  $$ select kind, b.due, m.given_up_at, num_nonnulls(m.recipient, m.headline, m.contributor_name, m.article_address)
     from editorial.outgoing_mail m join before_retry b using (kind) order by kind $$,
  $$ values ('published', false, now(), 0), ('returned', true, null, 2), ('submitted', false, now(), 0) $$,
  'NFR4.18: the hourly job gives up an e-mail that is 71 hours old and empties its address, name, headline and article address, and a younger one still waits'
);
delete from editorial.outgoing_mail;
select pg_temp.put('returned', 'karin', interval '31 days', 'sent'), pg_temp.put('declined', 'karin', interval '31 days', 'given_up'),
  pg_temp.put('published', 'karin', interval '29 days', 'sent'), pg_temp.put('time_set', 'karin', interval '29 days', 'given_up');
update editorial.outgoing_mail set sent_at = tried_at where sent_at is not null;
update editorial.outgoing_mail set given_up_at = tried_at where given_up_at is not null;
do $$
begin
  execute (select command from cron.job where jobname = 'mail-delete');
end;
$$;
select is((select string_agg(kind, ' ' order by kind) from editorial.outgoing_mail), 'published time_set', 'BR2.8: rows are deleted 30 days after they were finished');

-- The limit of 20 (BR2.6, NFR9.8, ID R-02) ------------------------------------------------------------------------------------------------------

delete from editorial.outgoing_mail;
-- 20 that count, of every sort.
select pg_temp.put('returned', 'karin', interval '23 hours', 'sent') from generate_series(1, 16);
select pg_temp.put('returned', 'karin', interval '1 minute', 'waiting');
select pg_temp.put('returned', 'karin', interval '1 minute', 'waiting', 'unreachable');
select pg_temp.put('returned', 'karin', interval '5 hours', 'given_up');
select pg_temp.put('returned', 'karin', interval '5 hours', 'given_up', 'unreachable');
-- And some that don't: refused, never tried, and more than a day old.
select pg_temp.put('returned', 'karin', interval '1 minute', 'waiting', 'http_500'), pg_temp.put('returned', 'karin', interval '1 hour', 'given_up', 'http_422'),
  pg_temp.put('returned', 'karin', null, 'given_up'), pg_temp.put('returned', 'karin', interval '25 hours', 'sent');
select pg_temp.steps('karin', 14, '{save,submit,return}');
create temp table limits as select 1 as nr, pg_temp.next() ->> 'kind' as kind, public.mail_waiting() as waiting, pg_temp.mails(14) as mails;
update editorial.outgoing_mail set tried_at = now() - interval '24 hours'
where id = (select id from editorial.outgoing_mail where tried_at = now() - interval '23 hours' limit 1);
insert into limits values (2, pg_temp.next() ->> 'kind', null, null);
select results_eq(
  $$ select nr, kind, mails from limits order by nr $$, $$ values (1, null, 'submitted- returned?'), (2, 'returned', null) $$,
  'BR2.6, NFR9.8: the 21st waits until there is room. Sent, on their way and without an answer count, and refused ones do not'
);
delete from editorial.outgoing_mail;
select pg_temp.put('returned', 'karin', interval '2 hours', 'sent') from generate_series(1, 19);
select pg_temp.put('declined', 'karin', interval '51 minutes', 'waiting', 'unreachable');
select is(pg_temp.next() ->> 'kind', 'declined', 'ID R-02: one that got no answer does not count itself, and is tried again');
select pg_temp.steps('karin', 14, '{submit,return}');
select is(pg_temp.next(), null, 'BR2.6: but it counts for the others');
select results_eq(
  $$ select pg_temp.next() is null, pg_temp.outcome('service', 'select public.contact_save(''tip'', ''Efter gränsen'', null, null, ''sv'')'),
       pg_temp.outcome('service', format('select public.access_forgot(''after-karin@example.org'', ''sv'', %L)', encode(sha256('after'::bytea), 'hex'))) $$,
  $$ values (true, 'saved', 'send') $$, 'NFR9.9: when no more e-mails about texts are sent, the contact form and new passwords are as before'
);
insert into editorial.code_mails (purpose) select unnest(array['invitation', 'password']) from generate_series(1, 20);
insert into editorial.contact_messages (reason, message, language) select 'tip', 'Meddelande ' || n, 'sv' from generate_series(1, 50) as n;
update editorial.outgoing_mail set tried_at = now() - interval '24 hours' where id = (select id from editorial.outgoing_mail where sent_at is not null limit 1);
select results_eq(
  $$ select pg_temp.next() ->> 'kind', pg_temp.outcome('service', 'select public.contact_save(''tip'', ''Efter gränsen'', null, null, ''sv'')'),
       pg_temp.outcome('service', format('select public.access_forgot(''after-karin@example.org'', ''sv'', %L)', encode(sha256('after'::bytea), 'hex'))) $$,
  $$ values ('returned', 'limit', 'limit') $$, 'NFR9.9: and when their limits are reached, e-mails about texts are still sent'
);
delete from editorial.code_mails;
delete from editorial.contact_messages;

-- The two limits for submitted texts -----------------------------------------------------------------------------------------------------------------

delete from editorial.outgoing_mail;
select pg_temp.steps('karin', n, '{save,submit}') from generate_series(21, 24) as n;
select pg_temp.steps('nils', 25, '{save,submit}');
update editorial.outgoing_mail m set created_at = now() - make_interval(mins => 30 - n) from generate_series(21, 25) as n where m.text_id = pg_temp.id(n);
select results_eq(
  $$ select pg_temp.run(), (select string_agg(pg_temp.mails(n), ' ' order by n) from generate_series(21, 25) as n) $$,
  $$ values ('submitted submitted submitted submitted', 'submitted+ submitted+ submitted+ submitted- submitted+') $$,
  'Three for each contributor: the fourth from one person is left out, and another person''s is sent'
);
select results_eq(
  $$ select m.failure, m.tried_at, public.mail_waiting(), (select state from editorial.contributor_texts t where t.id = m.text_id),
       (select count(*)::integer from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_waiting()') -> 'texts') as text where text ->> 'id' = m.text_id::text)
     from editorial.outgoing_mail m where m.text_id = pg_temp.id(24) $$,
  $$ values ('person_limit', null::timestamptz, false, 'waiting', 1) $$, 'Its code says why, it raises no alert, and the text is in Inkommet as usual'
);
select pg_temp.steps('karin', 21, '{return}');
select is(pg_temp.run(), 'returned', 'The limit is for submitted texts only: the same person gets the e-mail about a decision');
update editorial.outgoing_mail set tried_at = now() - interval '24 hours' where tried_at is not null;
select pg_temp.steps('karin', 21, '{submit}');
select is(pg_temp.run(), 'submitted', 'After 24 hours there is room for the person again');

delete from editorial.outgoing_mail;
select pg_temp.put('submitted', 'gone', interval '2 hours', 'sent') from generate_series(1, 9);
select pg_temp.steps('karin', 26, '{save,submit}');
select pg_temp.steps('nils', 27, '{save,submit}');
update editorial.outgoing_mail set created_at = now() - interval '1 minute' where text_id = pg_temp.id(26);
select pg_temp.steps('karin', 22, '{return}');
select results_eq(
  $$ select pg_temp.run(), pg_temp.mails(26), pg_temp.mails(27), pg_temp.mails(22) $$, $$ values ('submitted returned', 'submitted+', 'submitted?', 'returned+') $$,
  'Ten for all submitted texts: the eleventh waits, and an e-mail about a decision is still sent'
);
update editorial.outgoing_mail set tried_at = now() - interval '24 hours' where id = (
  select id from editorial.outgoing_mail where contributor_id = pg_temp.writer('gone') limit 1);
select is(pg_temp.run() || ' ' || pg_temp.mails(27), 'submitted submitted+', 'It is sent when there is room');
delete from editorial.outgoing_mail;
select pg_temp.put('submitted', 'gone', interval '2 hours', 'sent') from generate_series(1, 10);
select pg_temp.put('returned', 'gone', interval '2 hours', 'sent') from generate_series(1, 9);
select pg_temp.steps('karin', n, '{return}') from unnest(array[23, 24]) as n;
select is(pg_temp.run(), 'returned', 'All limits are inside the 20: ten submitted ones leave ten for decisions');

-- One person who submits, takes back and deletes over and over (ND R-01).
delete from editorial.outgoing_mail;
create temp table over_and_over as
select n, pg_temp.steps('karin', 100 + n, '{save,submit}') as submitted, pg_temp.run() as sent, pg_temp.steps('karin', 100 + n, '{take_back,remove}') as deleted
from generate_series(1, 10) as n;
select pg_temp.steps('nils', 28, '{save,submit}');
select results_eq(
  $$ select count(*)::integer, count(*) filter (where submitted = 'saved submitted' and deleted = 'taken_back deleted')::integer, count(*) filter (where sent = 'submitted')::integer,
       pg_temp.run() from over_and_over $$,
  $$ values (10, 10, 3, 'submitted') $$, 'Submitting, taking back and deleting ten times gives three e-mails, and another person''s is still sent'
);
select results_eq(
  $$ select count(*)::integer, count(text_id)::integer, count(record_id)::integer, bool_and(contributor_id = pg_temp.writer('karin')), bool_or(editorial.mail_waits(m)),
       sum(num_nonnulls(recipient, headline, contributor_name))::integer
     from editorial.outgoing_mail m where m.contributor_id = pg_temp.writer('karin') $$,
  $$ values (10, 0, 0, true, false, 0) $$, 'BR2.8, ND R-01: the rows of deleted texts stay, with whose they were and nothing else about them'
);
delete from editorial.outgoing_mail;

-- Taking down (BR3.1 to BR3.7) ----------------------------------------------------------------------------------------------------------------------------

create function pg_temp.lists(p_number integer) returns jsonb language sql as $$
  select article from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_list()')) as article where article ->> 'id' = pg_temp.id(p_number)::text;
$$;
create function pg_temp.readers_see(p_number integer) returns text language sql as $$
  select pg_temp.attempt('visitor', format('select count(*) from public.articles where id = %L', pg_temp.id(p_number)))
    || (select ' ' || count(*) from pg_temp.does('visitor', 'select jsonb_agg(to_jsonb(f)) from public.articles_for_reader(''sv'') as f') as found
        where found::text ~ pg_temp.id(p_number)::text);
$$;
select pg_temp.steps('karin', 31, '{save,submit,publish}');
select pg_temp.act('anna', 'edit', 31, '{"headline": "Inte publicerad", "topic": "Ny", "slug": "byn-31"}');
create temp table readers as select pg_temp.readers_see(31) as before;
-- Published before there was a column for the first time, as an older article.
update editorial.articles set first_published_at = null where id = pg_temp.id(31);
select results_eq(
  $$ select answer ->> 'outcome', answer ->> 'was_public', answer #>> '{article,headline}', answer #>> '{article,topic}', answer #>> '{article,submission,contributor_state}',
       answer #>> '{article,submission,once_public}' from pg_temp.act('anna', 'unpublish', 31) as answer $$,
  $$ values ('done', 'true', 'Byn 31', null, 'unchanged', 'true') $$, 'BR3.1, BR3.4: a public text is taken down as it was public, and changes that never were go'
);
select results_eq(
  $$ select (select before from readers), pg_temp.readers_see(31), w.held_by, w.first_published_at, pg_temp.kinds(31), pg_temp.mails(31)
     from editorial.articles w where w.id = pg_temp.id(31) $$,
  $$ values ('answered 1 1', 'answered 0 0', 'editors', now(), 'submitted accepted taken_down', 'submitted- published- not_published?') $$,
  'BR3.1, NFR2.13, NFR1.45: readers have nothing of it, and the first time of publication is filled in'
);
select results_eq(
  $$ select answer ->> 'state', answer #>> '{content,headline}', answer ->> 'taken_down_at' = to_jsonb(now()) #>> '{}', answer ->> 'take_down_unseen', answer #>> '{record,kind}',
       answer #>> '{record,publish_at}' = to_jsonb(now()) #>> '{}', answer ->> 'once_public', answer ->> 'changed_by_editor'
     from pg_temp.act('karin', 'read', 31) as answer $$,
  $$ values ('draft', 'Byn 31', true, 'true', 'taken_down', true, 'true', 'false') $$, 'BR3.6: the contributor has it as a draft, with the message'
);
create temp table seen as select revision, saved_at from editorial.contributor_texts where id = pg_temp.id(31);
create temp table opening as select pg_temp.act('karin', 'opened', 31) as answer;
select results_eq(
  $$ select (select o.answer ->> 'outcome' from opening o), answer ->> 'take_down_unseen', (answer ->> 'revision')::integer = (select revision from seen),
       (answer ->> 'saved_at')::timestamptz = (select saved_at from seen), answer ->> 'taken_down_at' is not null
     from pg_temp.act('karin', 'read', 31) as answer $$,
  $$ values ('done', 'false', true, true, true) $$, 'BR3.6, NFR1.52: opening the text takes the message away and changes nothing else'
);
-- Two editors.
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{record,kind}', answer #>> '{record,by}', answer ->> 'contributor_state'
     from (values (1, pg_temp.does('bo', format('select public.editorial_unpublish(%L, 2)', pg_temp.id(31)))), (2, pg_temp.act('bo', 'unpublish', 31))) as answers (nr, answer) order by nr $$,
  $$ values ('conflict', 'taken_down', 'Anna Efterredaktör', null), ('state_changed', 'taken_down', 'Anna Efterredaktör', 'unchanged') $$,
  'NFR7.87: a second editor is told what was done and by whom'
);
-- A time that has not come. It is the only text of Nils that is accepted, but for one that is public.
select pg_temp.act('anna', 'unpublish', 13);
update public.contributors set visible_from = null where id = pg_temp.profile('nils');
select pg_temp.steps('nils', 32, '{save,submit,schedule}');
create temp table profile_time as select visible_from as planned from public.contributors where id = pg_temp.profile('nils');
create temp table cancelling as select 32 as n, pg_temp.act('anna', 'unpublish', 32) as answer;
select results_eq(
  $$ select answer ->> 'outcome', answer ->> 'was_public', pg_temp.kinds(32), (select first_published_at from editorial.articles where id = pg_temp.id(32)),
       (select planned = now() + interval '3 days' from profile_time), (select visible_from from public.contributors where id = pg_temp.profile('nils')),
       pg_temp.act('nils', 'read', 32) #>> '{record,publish_at}' = to_jsonb(now() + interval '3 days') #>> '{}', pg_temp.act('nils', 'read', 32) ->> 'once_public'
     from cancelling where n = 32 $$,
  $$ values ('done', 'false', 'submitted accepted time_cancelled', null::timestamptz, true, null::timestamptz, true, 'false') $$,
  'BR3.2: a text whose time is taken away has never been public, and the profile is hidden again'
);
-- The time passes after the call has begun: now() stands still, and the clock does not.
select pg_temp.steps('nils', 33, '{save,submit,schedule}');
update public.articles set published_at = now() + interval '1 microsecond' where id = pg_temp.id(33);
insert into cancelling values (33, pg_temp.act('anna', 'unpublish', 33));
select results_eq(
  $$ select answer ->> 'was_public', pg_temp.kinds(33), (select first_published_at = now() + interval '1 microsecond' from editorial.articles where id = pg_temp.id(33))
     from cancelling where n = 33 $$,
  $$ values ('true', 'submitted accepted taken_down', true) $$, 'BR3.3: what counts is whether the time had passed when the change was made'
);
-- Without access.
update editorial.contributors set removed_at = null where id = pg_temp.writer('gone');
select pg_temp.steps('gone', 34, '{save,submit,publish}');
select editorial.set_contributor_removed(pg_temp.writer('gone'));
delete from editorial.outgoing_mail;
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{article,submission,contributor_state}', answer #>> '{article,submission,has_access}', pg_temp.lists(34) ->> 'contributor_state', pg_temp.mails(34),
       pg_temp.outcome('anna', pg_temp.call('edit', 'anna', 34, '{"headline": "Kan ändras"}'))
     from pg_temp.act('anna', 'unpublish', 34) as answer $$,
  $$ values ('done', null, 'false', null, null, 'saved') $$, 'BR3.7: without access it is an ordinary draft, without a label or an e-mail'
);
-- Archiving.
create temp table archiving as select pg_temp.steps('karin', 35, '{save,submit,publish,archive}') as outcomes;
select results_eq(
  $$ select (select outcomes from archiving), pg_temp.kinds(35), (select archived_at is not null and held_by = 'editors' from editorial.articles where id = pg_temp.id(35)), pg_temp.readers_see(35),
       pg_temp.steps('karin', 31, '{archive}'), pg_temp.kinds(31), pg_temp.outcome('anna', pg_temp.call('archive', 'anna', 26)) $$,
  $$ values ('saved submitted done done', 'submitted accepted taken_down', true, 'answered 0 0', 'done', 'submitted accepted taken_down', 'state_changed') $$,
  'BR3.1, BR3.5: archiving takes a text down too. One that is down already gets no new record, and one that waits cannot be archived'
);
-- When the last step fails, nothing is done (NFR7.75).
select pg_temp.steps('karin', 36, '{save,submit,publish}');
create temp table before_taking_down as select pg_temp.kept(36) as kept;
create trigger stopped_by_test before insert on editorial.outgoing_mail for each row execute function pg_temp.stop();
select results_eq(
  $$ select action, pg_temp.outcome('anna', pg_temp.call(action, 'anna', 36)), pg_temp.kept(36) = (select kept from before_taking_down) from unnest(array['unpublish', 'archive']) as action $$,
  $$ values ('unpublish', 'P0001', true), ('archive', 'P0001', true) $$, 'NFR7.75: taking down is done as a whole or not at all'
);
drop trigger stopped_by_test on editorial.outgoing_mail;
-- Public, taken down, a new time, and that one taken away (FD R-06).
select results_eq(
  $$ select pg_temp.steps('karin', 36, '{unpublish,schedule,unpublish}'), pg_temp.kinds(36), pg_temp.act('karin', 'read', 36) ->> 'once_public',
       pg_temp.outcome('karin', pg_temp.call('remove', 'karin', 36)) $$,
  $$ values ('done done done', 'submitted accepted taken_down accepted time_cancelled', 'true', 'once_public') $$,
  'NFR7.77, BR4.1: what has once been public stays so, whatever time is taken away later'
);

-- Going on (BR4.1 to BR4.8) ---------------------------------------------------------------------------------------------------------------------------------

create temp table before_edit as select pg_temp.text_revision(36) as revision;
create temp table editing as select 1 as nr, pg_temp.act('anna', 'edit', 36, '{"format": "interview"}') ->> 'outcome' as outcome, pg_temp.text_revision(36) as revision;
insert into editing values (2, pg_temp.act('anna', 'edit', 36, '{"headline": "Redaktionens rubrik"}') ->> 'outcome', pg_temp.text_revision(36));
select results_eq(
  $$ select outcome, e.revision - before_edit.revision, pg_temp.outcome('karin', format('select public.contributor_save(%L, %L, %s, ''{"language": "sv", "headline": "Min"}'')',
       pg_temp.writer('karin'), pg_temp.id(36), before_edit.revision))
     from editing e, before_edit order by nr $$,
  $$ values ('saved', 0, 'conflict'), ('saved', 1, 'conflict') $$, 'BR4.2: an editor''s save reaches the draft as a new version, if it changes something of the contributor''s'
);
select results_eq(
  $$ select answer #>> '{content,headline}', answer ->> 'changed_by_editor' from pg_temp.act('karin', 'read', 36) as answer $$, $$ values ('Redaktionens rubrik', 'true') $$,
  'BR4.2: and says that it is the editor''s'
);
create temp table taking_over as select pg_temp.act('anna', 'edit', 36, '{"origin": "editorial", "contributor_id": null}') ->> 'outcome' as outcome;
select results_eq(
  $$ select (select outcome from taking_over), w.origin::text, w.contributor_id = pg_temp.profile('karin'),
       pg_temp.outcome('anna', pg_temp.call('return', 'anna', 36)), pg_temp.outcome('anna', pg_temp.call('decline', 'anna', 36))
     from editorial.articles w where w.id = pg_temp.id(36) $$,
  $$ values ('saved', 'contributor', true, 'state_changed', 'state_changed') $$,
  'BR4.1, NFR1.50: editors can change neither whose it is nor its label, and not return or decline it'
);
create temp table same_again as select pg_temp.act('karin', 'save', 31) ->> 'outcome' as outcome;
select results_eq(
  $$ select (select outcome from same_again), held_by, archived_at is not null from editorial.articles where id = pg_temp.id(31) $$, $$ values ('saved', 'editors', true) $$,
  'BR4.3: a save that changes nothing closes nothing'
);
select pg_temp.act('karin', 'save', 31, '{"standfirst": "Hemligingress", "body": "Hemligbrodtext."}');
select results_eq(
  $$ select w.held_by, w.archived_at, (select string_agg(action || ' ' || coalesce(actor::text, 'nobody'), ', ' order by id) from editorial.article_removals where article_id = w.id)
     from editorial.articles w where w.id = pg_temp.id(31) $$,
  $$ select 'contributor', null::timestamptz, format('archived %s, restored nobody', pg_temp.person('anna')) $$,
  'BR4.3, BR4.4, NFR7.76: the first change gives the text to the contributor and takes it out of the archive, recorded without an editor'
);
create temp table closed as
select f.name, pg_temp.attempt('anna', 'select public.' || replace(replace(f.call, '$A', quote_literal(pg_temp.id(31))), '$R', pg_temp.revision(31)::text)) as answer
from (values
  ('get', 'editorial_get($A)'), ('versions', 'editorial_versions($A)'), ('translation', 'editorial_translation($A)'), ('records', 'editorial_records($A)'),
  ('save', 'editorial_save($A, $R, ''{"headline": "Ny", "slug": "ny", "language": "sv", "body": "Text"}'')'), ('publish', 'editorial_publish($A, $R, ''publish'', null)'),
  ('schedule', 'editorial_publish($A, $R, ''schedule'', now() + interval ''1 day'')'), ('discard', 'editorial_discard($A, $R)'), ('unpublish', 'editorial_unpublish($A, $R)'),
  ('archive', 'editorial_archive($A, $R, null)'), ('restore', 'editorial_restore($A, $R, null)'), ('delete', 'editorial_delete($A, $R, null)'),
  ('return', 'editorial_return($A, $R, ''x'')'), ('decline', 'editorial_decline($A, $R, ''x'')'), ('report', 'editorial_add_report($A, ''Fel'', ''2026-12-01'')'),
  ('correction', 'editorial_publish_correction($A, ''Ord'', ''Fel'', null)'), ('mark', format('editorial_set_translation($A, %L, ''reviewed'')', pg_temp.id(36))),
  ('unmark', 'editorial_remove_translation($A)'), ('link', 'editorial_link_analysis($A, gen_random_uuid(), true)'),
  ('withdrawal', 'editorial_handle_withdrawal($A, gen_random_uuid())'), ('review', 'editorial_review_draft($A, ''x'')'), ('list', 'editorial_list()')
) as f (name, call);
select results_eq(
  $$ select name from closed where answer !~ '"outcome": "state_changed"' and name not in ('records', 'list') order by name $$,
  $$ values ('get'), ('translation'), ('versions') $$,
  'BR4.3, NFR1.49: no function for editors gives or changes a text that the contributor works with'
);
select is_empty($$ select name from closed where answer ~* 'hemlig' $$, 'BR4.8, NFR1.49: nor says anything of what is in it');
select results_eq(
  $$ select answer ->> 'headline', answer ->> 'contributor_name', answer ->> 'state', answer ->> 'contributor_state', jsonb_array_length(answer -> 'records'),
       (select substr(c.answer, 10)::jsonb ->> 'contributor_state' from closed c where name = 'publish'), pg_temp.lists(31) ->> 'headline', pg_temp.lists(31) ->> 'state'
     from pg_temp.does('anna', format('select public.editorial_records(%L)', pg_temp.id(31))) as answer $$,
  $$ values ('Byn 31', 'Karin Kontonamn', 'draft', 'working', 3, 'working', 'Byn 31', 'draft') $$, 'BR4.7, BR4.8: they get the headline they last had, who has it and what was decided'
);
-- Again, by the contributor and by an editor (BR4.1, BR4.6).
create temp table once_more as select 31 as n, pg_temp.steps('karin', 31, '{submit,publish}') as outcomes;
insert into once_more values (35, pg_temp.steps('karin', 35, '{submit}'));
select results_eq(
  $$ select (select outcomes from once_more where n = 31), w.slug, w.first_published_at, pg_temp.kinds(31), pg_temp.readers_see(31) from editorial.articles w where w.id = pg_temp.id(31) $$,
  $$ values ('submitted done', 'byn-31', now(), 'submitted accepted taken_down submitted accepted', 'answered 1 1') $$, 'BR4.6: a text that is published again has the address it had'
);
select results_eq(
  $$ select (select outcomes from once_more where n = 35), w.archived_at, w.held_by, (select count(*)::integer from editorial.article_removals where article_id = w.id and action = 'restored' and actor is null)
     from editorial.articles w where w.id = pg_temp.id(35) $$,
  $$ values ('submitted', null::timestamptz, 'editors', 1) $$, 'BR4.4: an archived text can be submitted without a change, and is then not in the archive'
);
select results_eq(
  $$ select pg_temp.steps('nils', 33, '{publish}'), pg_temp.kinds(33), pg_temp.mails(33), pg_temp.act('nils', 'read', 33) ->> 'take_down_unseen',
       pg_temp.outcome('nils', pg_temp.call('save', 'nils', 33, '{"headline": "Sent"}')) $$,
  $$ values ('done', 'submitted accepted taken_down accepted', 'published?', 'false', 'state_changed') $$,
  'BR4.1: an editor can publish it again as it was. It is accepted again, and the message is gone'
);
select pg_temp.steps('karin', 37, '{save,submit,publish,unpublish}'), pg_temp.act('karin', 'save', 37, '{"headline": "Min egen"}');
select pg_temp.steps('karin', 38, '{save,submit,publish,unpublish,submit,return}'), pg_temp.steps('karin', 39, '{save,submit,publish,unpublish,submit,decline}');
select results_eq(
  $$ select n, pg_temp.lists(n) ->> 'contributor_state', pg_temp.lists(n) ->> 'headline' from unnest(array[36, 37, 38, 39, 35, 31, 1]) as n $$,
  $$ values (36, 'unchanged', 'Redaktionens rubrik'), (37, 'working', 'Byn 37'), (38, 'returned', 'Byn 38'), (39, 'declined', 'Byn 39'), (35, 'waiting', 'Byn 35'), (31, null, 'Byn 31'), (1, null, null) $$,
  'BR4.7: a text that was accepted once stays in the list, with who has it. One that never was is not there'
);
select is(pg_temp.act('karin', 'read', 39) ->> 'delete_on', null, 'BR5.4: a declined text that has been public is not deleted');

-- Deleting (BR5.1 to BR5.3) ------------------------------------------------------------------------------------------------------------------------------------

create function pg_temp.image(p_number integer) returns text language sql as $$
  select 'd7000000-0000-4000-8000-' || lpad(p_number::text, 12, '0') || '.jpg';
$$;
create function pg_temp.image_address(p_number integer) returns text language sql as $$
  select 'https://x.supabase.co/storage/v1/object/public/images/' || pg_temp.image(p_number);
$$;
select pg_temp.act('karin', 'save', 41, '{"headline": "Kvasterord i rubriken", "body": "Kvasterord."}');
select pg_temp.act('karin', 'submit', 41);
select pg_temp.act('anna', 'edit', 41, jsonb_build_object('lead_image_url', pg_temp.image_address(1), 'lead_image_alt', 'Kvasterord')::text);
select pg_temp.steps('karin', 41, '{publish,archive}');
-- With a change that was never submitted, which a person can only do after the last part (FD R-07).
update editorial.contributor_texts set body = 'Kvasterord som inte har skickats in.' where id = pg_temp.id(41);
create temp table deleting as select 1 as nr, pg_temp.outcome('bo', pg_temp.call('delete', 'bo', 41)) as answer, pg_temp.holding('kvasterord') as holding;
insert into deleting values (2, pg_temp.act('anna', 'delete', 41)::text, pg_temp.holding('kvasterord'));
insert into deleting values (3, pg_temp.outcome('karin', format('select public.contributor_save(%L, %L, 9, ''{"headline": "Kvar"}'')', pg_temp.writer('karin'), pg_temp.id(41))),
  (select string_agg(distinct kind || ' ' || (text_id is null), ', ') from editorial.outgoing_mail where contributor_id = pg_temp.writer('karin') and text_id is null));
select results_eq(
  $$ select answer, holding from deleting order by nr $$,
  $$ values ('not_allowed', 'editorial.article_events editorial.article_removals editorial.articles editorial.contributor_texts editorial.outgoing_mail editorial.review_records public.articles'),
       (jsonb_build_object('outcome', 'done', 'images', jsonb_build_array(pg_temp.image(1)))::text, 'editorial.article_removals editorial.deleted_slugs'),
       ('not_found', 'not_published true, published true, submitted true') $$,
  'BR5.1, NFR4.20: an administrator deletes everything about a text, and its words are left in two places only'
);
-- The contributor deletes one that has never been public, although it is in the editors' archive (BR5.2).
select pg_temp.act('karin', 'save', 42, '{"headline": "Kvasterdag i rubriken"}');
select pg_temp.act('karin', 'submit', 42);
select pg_temp.act('anna', 'edit', 42, jsonb_build_object('lead_image_url', pg_temp.image_address(2), 'lead_image_alt', 'x', 'body',
  format(E'Text.\n\n![Vår](%s)', pg_temp.image_address(3)))::text);
insert into public.ads (sponsor_name, headline, link_url, image_url) values ('x', 'x', 'https://example.org', pg_temp.image_address(3));
select pg_temp.steps('karin', 42, '{schedule,unpublish,archive}');
select results_eq(
  $$ select pg_temp.act('karin', 'remove', 42) ->> 'outcome', pg_temp.outcome('anna', format('select public.editorial_restore(%L, 9, null)', pg_temp.id(42))) $$,
  $$ values ('deleted', 'not_found') $$, 'BR5.2: a contributor deletes a text whose time was taken away, and it is gone for the editors'
);
select results_eq(
  $$ select pg_temp.holding('kvasterdag'), (select string_agg(name || ' ' || coalesce(requested_by::text, 'nobody'), ', ') from editorial.image_deletions where article_id = pg_temp.id(42)) $$,
  $$ values (null::text, pg_temp.image(2) || ' nobody') $$, 'BR5.3, NFR4.20: nothing is left of it, and the editors'' picture that nothing else uses is to be deleted'
);

-- The second look, in each of the six places, and a file that is gone (BR5.3, ID R-03).
delete from editorial.image_deletions;
insert into editorial.image_deletions (name, article_id, requested_at)
select pg_temp.image(n), pg_temp.id(42), now() - case when n = 19 then interval '59 minutes' else interval '61 minutes' end from generate_series(11, 19) as n;
insert into storage.objects (bucket_id, name) select 'images', pg_temp.image(n) from generate_series(11, 19) as n where n <> 18;
select pg_temp.does('anna', format('select public.editorial_save(%L, null, %L)', pg_temp.id(50),
  jsonb_build_object('headline', 'Vår egen', 'slug', 'efter-var-egen', 'body', 'Text ' || pg_temp.image_address(11), 'language', 'sv', 'sections', '["politik"]'::jsonb)));
insert into public.articles (id, slug, language, headline, body, status, contributor_id)
values (pg_temp.id(51), 'efter-publik', 'sv', 'x', 'Text ' || pg_temp.image_address(12), 'draft', pg_temp.profile('nils'));
insert into editorial.article_events (article_id, action, actor, content)
values (pg_temp.id(50), 'published', pg_temp.person('anna'), jsonb_build_object('body', pg_temp.image_address(13)));
update editorial.contributor_texts set body = 'Text ' || pg_temp.image_address(14) where id = pg_temp.id(37);
update public.contributors set portrait_url = pg_temp.image_address(15), portrait_alt = 'x' where id = pg_temp.profile('karin');
insert into public.ads (sponsor_name, headline, link_url, image_url) values ('x', 'x', 'https://example.org', pg_temp.image_address(16));
create temp table cleaning as select pg_temp.does('service', 'select public.pictures_to_delete()') as answer;
select results_eq(
  $$ select answer -> 'images', (answer -> 'names')::text ~ 'd7000000', (select string_agg(name, ' ' order by name) from editorial.image_deletions) from cleaning $$,
  $$ values (jsonb_build_array(pg_temp.image(17)), false, pg_temp.image(17) || ' ' || pg_temp.image(19)) $$,
  'BR5.3, NFR4.21: only a file that is used nowhere is given, in a field of its own. It stays on the list until it is gone'
);

-- The guard, with direct writes (NFR1.51) ----------------------------------------------------------------------------------------------------------------------
-- "refused" is said by the guard for contributors' articles. 22023 comes from the older one for archived articles, which looks first.

select pg_temp.steps('karin', 43, '{save,submit,publish,archive}');
select results_eq(
  $$ select name, pg_temp.write(replace(replace(statement, '$A', quote_literal(pg_temp.id(n))), '$EVERYTHING', format('delete from editorial.article_events where article_id = %1$L;
       delete from public.articles where id = %1$L; delete from editorial.review_records where text_id = %1$L; delete from editorial.articles where id = %1$L', pg_temp.id(n))))
     from (values (1, 'archiving what the contributor has', 37, 'update editorial.articles set archived_at = now() where id = $A'),
       (2, 'publishing what the contributor has', 37, 'update public.articles set status = ''published'', published_at = now() where id = $A'),
       (3, 'giving away what is archived', 43, 'update editorial.articles set held_by = ''contributor'' where id = $A'),
       (4, 'out of the archive and away', 43, 'update editorial.articles set held_by = ''contributor'', archived_at = null where id = $A'),
       (5, 'deleting what was public', 36, '$EVERYTHING'), (6, 'deleting what was public and is archived', 43, '$EVERYTHING'), (7, 'deleting what the contributor has', 37, '$EVERYTHING')
     ) as writes (nr, name, n, statement) order by nr $$,
  $$ values ('archiving what the contributor has', 'refused'), ('publishing what the contributor has', 'refused'), ('giving away what is archived', '22023'),
       ('out of the archive and away', 'written'), ('deleting what was public', 'written'), ('deleting what was public and is archived', 'written'),
       ('deleting what the contributor has', 'written') $$, 'NFR1.51: the guard lets through exactly what the steps need'
);

-- Many articles (NFR7.84) ------------------------------------------------------------------------------------------------------------------------------------------

insert into editorial.contributor_texts (id, contributor_id, language, headline, state)
select pg_temp.id(1000 + n), pg_temp.writer('nils'), 'sv', 'Text ' || n, (array['draft', 'waiting', 'returned', 'accepted'])[1 + n % 4] from generate_series(1, 500) as n;
insert into editorial.articles (id, slug, language, headline, origin, from_contributor, held_by, accepted_at)
select pg_temp.id(1000 + n), 'manga-efter-' || n, 'sv', 'Text ' || n, 'contributor', pg_temp.writer('nils'), case when n % 4 = 2 then 'contributor' else 'editors' end, now()
from generate_series(1, 500) as n;
insert into editorial.articles (id, slug, language, headline) select pg_temp.id(2000 + n), 'egna-efter-' || n, 'sv', 'Egen ' || n from generate_series(1, 500) as n;
create temp table timing as select clock_timestamp() as start;
create temp table listed as select jsonb_array_length(pg_temp.does('anna', 'select public.editorial_list()')) as articles;
select results_eq(
  $$ select articles >= 1000, clock_timestamp() - start < interval '1 second' from listed, timing $$, $$ values (true, true) $$,
  'NFR7.84: a list of 1,000 articles, half of them from contributors, answers within a second'
);

select * from finish();
rollback;
