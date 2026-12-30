-- pgTAP tests for the messages from the contact form (US-1013). Ids such as FR3.4 are those of that
-- work's requirements. The people are invented.
-- Run in CI on a pull request (supabase test db): there is no Docker on the developer's machine.
-- Everything runs in one transaction that is rolled back, where now() stands still. Nothing is sent.

begin;

create extension if not exists pgtap with schema extensions;

select plan(31);

create function pg_temp.become(p_role text) returns void language sql as $$
  select
    set_config('request.jwt.claims', json_build_object('role', p_role)::text, true),
    set_config('role', p_role, true);
$$;
-- A message that was received, and last tried, so long ago.
create function pg_temp.put(p_message text, p_received interval, p_tried interval, p_sent boolean default false)
returns void language sql as $$
  insert into editorial.contact_messages (reason, message, language, received_at, tried_at, sent_at)
  values ('question', p_message, 'sv', now() - p_received, now() - p_tried, case when p_sent then now() end);
$$;

-- Who may do what (NFR1) --------------------------------------------------------------------------------

select is_empty(
  $$ select r.name from unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where has_table_privilege(r.name, 'editorial.contact_messages', 'select, insert, update, delete') $$,
  'NFR1: no role can reach the messages'
);
select is(
  (select count(*)::integer from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and p.proname in ('contact_save', 'contact_due', 'contact_result', 'contact_waiting')
     and p.prosecdef and p.proconfig @> array['search_path=""']
     and has_function_privilege('service_role', p.oid, 'execute')
     and not has_function_privilege('anon', p.oid, 'execute')
     and not has_function_privilege('authenticated', p.oid, 'execute')),
  4,
  'NFR1: only the server may run the four functions, which have a fixed search path'
);
select is_empty(
  $$ select p.proname from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where p.pronamespace = 'editorial'::regnamespace
       and p.proname in ('contact_json', 'contact_is_due', 'start_contact_retry')
       and has_function_privilege(r.name, p.oid, 'execute') $$,
  'NFR1: and nobody the helpers'
);
select pg_temp.become('anon');
select throws_ok(
  $$ select public.contact_save('tip', 'Hej', null, null, 'sv') $$, '42501', null,
  'NFR1: the site''s public key cannot save a message past the function'
);
select pg_temp.become('authenticated');
select throws_ok($$ select public.contact_due() $$, '42501', null, 'NFR1: a signed-in person cannot read any');

-- Saving, and the same message again (FR2.4, FR3.3) -------------------------------------------------------

select pg_temp.become('service_role');
select is(
  public.contact_save('tip', 'Hej', 'Anna Ek', 'anna@example.org', 'sv')
    #- '{message,id}' #- '{message,received_at}',
  '{"outcome": "saved", "message": {"reason": "tip", "message": "Hej", "name": "Anna Ek", "email": "anna@example.org", "language": "sv"}}'::jsonb,
  'FR3.3: a message is saved, and given back for the e-mail'
);
select is(
  public.contact_save('tip', 'Hej', 'Anna Ek', 'anna@example.org', 'sv'), '{"outcome": "repeated"}'::jsonb,
  'FR2.4: the same message from the same address is known again'
);
select is(
  public.contact_save('tip', 'Hej', null, null, 'sv') ->> 'outcome', 'saved',
  'FR2.4: but not when the address is another'
);
select is(
  public.contact_save('tip', 'Hej', null, null, 'sv') ->> 'outcome', 'repeated',
  'FR2.4: and also without an address'
);
select throws_ok(
  $$ select public.contact_save('other', 'Hemligt', null, null, 'sv') $$,
  '22023', 'A field has a value that is not allowed.',
  'FR3.1, NFR2: the table refuses an unknown reason, without quoting the message'
);
select is(public.contact_due(), '[]'::jsonb, 'FR3.4: a message whose first sending has just begun is not taken');
reset role;
select is(
  (select count(*)::integer from editorial.contact_messages), 2,
  'FR2.4: a repeated message is saved only once'
);
update editorial.contact_messages set received_at = now() - interval '25 hours';
select is(
  public.contact_save('tip', 'Hej', null, null, 'sv') ->> 'outcome', 'saved',
  'FR2.4: after 24 hours it counts as a new one'
);

-- The limits (FR4.2) ----------------------------------------------------------------------------------------

delete from editorial.contact_messages;
select pg_temp.put('Nummer ' || n, interval '10 minutes', interval '10 minutes') from generate_series(1, 20) as n;
select is(
  public.contact_save('question', 'Nummer 21', null, null, 'sv'), '{"outcome": "limit"}'::jsonb,
  'FR4.2: the 21st message within an hour is refused'
);
select is(
  public.contact_save('question', 'Nummer 20', null, null, 'sv') ->> 'outcome', 'repeated',
  'FR2.4: one that is already saved is confirmed all the same'
);
update editorial.contact_messages set received_at = now() - interval '2 hours';
select is(
  public.contact_save('question', 'Nummer 21', null, null, 'sv') ->> 'outcome', 'saved',
  'FR4.2: an hour later there is room again'
);
select pg_temp.put('Nummer ' || n, interval '2 hours', interval '2 hours') from generate_series(22, 50) as n;
select is(
  public.contact_save('question', 'Nummer 51', null, null, 'sv') ->> 'outcome', 'limit',
  'FR4.2: the 51st message within 24 hours is refused'
);

-- New attempts (FR3.4) ----------------------------------------------------------------------------------------

select is(
  jsonb_array_length(public.contact_due()), 20,
  'FR3.4: at most 20 messages are taken at a time'
);
delete from editorial.contact_messages;
select pg_temp.put('Ska skickas', interval '1 hour', interval '1 hour');
select pg_temp.put('Nyss prövad', interval '2 hours', interval '40 minutes');
select pg_temp.put('För gammal', interval '4 days', interval '1 day');
select pg_temp.put('Redan skickad', interval '1 hour', interval '1 hour', true);
select is(
  (select jsonb_agg(m ->> 'message') from jsonb_array_elements(public.contact_due()) as m),
  '["Ska skickas"]'::jsonb,
  'FR3.4: what is unsent, not just tried and at most three days old is taken'
);
select is(public.contact_due(), '[]'::jsonb, 'FR3.4: and by one caller only');

select public.contact_result(id, 'http_500') from editorial.contact_messages where message = 'Ska skickas';
select results_eq(
  $$ select sent_at, failure from editorial.contact_messages where message = 'Ska skickas' $$,
  $$ values (null::timestamptz, 'http_500'::text) $$,
  'FR3.4: a failure is recorded as a code, and the message still waits'
);
select public.contact_result(id, null) from editorial.contact_messages where message = 'Ska skickas';
select public.contact_result(id, 'http_500') from editorial.contact_messages where message = 'Ska skickas';
select results_eq(
  $$ select sent_at, failure from editorial.contact_messages where message = 'Ska skickas' $$,
  $$ values (now(), null::text) $$,
  'FR3.4: once sent it stays sent, whatever a late answer says'
);

-- The alert (FR3.5) ---------------------------------------------------------------------------------------------

delete from editorial.contact_messages;
select pg_temp.put('Väntar', interval '90 minutes', interval '30 minutes');
select is(public.contact_waiting(), false, 'FR3.5: a message that has waited for less than two hours gives no alert');
update editorial.contact_messages set received_at = now() - interval '121 minutes';
select is(public.contact_waiting(), true, 'FR3.5: more than two hours does');
update editorial.contact_messages set received_at = now() - interval '10 days';
select is(public.contact_waiting(), true, 'FR3.5: also when the attempts are over');
update editorial.contact_messages set sent_at = now();
select is(public.contact_waiting(), false, 'FR3.5: until it is marked as sent');

-- The jobs (FR3.4, FR5.1) -----------------------------------------------------------------------------------------

select is(
  (select jsonb_object_agg(jobname, schedule) from cron.job where jobname in ('contact-retry', 'contact-delete')),
  '{"contact-retry": "37 * * * *", "contact-delete": "23 2 * * *"}'::jsonb,
  'FR3.4, FR5.1: new attempts are made every hour, and old messages deleted every night'
);
delete from editorial.contact_messages;
select editorial.set_feed_address('https://example.org/functions/v1/feed');
select editorial.start_contact_retry();
select is(
  (select count(*)::integer from net.http_request_queue), 0,
  'FR3.4: when nothing waits, nothing is called'
);
select pg_temp.put('Ska skickas', interval '1 hour', interval '1 hour');
select editorial.start_contact_retry();
select is(
  (select jsonb_agg(q.url) from net.http_request_queue q), '["https://example.org/functions/v1/contact"]'::jsonb,
  'FR3.4: otherwise the function "contact", beside "feed"'
);
select is(
  (select convert_from(q.body, 'UTF8')::jsonb from net.http_request_queue q), '{"action": "retry"}'::jsonb,
  'FR3.4: which is asked to try again'
);

delete from editorial.contact_messages;
select pg_temp.put('Ett år och en dag', interval '12 months 1 day', interval '1 day', true);
select pg_temp.put('Elva månader', interval '11 months', interval '1 day', true);
do $$
begin
  execute (select command from cron.job where jobname = 'contact-delete');
end;
$$;
select is(
  (select jsonb_agg(message) from editorial.contact_messages), '["Elva månader"]'::jsonb,
  'FR5.1: messages are deleted 12 months after they were received, and not before'
);

select * from finish();
rollback;
