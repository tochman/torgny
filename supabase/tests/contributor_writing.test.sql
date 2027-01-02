-- pgTAP tests for contributors who write in the tool (US-0201): who may do what, invitations and links,
-- drafts, submitting, and that a contributor's article is closed to editors while the contributor holds it. What
-- editors decide is in contributor_decisions.test.sql. Ids such as BR2.4 are those of that work's rules.
-- Run with: npx supabase start && npx supabase test db supabase/tests/contributor_writing.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to pass by
-- moving rows back.

begin;

create extension if not exists pgtap with schema extensions;

select plan(76);

-- People and helpers -----------------------------------------------------------------------------------

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('a9000000-0000-4000-8000-' || lpad(array_position(
    array['anna', 'nobody', 'karin', 'nils', 'gone', 'blocked', 'both', 'invited', 'other', 'left'], p_who)::text, 12, '0'))::uuid;
$$;
-- The same person as a contributor.
create function pg_temp.writer(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'a9000000', 'a9100000')::uuid;
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b9000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.fingerprint(p_code text) returns text language sql as $$
  select encode(sha256(convert_to(p_code, 'utf8')), 'hex');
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
-- An account as the function `access` makes it.
create function pg_temp.account(p_who text) returns uuid language sql as $$
  insert into auth.users (id, email, email_confirmed_at, created_at, raw_app_meta_data)
  values (pg_temp.person(p_who), 'writing-' || p_who || '@example.org', now(), now(),
    jsonb_build_object('torgny_contributor', pg_temp.writer(p_who)))
  returning id;
$$;
-- A contributor with access, who has accepted the terms.
create function pg_temp.contributor(p_who text, p_name text) returns void language sql as $$
  insert into editorial.contributors (
    id, name, email, message_language, account_id, account_made_for_torgny, invited_by, accepted_at
  )
  values (pg_temp.writer(p_who), p_name, 'writing-' || p_who || '@example.org', 'sv', pg_temp.account(p_who), true,
    pg_temp.person('anna'), now());
  insert into editorial.terms_acceptances (contributor_id, version)
  select pg_temp.writer(p_who), max(version) from editorial.terms_versions;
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
select pg_temp.person(who), 'writing-' || who || '@example.org', now(), now() from unnest(array['anna', 'nobody']) as who;
select editorial.add_editor('writing-anna@example.org', 'Anna Redaktör');
select editorial.allow_admin('writing-anna@example.org', true);
select editorial.allow_attitudes('writing-anna@example.org', true);
select pg_temp.contributor('karin', 'Karin Testskribent');
select pg_temp.contributor('nils', 'Nils Testskribent');
select pg_temp.contributor('gone', 'Borttagen Testskribent');
select pg_temp.contributor('blocked', 'Spärrad Testskribent');
select pg_temp.contributor('both', 'Båda Delar');
select editorial.set_contributor_removed(pg_temp.writer('gone'));
update auth.users set banned_until = now() + interval '1 day' where id = pg_temp.person('blocked');
select editorial.add_editor('writing-both@example.org', 'Båda Delar');

create function pg_temp.content(p_changes jsonb default '{}') returns jsonb language sql as $$
  select '{"language": "sv", "headline": "Därför behövs byn", "standfirst": "En ingress", "body": "Första stycket.",
    "suggested_format": null, "suggested_section": null}'::jsonb || p_changes;
$$;
create function pg_temp.save(p_who text, p_number integer, p_revision integer, p_changes jsonb default '{}')
returns jsonb language sql as $$
  select pg_temp.does(p_who, format('select public.contributor_save(%L, %L, %L, %L)',
    pg_temp.writer(p_who), pg_temp.id(p_number), p_revision, pg_temp.content(p_changes)));
$$;
create function pg_temp.submit(p_who text, p_number integer, p_revision integer) returns jsonb language sql as $$
  select pg_temp.does(p_who, format('select public.contributor_submit(%L, %L, %L)',
    pg_temp.writer(p_who), pg_temp.id(p_number), p_revision));
$$;

-- Who may call what (NFR1.2 to NFR1.4) -------------------------------------------------------------------

select is_empty(
  $$ select t.relname, r.name from pg_class t cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where t.oid in ('editorial.contributors'::regclass, 'editorial.access_links'::regclass, 'editorial.code_mails'::regclass,
       'editorial.contributor_texts'::regclass, 'editorial.review_records'::regclass)
       and (has_table_privilege(r.name, t.oid, 'select, insert, update, delete') or not t.relrowsecurity) $$,
  'NFR1.3: no role can reach the new tables, and row security is on'
);
select results_eq(
  $$ select p.proname::text collate "default", string_agg(r.name, ' ' order by r.name)
     from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where p.pronamespace = 'public'::regnamespace and p.proname like 'access\_%' and has_function_privilege(r.name, p.oid, 'execute')
     group by 1 order by 1 $$,
  $$ values ('access_account_check', 'service_role'), ('access_account_done', 'service_role'), ('access_accounts_to_delete', 'service_role'),
       ('access_finish', 'service_role'), ('access_forgot', 'service_role'), ('access_invite', 'service_role'), ('access_open', 'service_role'),
       ('access_release', 'service_role'), ('access_resend', 'service_role'), ('access_reserve', 'service_role'),
       ('access_sent', 'service_role'), ('access_status', 'service_role') $$,
  'NFR1.4: only the server may run the functions for access'
);
select is_empty(
  $$ select p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
       and (p.proname like 'access\_%' or p.proname like 'contributor\_%' or p.proname = 'tool_me')
       and (not p.prosecdef or not coalesce(p.proconfig @> array['search_path=""'], false)
         or has_function_privilege('anon', p.oid, 'execute')) $$,
  'NFR1.1: every new function has a fixed search path, and the public key may run none of them'
);
-- Each person in turn, with values that would work for somebody with the right.
select results_eq(
  $$ select who, string_agg(split_part(pg_temp.attempt(who, call), ' ', 1), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'gone', 'blocked', 'both', 'anna', 'karin']) with ordinality as people (who, nr)
     cross join lateral unnest(array[
       'select public.contributor_texts()',
       format('select public.contributor_text(%L)', pg_temp.id(1)),
       format('select public.contributor_save(%L, %L, null, %L)',
         case when who = 'visitor' then pg_temp.writer('karin') else pg_temp.writer(who) end, pg_temp.id(1), pg_temp.content()),
       format('select public.contributor_submit(%L, %L, 1)',
         case when who = 'visitor' then pg_temp.writer('karin') else pg_temp.writer(who) end, pg_temp.id(1))
     ]) with ordinality as calls (call, place)
     group by who, nr order by nr $$,
  $$ values ('visitor', '42501 42501 42501 42501'), ('nobody', '42501 42501 42501 42501'), ('gone', '42501 42501 42501 42501'),
       ('blocked', '42501 42501 42501 42501'), ('both', '42501 42501 42501 42501'), ('anna', '42501 42501 42501 42501'),
       ('karin', 'answered answered answered answered') $$,
  'NFR1.2, BR3.6: only a contributor with access right now may list, read, save and submit, and an editor is not one'
);
select results_eq(
  $$ select who, string_agg(split_part(pg_temp.attempt(who, call), ' ', 1), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'gone', 'karin', 'anna', 'both']) with ordinality as people (who, nr)
     cross join unnest(array['select public.editorial_waiting()', format('select public.editorial_records(%L)', pg_temp.id(1)),
       'select public.editorial_access()']) with ordinality as calls (call, place)
     group by who, nr order by nr $$,
  $$ values ('visitor', '42501 42501 42501'), ('nobody', '42501 42501 42501'), ('gone', '42501 42501 42501'),
       ('karin', '42501 42501 42501'), ('anna', 'answered answered answered'), ('both', 'answered answered answered') $$,
  'NFR1.2, BR6.1, BR6.4: only editors see what waits and who has access'
);
select results_eq(
  $$ select who, pg_temp.attempt(who, 'select public.tool_me() - ''contributor_id'' - ''terms'' - ''byline''')
     from unnest(array['visitor', 'nobody', 'gone', 'blocked', 'anna', 'both', 'karin']) as who $$,
  $$ values ('visitor', '42501'), ('nobody', 'answered {"role": "none"}'), ('gone', 'answered {"role": "none"}'),
       ('blocked', 'answered {"role": "none"}'), ('anna', 'answered {"name": "Anna Redaktör", "role": "editor"}'),
       ('both', 'answered {"name": "Båda Delar", "role": "editor"}'),
       ('karin', 'answered {"name": "Karin Testskribent", "role": "contributor", "language": "sv"}') $$,
  'BR3.1: the tool gets to know who somebody is, and an editor is an editor also with a row as a contributor'
);

-- Inviting (BR1.1 to BR1.8) -------------------------------------------------------------------------------

create function pg_temp.invite(p_who text, p_code text, p_email text default null, p_editor text default 'anna')
returns text language sql as $$
  select pg_temp.does('service', format('select public.access_invite(%L, %L, %L, %L, %L, %L)', pg_temp.person(p_editor),
    pg_temp.writer(p_who), ' Ny Skribent ', coalesce(p_email, 'writing-' || p_who || '@example.org'), 'en',
    pg_temp.fingerprint(p_code))) ->> 'outcome';
$$;
create function pg_temp.resend(p_who text, p_code text, p_editor text default 'anna') returns text language sql as $$
  select pg_temp.does('service', format('select public.access_resend(%L, %L, %L)', pg_temp.person(p_editor),
    pg_temp.writer(p_who), pg_temp.fingerprint(p_code))) ->> 'outcome';
$$;
create function pg_temp.sent(p_code text, p_failure text default null) returns void language sql as $$
  select pg_temp.does('service', format('select public.access_sent(%L, %L)', pg_temp.fingerprint(p_code), p_failure));
$$;
create function pg_temp.opened(p_code text) returns text language sql as $$
  select concat_ws(' ', answer ->> 'outcome', answer ->> 'reason')
  from pg_temp.does('service', format('select public.access_open(%L)', pg_temp.fingerprint(p_code))) as answer;
$$;
create function pg_temp.reserve(p_code text, p_mark text) returns jsonb language sql as $$
  select pg_temp.does('service', format('select public.access_reserve(%L, %L)', pg_temp.fingerprint(p_code), pg_temp.person(p_mark)));
$$;
create function pg_temp.finish(p_code text, p_mark text, p_account text) returns jsonb language sql as $$
  select pg_temp.does('service', format('select public.access_finish(%L, %L, %L)',
    pg_temp.fingerprint(p_code), pg_temp.person(p_mark), pg_temp.person(p_account)));
$$;
create function pg_temp.listed(p_who text) returns text language sql as $$
  select concat_ws(' ', item ->> 'name', item ->> 'email', item ->> 'language', item ->> 'state', item ->> 'was_sent')
  from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_access()')) as item
  where item ->> 'contributor_id' = pg_temp.writer(p_who)::text;
$$;

select is(pg_temp.invite('invited', 'a', p_editor => 'nobody'), 'refused', 'BR1.1: the server asks whether the caller is an editor');
select is(pg_temp.invite('invited', 'a', p_editor => 'karin'), 'refused', 'BR1.1: and a contributor is not');
select is(
  pg_temp.does('service', format('select public.access_invite(%L, %L, %L, %L, %L, %L)', pg_temp.person('anna'), pg_temp.writer('invited'),
    ' Ny Skribent ', ' Writing-INVITED@example.org ', 'en', pg_temp.fingerprint('a'))),
  '{"outcome": "send", "mail": "link", "name": "Ny Skribent", "email": "writing-invited@example.org", "language": "en"}'::jsonb,
  'BR1.2, BR1.5: an invited person is saved before the e-mail is sent, with a tidy name and address'
);
select is(pg_temp.listed('invited'), 'Ny Skribent writing-invited@example.org en invited false', 'BR1.6, BR6.4: the list says that it is not sent');
select is(pg_temp.invite('invited', 'b'), 'busy', 'NFR7.9: the same call while the first is sending sends nothing');
select is(pg_temp.resend('invited', 'b'), 'busy', 'NFR7.9: nor does sending again');
select pg_temp.sent('a', 'http_500');
select is(pg_temp.invite('invited', 'b'), 'send', 'BR1.6: after a failure it is tried again, at once');
select results_eq(
  $$ select pg_temp.opened('a'), pg_temp.opened('b'), pg_temp.opened('x') $$,
  $$ values ('invalid stopped', 'invitation', 'invalid unknown') $$, 'BR1.7: and the earlier link has stopped working'
);
select pg_temp.sent('b');
select pg_temp.sent('b', 'http_500');
select is(pg_temp.listed('invited'), 'Ny Skribent writing-invited@example.org en invited true', 'BR1.6: a sent e-mail stays sent');
select results_eq(
  $$ select pg_temp.invite('invited', 'c'), pg_temp.invite('invited', 'c', 'writing-another@example.org') $$,
  $$ values ('sent', 'invalid') $$, 'BR1.5: the same invitation again sends nothing, and its id is not used for somebody else'
);
select results_eq(
  $$ select pg_temp.invite('other', 'c', 'writing-anna@example.org'), pg_temp.invite('other', 'c', 'writing-INVITED@example.org'),
       pg_temp.invite('other', 'c', 'writing-karin@example.org'), pg_temp.invite('other', 'c', 'writing-gone@example.org') $$,
  $$ values ('is_editor', 'already_invited', 'already_active', 'was_removed') $$, 'BR1.3: an address that is known gives its own answer'
);
select throws_ok(
  format('select public.access_invite(%L, %L, %L, %L, %L, %L)', pg_temp.person('anna'), pg_temp.writer('other'), ' ',
    'writing-other@example.org', 'sv', pg_temp.fingerprint('c')),
  '22023', 'A field has a value that is not allowed.', 'BR1.2: a person without a name is refused, without repeating the address'
);
select is(pg_temp.resend('invited', 'c'), 'send', 'BR1.7: an editor sends a new link');
select pg_temp.sent('c');
select results_eq(
  $$ select pg_temp.resend('invited', 'd', 'nobody'), pg_temp.resend('karin', 'd'), pg_temp.resend('gone', 'd'), pg_temp.resend('other', 'd') $$,
  $$ values ('refused', 'state_changed', 'state_changed', 'state_changed') $$, 'BR1.1, BR1.7: only an editor, and only to somebody who is invited'
);

-- The limit (BR1.8, NFR9.1).
delete from editorial.code_mails;
insert into editorial.code_mails select now() from generate_series(1, 19);
select results_eq(
  $$ select pg_temp.resend('invited', 'e'), pg_temp.sent('e')::text, pg_temp.resend('invited', 'f'), pg_temp.invite('other', 'f') $$,
  $$ values ('send', null::text, 'limit', 'limit') $$, 'BR1.8: the twentieth e-mail in 24 hours is sent, and the twenty-first is not'
);
select is(pg_temp.opened('e'), 'invitation', 'BR1.7: the earlier link still works when the limit is reached');
select is((select count(*)::integer from editorial.contributors where id = pg_temp.writer('other')), 1,
  'BR1.5: the person is saved, so that the editor can send it tomorrow');
update editorial.code_mails set at = now() - interval '24 hours';
select is(pg_temp.invite('other', 'f'), 'send', 'BR1.8: after 24 hours there is room again');
select is((select count(*)::integer from editorial.code_mails), 1, 'BR1.8: and the old rows are gone');

-- Links (BR2.1 to BR2.8) --------------------------------------------------------------------------------------

select is(
  pg_temp.reserve('e', 'anna'),
  jsonb_build_object('outcome', 'reserved', 'purpose', 'invitation', 'contributor_id', pg_temp.writer('invited'), 'email', 'writing-invited@example.org',
    'account', 'none', 'account_id', null),
  'BR2.4: a link is taken by one call'
);
select results_eq(
  $$ select pg_temp.reserve('e', 'nils') ->> 'outcome', pg_temp.reserve('e', 'anna') ->> 'outcome', pg_temp.opened('e') $$,
  $$ values ('busy', 'reserved', 'invitation') $$, 'BR2.4: another call waits, and opening it still works'
);
select pg_temp.does('service', format('select public.access_release(%L, %L)', pg_temp.fingerprint('e'), pg_temp.person('nils')));
select is(pg_temp.reserve('e', 'nils') ->> 'outcome', 'busy', 'NFR1.11: only the call that holds a link lets go of it');
select pg_temp.does('service', format('select public.access_release(%L, %L)', pg_temp.fingerprint('e'), pg_temp.person('anna')));
select is(pg_temp.reserve('e', 'nils') ->> 'outcome', 'reserved', 'BR2.4: and then another call can take it');
update editorial.access_links set reserved_until = now() where fingerprint = pg_temp.fingerprint('e');
select is(pg_temp.reserve('e', 'anna') ->> 'outcome', 'reserved', 'BR2.4: as it can when 60 seconds have passed');

insert into auth.users (id, email, email_confirmed_at, created_at)
values (pg_temp.person('invited'), 'writing-invited@example.org', now(), now());
select is(
  pg_temp.reserve('e', 'anna') - 'purpose' - 'contributor_id' - 'email', '{"outcome": "reserved", "account": "other", "account_id": null}'::jsonb,
  'BR2.5: an account that Torgny did not make is not given out'
);
select is(
  pg_temp.finish('e', 'anna', 'invited'), '{"outcome": "invalid", "reason": "other_account", "may_delete": false}'::jsonb,
  'BR2.5: it is never connected, and never deleted'
);
update auth.users set raw_app_meta_data = jsonb_build_object('torgny_contributor', pg_temp.writer('invited'))
where id = pg_temp.person('invited');
select is(
  pg_temp.reserve('e', 'anna') - 'purpose' - 'contributor_id' - 'email',
  jsonb_build_object('outcome', 'reserved', 'account', 'ours', 'account_id', pg_temp.person('invited')),
  'BR2.7: an account that an interrupted try made is found again by its mark'
);
select is(
  pg_temp.finish('e', 'nils', 'invited'), '{"outcome": "invalid", "reason": "not_reserved", "may_delete": false}'::jsonb,
  'NFR1.11: a call that does not hold the link cannot finish it'
);

-- A new link is sent while the person is choosing a password.
update editorial.access_links set made_at = now() - interval '1 minute' where contributor_id = pg_temp.writer('invited');
select results_eq(
  $$ select pg_temp.resend('invited', 'g'), pg_temp.reserve('g', 'nils') ->> 'outcome' $$, $$ values ('send', 'busy') $$,
  'NFR1.12: the new link waits for the call that is running'
);
select is(
  pg_temp.finish('e', 'anna', 'invited'), '{"outcome": "invalid", "reason": "stopped", "may_delete": false}'::jsonb,
  'NFR1.12: the old link gives no access, and the account is left for the new one'
);
select pg_temp.reserve('g', 'nils');
select is(pg_temp.finish('g', 'nils', 'invited'), '{"outcome": "done"}'::jsonb, 'BR2.8: which lets the person in');
select results_eq(
  $$ select account_id, account_made_for_torgny, accepted_at, editorial.contributor_state(c) from editorial.contributors c
     where id = pg_temp.writer('invited') $$,
  $$ values (pg_temp.person('invited'), true, null::timestamptz, 'invited') $$,
  'BR2.8, entry BR1.5: with the account, but not active until the terms are accepted'
);
select results_eq(
  $$ select pg_temp.opened('g'), pg_temp.reserve('g', 'anna') ->> 'reason', pg_temp.finish('g', 'nils', 'invited') ->> 'may_delete' $$,
  $$ values ('invalid used', 'used', 'false') $$, 'BR2.1: a link works once, and a connected account is never deleted'
);

-- Old links, and access that is removed in the middle.
update editorial.access_links set valid_until = now() where fingerprint = pg_temp.fingerprint('f');
select is(pg_temp.opened('f'), 'invalid old', 'BR2.1: a link stops working after its time');
select is(
  (select valid_until - made_at from editorial.access_links where fingerprint = pg_temp.fingerprint('c')), interval '7 days 1 minute',
  'BR2.1: which is seven days'
);
update editorial.access_links set valid_until = now() + interval '1 day' where fingerprint = pg_temp.fingerprint('f');
select pg_temp.reserve('f', 'anna');
select pg_temp.account('other');
select editorial.set_contributor_removed(pg_temp.writer('other'));
select is(
  pg_temp.finish('f', 'anna', 'other'), '{"outcome": "invalid", "reason": "stopped", "may_delete": true}'::jsonb,
  'BR2.8: when access was removed meanwhile, nobody gets in, and the new account may be deleted'
);
select results_eq(
  $$ select pg_temp.opened('f'), pg_temp.resend('other', 'h') $$, $$ values ('invalid stopped', 'state_changed') $$,
  'BR1.7: no new link can be made for somebody whose access is removed'
);

-- Saving (BR4.1 to BR4.11) -------------------------------------------------------------------------------------

select is(
  pg_temp.save('karin', 1, null, '{"headline": " Därför\nbehövs byn ", "standfirst": "", "body": "Ett.\r\n\r\nTvå."}') #- '{text,saved_at}',
  jsonb_build_object('outcome', 'saved', 'text', jsonb_build_object('id', pg_temp.id(1), 'revision', 1, 'state', 'draft',
    'changed_by_editor', false, 'publish_at', null, 'record', null, 'article_address', null, 'delete_on', null, 'once_public', false,
    'taken_down_at', null, 'take_down_unseen', false, 'change', null, 'changed_by_editors_at', null, 'content',
    '{"language": "sv", "headline": "Därför behövs byn", "standfirst": null, "body": "Ett.\n\nTvå.", "suggested_format": null,
      "suggested_section": null, "lead_image_url": null, "lead_image_alt": null, "lead_image_credit": null}'::jsonb)),
  'BR4.3: a draft is saved, however little is written, with tidy lines'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{text,revision}' from (values
       (pg_temp.save('karin', 1, null, '{"standfirst": "", "body": "Ett.\n\nTvå."}')),
       (pg_temp.save('karin', 1, 1)), (pg_temp.save('karin', 1, 1)), (pg_temp.save('karin', 1, 1, '{"headline": "Annat"}'))
     ) as answers (answer) $$,
  $$ values ('saved', '1'), ('saved', '2'), ('saved', '2'), ('conflict', null) $$,
  'BR4.4, NFR7.9: the same save twice is one save, and nobody overwrites what they have not seen'
);
select results_eq(
  $$ select pg_temp.save('nils', 1, 2) ->> 'outcome', pg_temp.save('nils', 1, null) ->> 'outcome', pg_temp.save('nils', 2, 1) ->> 'outcome',
       pg_temp.submit('nils', 1, 2) ->> 'outcome', pg_temp.attempt('nils', format('select public.contributor_text(%L)', pg_temp.id(1))) $$,
  $$ values ('not_found', 'not_found', 'not_found', 'not_found', 'answered nothing') $$,
  'BR4.1: another contributor''s text does not exist, whatever is done with it'
);
select is(
  pg_temp.attempt('karin', format('select public.contributor_save(%L, %L, 2, %L)', pg_temp.writer('nils'), pg_temp.id(1), pg_temp.content()))
    || ' ' || pg_temp.attempt('karin', format('select public.contributor_submit(%L, %L, 2)', pg_temp.writer('nils'), pg_temp.id(1))),
  '42501 42501', 'NFR1.14: a page that was opened for somebody else saves and submits nothing'
);
select is(
  pg_temp.save('karin', 2, null, jsonb_build_object('language', 'de', 'suggested_format', 'editorial', 'suggested_section', 'sport',
    'headline', repeat('å', 301), 'standfirst', repeat('a', 2001), 'body', repeat('a', 200001))) -> 'problems',
  '[{"field": "language", "reason": "invalid", "detail": null}, {"field": "suggested_format", "reason": "invalid", "detail": null},
    {"field": "suggested_section", "reason": "invalid", "detail": null}, {"field": "headline", "reason": "too_long", "detail": null},
    {"field": "standfirst", "reason": "too_long", "detail": null}, {"field": "body", "reason": "too_long", "detail": null}]'::jsonb,
  'BR4.2, BR4.3: only the choices that contributors have, and no text that is too long'
);
select pg_temp.does('anna', format('select public.editorial_save(%L, null, %L)', pg_temp.id(50),
  '{"headline": "Redaktionens egen", "slug": "redaktionens-egen", "body": "Text.", "language": "sv"}'));
select is(pg_temp.save('karin', 50, null) ->> 'outcome', 'not_found', 'BR4.6: an id that an article has cannot be used');
select pg_temp.save('karin', 3, null, '{"headline": "Senare"}');
update editorial.contributor_texts set saved_at = now() - interval '1 hour' where id = pg_temp.id(1);
select is(
  (select jsonb_agg(jsonb_build_array(item #>> '{content,headline}', item -> 'content' ? 'body'))
   from jsonb_array_elements(pg_temp.does('karin', 'select public.contributor_texts()')) as item),
  '[["Senare", false], ["Därför behövs byn", false]]'::jsonb, 'BR4.11: the list has the last changed first, without the texts'
);

-- Submitting (BR5.1 to BR5.6) ------------------------------------------------------------------------------------

select pg_temp.save('karin', 4, null,
  '{"language": null, "headline": null, "standfirst": null, "body": "![En bild](https://example.org/a.jpg)\n\n[här](javascript:x)"}');
select is(
  pg_temp.submit('karin', 4, 1),
  '{"outcome": "problems", "problems": [{"field": "language", "reason": "missing", "detail": null},
    {"field": "headline", "reason": "missing", "detail": null}, {"field": "standfirst", "reason": "missing", "detail": null},
    {"field": "body", "reason": "link_invalid", "detail": "javascript:x"},
    {"field": "body", "reason": "image_not_allowed", "detail": null}]}'::jsonb,
  'BR5.1, BR5.2: everything that has to be corrected is said at once'
);
select pg_temp.save('karin', 4, 1, '{"body": " \n "}');
select is(
  pg_temp.submit('karin', 4, 2) -> 'problems', '[{"field": "body", "reason": "missing", "detail": null}]'::jsonb, 'BR5.1: a text without text is not submitted'
);
select is((select count(*)::integer from editorial.articles where id = pg_temp.id(4)), 0, 'BR5.1: and editors see nothing of it');
select is(pg_temp.submit('karin', 1, 1) ->> 'outcome', 'conflict', 'BR5.3: only the version that the page has is submitted');
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{text,state}', answer #>> '{text,revision}' from (values
       (pg_temp.submit('karin', 1, 2)), (pg_temp.submit('karin', 1, 2)), (pg_temp.submit('karin', 1, 1)), (pg_temp.save('karin', 1, 2, '{"headline": "Ny"}'))
     ) as answers (answer) $$,
  $$ values ('submitted', 'waiting', '2'), ('submitted', 'waiting', '2'), ('state_changed', 'waiting', '2'), ('state_changed', 'waiting', '2') $$,
  'BR5.3, BR4.5: a text is submitted once, and is then not changed by the contributor'
);
select results_eq(
  $$ select slug, language, headline, standfirst, body, format, sections, origin, contributor_id, from_contributor, held_by, revision, created_by
     from editorial.articles where id = pg_temp.id(1) $$,
  $$ values ('darfor-behovs-byn', 'sv', 'Därför behövs byn', 'En ingress', 'Första stycket.', 'column', '{}'::text[], 'contributor',
       null::uuid, pg_temp.writer('karin'), 'editors', 1, null::uuid) $$,
  'BR5.4, BR5.5: the article is a copy of the text, as a column without a byline'
);
select results_eq(
  $$ select kind, actor, at, revision from editorial.review_records where text_id = pg_temp.id(1) $$,
  $$ values ('submitted', pg_temp.writer('karin'), now(), 2) $$, 'BR5.4: and the record says who and when, once'
);
select pg_temp.save('karin', 5, null, '{"suggested_format": "interview", "suggested_section": "eu"}');
select pg_temp.save('karin', 6, null, '{"headline": "Привет", "language": "en"}');
select pg_temp.submit('karin', n, 1) from unnest(array[5, 6]) as n;
select results_eq(
  $$ select slug, format, sections from editorial.articles where id in (pg_temp.id(5), pg_temp.id(6)) order by id $$,
  $$ values ('darfor-behovs-byn-2', 'interview', '{eu}'::text[]), ('text', 'column', '{}') $$,
  'BR5.5: suggestions are followed, a used address gets a number, and a headline without letters still gets one'
);
-- An article that has got the id of a draft, which nothing in the tool can bring about.
insert into editorial.articles (id, slug, headline) values (pg_temp.id(3), 'nagon-annans', 'Någon annans');
select is(
  pg_temp.attempt('karin', format('select public.contributor_submit(%L, %L, 1)', pg_temp.writer('karin'), pg_temp.id(3))), '22023',
  'BR5.6: another article is never overwritten'
);
delete from editorial.articles where id = pg_temp.id(3);

-- The examples in src/editorial/slug.test.ts (NFR7.13).
select results_eq(
  $$ select editorial.address_from_headline(h) from unnest(array['Är EU på väg åt höger?', 'Riksdagen säger ja – igen',
       'Élysée, Søren & Łódź', 'EU:s 27 länder', 'Don''t stop', '  --  ', 'Привет', null, repeat('Europa ', 30), repeat('a', 200)]) as h $$,
  $$ values ('ar-eu-pa-vag-at-hoger'), ('riksdagen-sager-ja-igen'), ('elysee-soren-lodz'), ('eu-s-27-lander'), ('dont-stop'), ('text'),
       ('text'), ('text'), (rtrim(repeat('europa-', 11), '-')), (repeat('a', 80)) $$,
  'BR5.5: the address is the one that the tool proposes'
);

-- What editors see (BR6.1, BR6.2) ----------------------------------------------------------------------------------

update editorial.review_records set at = now() - interval '1 hour' where text_id = pg_temp.id(6);
select results_eq(
  $$ select answer ->> 'count', answer -> 'texts' -> 0, jsonb_array_length(answer -> 'texts')
     from pg_temp.does('anna', 'select public.editorial_waiting()') as answer $$,
  $$ values ('3', jsonb_build_object('id', pg_temp.id(6), 'contributor_name', 'Karin Testskribent', 'headline', 'Привет', 'language', 'en',
       'submitted_at', now() - interval '1 hour', 'submitted_before', false, 'profile_missing', true), 3) $$,
  'BR6.1: editors see what waits, the oldest first'
);
select is(
  (select jsonb_build_array(answer -> 'headline', answer -> 'body', answer -> 'submission' -> 'contributor_name',
     answer -> 'submission' -> 'suggested_format', answer -> 'submission' -> 'suggested_section')
   from pg_temp.does('anna', format('select public.editorial_get(%L)', pg_temp.id(5))) as answer),
  '["Därför behövs byn", "Första stycket.", "Karin Testskribent", "interview", "eu"]'::jsonb,
  'BR6.2: and read a whole text, on the page for an article'
);
select results_eq(
  $$ select pg_temp.does('anna', format('select public.editorial_get(%L)', pg_temp.id(n))) -> 'submission' from unnest(array[4, 50]) as n $$,
  $$ values (null::jsonb), ('null') $$, 'BR6.2: but no draft, and an article of their own is nobody''s submission'
);

-- Closed articles (BR6.3, NFR1.5) ---------------------------------------------------------------------------------------
-- Every function in the open schema is called twice: with an ordinary article, where it has to work, and with one
-- that its contributor holds, since an editor has returned it. $A is the article, $R its version and $W its headline.

create temp table made (name text primary key, id uuid);
insert into public.contributors (id, slug, name, role, bio)
values ('c9000000-0000-4000-8000-000000000001', 'vanlig-skribent', 'Vanlig Skribent', 'Testare', 'Text');
create function pg_temp.article(p_number integer) returns jsonb language sql as $$
  select jsonb_build_object('headline', 'Vanligt ' || p_number, 'slug', 'vanligt-' || p_number, 'body', 'Text.',
    'language', case when p_number in (13, 16) then 'en' else 'sv' end, 'sections', jsonb_build_array('politik'),
    'contributor_id', 'c9000000-0000-4000-8000-000000000001');
$$;
create function pg_temp.analysis(p_id text, p_version text) returns jsonb language sql as $$
  select jsonb_build_object(
    'id', p_id, 'version', repeat(p_version, 16), 'status', 'published', 'type', 'interpellations',
    'publishedOn', '2026-12-14', 'changedOn', '2026-12-15', 'covers', null,
    'languages', jsonb_build_object(
      'sv', jsonb_build_object('title', 'Titel ' || p_version, 'summary', 'S', 'pageUrl', 'https://example.org/sv', 'body', 'Text'),
      'en', jsonb_build_object('title', 'Title ' || p_version, 'summary', 'S', 'pageUrl', 'https://example.org/en', 'body', 'Text')),
    'documents', '[{"id": "HD1", "title": "Interpellation", "url": "https://example.org/1"}]'::jsonb,
    'evidence', '{"status": "available", "specialists": [{"role": "r", "summary": null, "confidence": "low", "openQuestions": [],
      "findings": [{"statement": "s", "confidence": "low", "evidence": [{"source": "R", "excerpt": null, "url": "https://example.org/r"}]}]}]}'::jsonb,
    'changes', '[]'::jsonb);
$$;

select pg_temp.does('anna', format('select public.editorial_save(%L, null, %L)', pg_temp.id(n), pg_temp.article(n)))
from generate_series(11, 17) as n;
select pg_temp.does('anna', format('select public.editorial_publish(%L, 1, ''publish'', null)', pg_temp.id(n))) from unnest(array[12, 15, 16]) as n;
select pg_temp.does('anna', format('select public.editorial_archive(%L, 1, null)', pg_temp.id(14)));
select pg_temp.does('anna', format('select public.editorial_set_translation(%L, %L, ''reviewed'')', pg_temp.id(16), pg_temp.id(15)));
select pg_temp.does('anna', format('select public.editorial_add_report(%L, ''Fel'', ''2026-12-01'')', pg_temp.id(12)));
select pg_temp.does('anna', format('select public.editorial_publish_correction(%L, ''Rättat ord'', ''Fel'', null)', pg_temp.id(12)));
insert into made select 'report', id from editorial.article_reports where article_id = pg_temp.id(12);
insert into made select 'correction', id from editorial.article_corrections where article_id = pg_temp.id(12);

insert into editorial.sources (id, name, feed_url) values ('writing-source', 'Skrivkällan', 'https://example.org/feed/v1');
select pg_temp.does('service', format('select to_jsonb(public.feed_store(''writing-source'', %L))', pg_temp.analysis('skriv-' || v, v)))
from unnest(array['a', 'b']) as v;
insert into made select external_id, id from editorial.analyses where source_id = 'writing-source';
select pg_temp.does('anna', format('select public.editorial_decide(%L, %L, ''selected'', null)', id, repeat(right(name, 1), 16)))
from made where name like 'skriv-%';
select pg_temp.does('anna', format('select public.editorial_link_analysis(%L, %L, true)', pg_temp.id(11), id)) from made where name = 'skriv-a';
insert into made select 'run ' || l, (pg_temp.does('service', format('select public.draft_start(%L, %L, %L, %L, 1, ''m'', 0.1)',
  pg_temp.person('anna'), (select id from made where name = 'skriv-a'), repeat('a', 16), l)) ->> 'id')::uuid
from unnest(array['sv', 'en']) as l;
insert into made select 'draft', (pg_temp.does('service', format(
  'select public.draft_finish(%L, ''utkast'', ''Vanligt utkast'', null, ''Text'', ''[]'', ''m'', 1, 1, 0.1)', id)) ->> 'id')::uuid
from made where name = 'run sv';

-- The contributor's article, with words that are nowhere else, and an ordinary draft of Nils.
select pg_temp.save('karin', 20, null, '{"headline": "Hemligrubrik", "standfirst": "Hemligingress", "body": "Hemligbrodtext"}');
select pg_temp.submit('karin', 20, 1);
select pg_temp.does('anna', format('select public.editorial_return(%L, 1, ''Skriv om'')', pg_temp.id(20)));
select pg_temp.save('nils', 21, null, '{"headline": "Vanligt av Nils"}');
select pg_temp.save('nils', 22, null, '{"headline": "Inskickat av Nils"}');
select pg_temp.submit('nils', 22, 1);
insert into editorial.contributors (id, name, email, message_language, invited_by)
values (pg_temp.writer('left'), 'Inbjuden Skribent', 'writing-left@example.org', 'sv', pg_temp.person('anna'));
insert into editorial.access_links (fingerprint, purpose, contributor_id, valid_until, sent_at)
values (pg_temp.fingerprint('left'), 'invitation', pg_temp.writer('left'), now() + interval '1 day', now());
select pg_temp.account('left');
select pg_temp.reserve('left', 'anna');

-- The writers cannot read the versions themselves.
create temp table newest_terms as select max(version) as version from editorial.terms_versions;
create temp table calls (
  name text, who text, arguments text, ordinary uuid,
  -- What the answer about an ordinary article has to contain, and whether contributors' texts are meant to be shown.
  works text default '^answered .', shows boolean default false
);
insert into calls (name, who, arguments, ordinary, works) values
  ('editorial_me', 'anna', '', null, 'Anna'),
  ('editorial_list', 'anna', '', null, 'Vanligt 11'),
  ('editorial_get', 'anna', '$A', pg_temp.id(11), 'Vanligt 11'),
  ('editorial_versions', 'anna', '$A', pg_temp.id(12), 'Vanligt 12'),
  ('editorial_save', 'anna', '$A, $R, pg_temp.article(11) || ''{"body": "Ändrad."}''', pg_temp.id(11), '"saved"'),
  ('editorial_save', 'anna', '$A, null, pg_temp.article(18)', pg_temp.id(18), '"saved"'),
  ('editorial_publish', 'anna', '$A, $R, ''publish'', null', pg_temp.id(11), '"done"'),
  ('editorial_unpublish', 'anna', '$A, $R', pg_temp.id(12), '"done"'),
  ('editorial_discard', 'anna', '$A, $R', pg_temp.id(12), '"done"'),
  ('editorial_archive', 'anna', '$A, $R, null', pg_temp.id(11), '"done"'),
  ('editorial_restore', 'anna', '$A, $R, null', pg_temp.id(14), '"done"'),
  ('editorial_delete', 'anna', '$A, $R, null', pg_temp.id(14), '"done"'),
  ('editorial_add_report', 'anna', '$A, ''Fel'', ''2026-12-01''', pg_temp.id(11), '"done"'),
  ('editorial_decide_report', 'anna', '(select id from made where name = ''report''), ''other'', ''Skäl''', null, '"done"'),
  ('editorial_corrections', 'anna', '$A', pg_temp.id(12), 'Rättat ord'),
  ('editorial_corrections', 'anna', '', null, 'Rättat ord'),
  ('editorial_publish_correction', 'anna', '$A, ''Nytt'', ''Skäl'', null', pg_temp.id(12), '"done"'),
  ('editorial_withdraw_correction', 'anna', '(select id from made where name = ''correction''), ''Skäl''', null, '"done"'),
  ('editorial_claps', 'anna', '$A', pg_temp.id(12), '"done"'),
  ('editorial_set_claps', 'anna', '$A, false', pg_temp.id(11), '"done"'),
  ('editorial_translation', 'anna', '$A', pg_temp.id(15), 'Vanligt 16'),
  ('editorial_translation', 'anna', 'pg_temp.id(13)', null, 'Vanligt 11'),
  ('editorial_set_translation', 'anna', '$A, pg_temp.id(13), ''reviewed''', pg_temp.id(11), '"done"'),
  ('editorial_set_translation', 'anna', 'pg_temp.id(13), $A, ''reviewed''', pg_temp.id(11), '"done"'),
  ('editorial_remove_translation', 'anna', '$A', pg_temp.id(15), '"done"'),
  ('editorial_article_analyses', 'anna', '$A', pg_temp.id(11), 'Titel a'),
  ('editorial_link_analysis', 'anna', '$A, (select id from made where name = ''skriv-a''), true', pg_temp.id(17), '"done"'),
  ('editorial_handle_withdrawal', 'anna', '$A, (select id from made where name = ''skriv-a'')', pg_temp.id(11), '"done"'),
  ('editorial_review_draft', 'anna', '$A, repeat(''a'', 16)', (select id from made where name = 'draft'), '"done"'),
  ('editorial_drafts', 'anna', '(select id from made where name = ''skriv-a'')', null, '"drafts"'),
  ('editorial_analyses', 'anna', '', null, 'Titel a'),
  ('editorial_analysis', 'anna', '(select id from made where name = ''skriv-a'')', null, 'Vanligt 11'),
  ('editorial_prepare_analysis', 'anna', '(select id from made where name = ''skriv-b''), repeat(''b'', 16), ''sv'', $A, ''ny-adress''',
    pg_temp.id(19), '"done"'),
  ('editorial_decide', 'anna', '(select id from made where name = ''skriv-a''), repeat(''a'', 16), ''held'', null', null, '"done"'),
  ('editorial_mark_reference', 'anna', '(select id from made where name = ''skriv-a''), ''https://example.org/1'', true', null, '"done"'),
  ('editorial_attitudes', 'anna', '', null, '"may_change": true'),
  ('editorial_save_attitudes', 'anna', 'null, ''{"S": "very_positive", "SD": "positive", "M": "leaning_positive", "C": "neutral",
    "V": "leaning_negative", "KD": "negative", "MP": "very_negative", "L": "very_positive"}''', null, '"saved"'),
  ('editorial_contributors', 'anna', '', null, 'Vanlig Skribent'),
  ('editorial_save_contributor', 'anna', 'gen_random_uuid(), null, ''{"name": "Ny", "slug": "ny-i-testet", "role": "Krönikör",
    "language": "sv", "bio": "Text", "topics": []}''', null, '"saved"'),
  ('editorial_access', 'anna', '', null, 'Karin Testskribent'),
  ('editorial_waiting', 'anna', '', null, 'Inskickat av Nils'),
  ('editorial_return', 'anna', '$A, $R, ''Skäl''', pg_temp.id(22), '"done"'),
  ('editorial_decline', 'anna', '$A, $R, ''Skäl''', pg_temp.id(22), '"done"'),
  ('editorial_connect_profile', 'anna', 'pg_temp.writer(''nils''), ''c9000000-0000-4000-8000-000000000001''', null, '"done"'),
  ('editorial_save_profile', 'anna', 'pg_temp.writer(''nils''), gen_random_uuid(), null, ''{"name": "Nils", "slug": "nils-i-testet",
    "role": "Krönikör", "language": "sv", "bio": "Text", "topics": []}''', null, '"saved"'),
  ('contributor_take_back', 'nils', 'pg_temp.writer(''nils''), $A', pg_temp.id(22), '"taken_back"'),
  ('tool_me', 'nils', '', null, '"contributor"'),
  ('contributor_texts', 'nils', '', null, 'Vanligt av Nils'),
  ('contributor_text', 'nils', '$A', pg_temp.id(21), 'Vanligt av Nils'),
  ('contributor_save', 'nils', 'pg_temp.writer(''nils''), $A, $R, pg_temp.content()', pg_temp.id(21), '"saved"'),
  ('contributor_submit', 'nils', 'pg_temp.writer(''nils''), $A, $R', pg_temp.id(21), '"submitted"'),
  ('contributor_picture_room', 'nils', 'pg_temp.writer(''nils''), $A', pg_temp.id(21), '"ok"'),
  ('contributor_delete', 'nils', 'pg_temp.writer(''nils''), $A, $R', pg_temp.id(21), '"deleted"'),
  ('contributor_opened', 'nils', 'pg_temp.writer(''nils''), $A', pg_temp.id(21), '"done"'),
  -- Neither text is public, so there is nothing to change. published_changes.test.sql has the whole way.
  ('contributor_change', 'nils', '$A', pg_temp.id(21), 'Vanligt av Nils'),
  ('contributor_save_change', 'nils', 'pg_temp.writer(''nils''), $A, null, pg_temp.content()', pg_temp.id(21), '"state_changed"'),
  ('contributor_submit_change', 'nils', 'pg_temp.writer(''nils''), $A, 1', pg_temp.id(21), '"state_changed"'),
  ('contributor_take_back_change', 'nils', 'pg_temp.writer(''nils''), $A', pg_temp.id(21), '"state_changed"'),
  ('contributor_delete_change', 'nils', 'pg_temp.writer(''nils''), $A, 1', pg_temp.id(21), '"deleted"'),
  ('editorial_change', 'anna', '$A', pg_temp.id(22), '"not_found"'),
  ('editorial_save_change', 'anna', '$A, 1, pg_temp.content()', pg_temp.id(22), '"not_found"'),
  ('editorial_return_change', 'anna', '$A, 1, ''Skäl''', pg_temp.id(22), '"not_found"'),
  ('editorial_publish_change', 'anna', '$A, 1, $R, false, null, null, false', pg_temp.id(22), '"not_found"'),
  ('mail_result', 'service', 'gen_random_uuid(), null', null, '^answered'),
  ('mail_waiting', 'service', '', null, 'false'),
  ('public_picture', 'service', '$A, ''x.jpg''', pg_temp.id(12), 'false'),
  ('pictures_to_delete', 'service', '', null, '"names"'),
  ('pictures_deleted', 'service', '0, 0', null, '^answered'),
  ('pictures_late', 'service', '', null, 'false'),
  ('access_invite', 'service', 'pg_temp.person(''anna''), gen_random_uuid(), ''Ny'', ''writing-new@example.org'', ''sv'', pg_temp.fingerprint(''z'')',
    null, '"send"'),
  ('access_resend', 'service', 'pg_temp.person(''anna''), pg_temp.writer(''left''), pg_temp.fingerprint(''z'')', null, '"send"'),
  ('access_sent', 'service', 'pg_temp.fingerprint(''left''), null', null, '^answered'),
  ('access_open', 'service', 'pg_temp.fingerprint(''left'')', null, '"invitation"'),
  ('access_reserve', 'service', 'pg_temp.fingerprint(''left''), pg_temp.person(''anna'')', null, '"reserved"'),
  ('access_finish', 'service', 'pg_temp.fingerprint(''left''), pg_temp.person(''anna''), pg_temp.person(''left'')', null, '"done"'),
  ('access_forgot', 'service', '''writing-nils@example.org'', ''sv'', pg_temp.fingerprint(''z'')', null, '"send"'),
  ('editorial_removal_preview', 'anna', 'pg_temp.writer(''nils'')', null, '"done"'),
  ('editorial_remove_access', 'anna', 'pg_temp.writer(''nils'')', null, '"removed"'),
  ('editorial_restore_access', 'anna', 'pg_temp.writer(''nils'')', null, '"state_changed"'),
  ('editorial_declined_text', 'anna', '$A', pg_temp.id(22), '"not_found"'),
  ('access_accounts_to_delete', 'service', '', null, '^answered \[\[\]\]$'),
  ('access_account_check', 'service', 'pg_temp.writer(''nils'')', null, '"keep"'),
  ('access_account_done', 'service', 'pg_temp.writer(''nils'')', null, '^answered'),
  ('access_status', 'service', '', null, '"late": false'),
  ('contributor_accept_terms', 'nils','pg_temp.writer(''nils''), (select version from newest_terms)', null, '"accepted"'),
  ('access_release', 'service', 'pg_temp.fingerprint(''left''), pg_temp.person(''anna'')', null, '^answered'),
  ('commons_caller', 'service', 'pg_temp.person(''anna''), $A', pg_temp.id(11), 'Vanligt 11'),
  ('image_help_start', 'service', 'pg_temp.person(''anna''), ''words'', ''m'', 0.01', null, '"started"'),
  ('image_help_finish', 'service', 'gen_random_uuid(), 1, 1, 0.01', null, '^answered'),
  ('contact_save', 'service', '''tip'', ''Hej'', null, null, ''sv''', null, '"saved"'),
  ('contact_due', 'service', '', null, default),
  ('contact_result', 'service', 'gen_random_uuid(), null', null, '^answered'),
  ('contact_waiting', 'service', '', null, default),
  ('claps_get', 'service', '$A', pg_temp.id(12), '"open"'),
  ('claps_save', 'service', '$A, gen_random_uuid(), 1, repeat(''a'', 64)', pg_temp.id(12), '"saved"'),
  ('claps_take_back', 'service', '$A, gen_random_uuid()', pg_temp.id(12), '"taken_back"'),
  ('draft_material', 'service', 'pg_temp.person(''anna''), (select id from made where name = ''skriv-a''), repeat(''a'', 16), ''sv''', null, '"ready"'),
  ('draft_start', 'service', 'pg_temp.person(''anna''), (select id from made where name = ''skriv-b''), repeat(''b'', 16), ''sv'', 1, ''m'', 0.1',
    null, '"started"'),
  ('draft_writing', 'service', '(select id from made where name = ''run en'')', null, 'true'),
  ('draft_finish', 'service', '(select id from made where name = ''run en''), ''nytt-utkast'', ''Nytt'', null, ''Text'', ''[]'', ''m'', 1, 1, 0.1',
    null, '"done"'),
  ('draft_fail', 'service', '(select id from made where name = ''run en''), ''stopped'', null, null, null, null, null', null, '^answered'),
  ('feed_check_key', 'service', 'repeat(''0'', 64)', null, 'false'),
  ('feed_fail', 'service', '''writing-source'', ''skriv-c'', ''status'', ''500''', null, '^answered'),
  ('feed_known', 'service', '''writing-source''', null, 'skriv-a'),
  ('feed_read_done', 'service', '''writing-source'', array[''skriv-a'', ''skriv-b''], null, null', null, '^answered'),
  ('feed_sources', 'service', '', null, 'writing-source'),
  ('feed_store', 'service', '''writing-source'', pg_temp.analysis(''skriv-c'', ''c'')', null, 'stored'),
  ('article_corrections', 'visitor', '$A', pg_temp.id(12), 'Rättat ord'),
  ('article_dates', 'visitor', '$A', pg_temp.id(12), 'first_published_at'),
  ('article_filter_options', 'visitor', '', null, 'politik|formats'),
  ('article_translations', 'visitor', 'array[$A]', pg_temp.id(16), pg_temp.id(15)::text),
  ('articles_for_reader', 'visitor', '''sv''', null, 'Vanligt 12'),
  ('language_versions', 'visitor', 'array[$A]', pg_temp.id(16), pg_temp.id(15)::text),
  ('search_articles', 'visitor', '$W', pg_temp.id(12), pg_temp.id(12)::text),
  ('search_contributors', 'visitor', '$W || '' skribent''', pg_temp.id(12), default),
  ('search_words', 'visitor', '''ord''', null, default);
insert into calls (name, who, arguments, ordinary, works, shows) values
  ('editorial_records', 'anna', '$A', pg_temp.id(20), 'Hemligrubrik', true),
  ('editorial_past_submissions', 'anna', 'null, null', null, 'Hemligrubrik', true),
  -- Only the function "mail" may ask. The e-mail about a returned text has its headline.
  ('mail_next', 'service', '', null, '"recipient"', true);

-- Everything that is kept about an article.
create function pg_temp.kept(p_id uuid) returns jsonb language sql as $$
  select jsonb_build_array(
    (select to_jsonb(w) from editorial.articles w where w.id = p_id),
    (select to_jsonb(p) from public.articles p where p.id = p_id),
    (select to_jsonb(t) from editorial.contributor_texts t where t.id = p_id),
    (select count(*) from editorial.review_records where text_id = p_id),
    (select count(*) from editorial.article_analyses where article_id = p_id),
    (select count(*) from editorial.article_translations where p_id in (translation_id, original_id)),
    (select count(*) from editorial.article_events where article_id = p_id),
    (select count(*) from editorial.article_removals where article_id = p_id),
    (select count(*) from editorial.article_reports where article_id = p_id),
    (select count(*) from editorial.article_corrections where article_id = p_id),
    (select count(*) from editorial.claps_off where article_id = p_id));
$$;
-- The whole answer of one call about one article, also of an error, and whether it changed the article.
create function pg_temp.about(p_name text, p_who text, p_arguments text, p_article uuid, out answer text, out changed boolean)
language plpgsql as $$
declare
  v_before jsonb := pg_temp.kept(p_article);
  v_call text := format('select jsonb_agg(answer)::text from (select to_jsonb(f) as answer from public.%I(%s) as f) as answers', p_name,
    replace(replace(replace(p_arguments,
      '$A', quote_nullable(p_article) || '::uuid'),
      '$R', coalesce(v_before -> 0 ->> 'revision', v_before -> 2 ->> 'revision', 'null')),
      '$W', quote_literal(coalesce(v_before -> 0 ->> 'headline', ''))));
  v_detail text;
begin
  perform pg_temp.become(p_who);
  execute v_call into answer;
  perform set_config('role', 'none', true);
  changed := pg_temp.kept(p_article) is distinct from v_before;
  raise exception using errcode = 'ZZ001', message = 'answered ' || coalesce(answer, '');
exception when others then
  get stacked diagnostics v_detail = pg_exception_detail;
  answer := case when sqlstate = 'ZZ001' then sqlerrm else concat_ws(' ', 'error', sqlstate, sqlerrm, v_detail) end;
end;
$$;
grant select on made, newest_terms to anon, authenticated, service_role;

select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'trigger'::regtype
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
       and p.proname not in (select name from calls) $$,
  'NFR1.5: every function in the open schema is in the list; a new one has to be tried here'
);
select is_empty(
  $$ select c.name, left(a.answer, 300) from calls c cross join lateral pg_temp.about(c.name, c.who, c.arguments, c.ordinary) as a
     where a.answer !~ c.works or a.answer like 'error%' $$,
  'NFR1.5: each of them works with these values on an ordinary article'
);
select is_empty(
  $$ select c.name, left(a.answer, 300) from calls c cross join lateral pg_temp.about(c.name, c.who, c.arguments, pg_temp.id(20)) as a
     where a.answer ~* 'hemlig(ingress|brodtext)' or (not c.shows and (a.answer ~* 'hemligrubrik'
       or (c.arguments !~ '\$A' and strpos(a.answer, pg_temp.id(20)::text) > 0))) $$,
  'BR6.3, NFR2.1: none of them tells what is in a text that its contributor holds, and only the decisions name it'
);
select is_empty(
  $$ select c.name from calls c cross join lateral pg_temp.about(c.name, c.who, c.arguments, pg_temp.id(20)) as a where a.changed $$,
  'BR6.3: and none of them changes it'
);
select is_empty(
  $$ select c.name, left(a.answer, 300) from calls c cross join lateral pg_temp.about(c.name, c.who, c.arguments, pg_temp.id(20)) as a
     where c.who = 'anna' and c.arguments ~ '\$A' and c.works ~ '"(done|saved)"' and c.name <> 'editorial_prepare_analysis'
       and a.answer !~ '"(not_found|state_changed)"' $$,
  'BR6.3: for the editors'' functions there is no such article any more'
);
select is(
  (select count(*)::integer from public.articles where id = pg_temp.id(20) or headline like 'Hemlig%'), 0, 'NFR2.1: readers have nothing of it'
);
-- Somebody who is invited and has not accepted the terms. Only the functions for invitations know the person.
select is_empty(
  $$ select c.name, left(a.answer, 300) from calls c cross join lateral pg_temp.about(c.name, c.who, c.arguments, c.ordinary) as a
     where c.name !~ '^(access_|editorial_access$)'
       and (a.answer ~* 'inbjuden skribent|writing-left' or strpos(a.answer, pg_temp.writer('left')::text) > 0) $$,
  'entry NFR2.2: nothing else tells about somebody who has not accepted the terms'
);
select is(
  (select count(*)::integer from public.contributors where id = pg_temp.writer('left') or name = 'Inbjuden Skribent'), 0,
  'entry NFR2.2: and the person is not among those that readers can see'
);

-- The protection in the database, with direct writes ---------------------------------------------------------------------------

create function pg_temp.write(p_sql text) returns text language plpgsql as $$
begin
  execute replace(replace(p_sql, '$A', quote_literal(pg_temp.id(20))), '$B', quote_literal(pg_temp.id(13)));
  return 'written';
exception when others then
  return sqlstate || ' ' || sqlerrm;
end;
$$;
select results_eq(
  $$ select nr, pg_temp.write(statement) from unnest(array[
       'update editorial.articles set headline = ''x'' where id = $A',
       'update editorial.articles set from_contributor = null, origin = ''editorial'' where id = $A',
       'insert into public.articles (id, slug, language, headline, body, contributor_id)
          values ($A, ''x'', ''sv'', ''x'', ''x'', ''c9000000-0000-4000-8000-000000000001'')',
       'insert into editorial.article_analyses (article_id, analysis_id, linked_by)
          select $A, id, pg_temp.person(''anna'') from made where name = ''skriv-a''',
       'insert into editorial.article_translations (translation_id, original_id, mark, marked_by, translation_text, original_text)
          values ($B, $A, ''reviewed'', pg_temp.person(''anna''), ''x'', ''x'')',
       'insert into editorial.article_translations (translation_id, original_id, mark, marked_by, translation_text, original_text)
          values ($A, $B, ''reviewed'', pg_temp.person(''anna''), ''x'', ''x'')'
     ]) with ordinality as writes (statement, nr) $$,
  $$ select nr, '22023 A contributor''s article cannot be changed like this: ' || pg_temp.id(20) from generate_series(1::bigint, 6) as nr $$,
  'BR6.3: an article that its contributor holds cannot be changed, published or linked, whoever tries'
);

-- Long lists (NFR7.4) ---------------------------------------------------------------------------------------------------

insert into editorial.contributor_texts (id, contributor_id, headline, body)
select gen_random_uuid(), pg_temp.writer('nils'), 'Text ' || n, 'Bara i texten' from generate_series(1, 200) as n;
select results_eq(
  $$ select jsonb_array_length(list) >= 200, list::text like '%Bara i texten%', list @? '$[*].content.body' from (values
       (pg_temp.does('nils', 'select public.contributor_texts()'))) as answer (list) $$,
  $$ values (true, false, false) $$, 'NFR7.4: a list of 200 texts comes in one call, without the texts themselves'
);
insert into editorial.contributors (id, name, email, message_language, invited_by)
select gen_random_uuid(), 'Skribent ' || n, 'writing-many-' || n || '@example.org', 'sv', pg_temp.person('anna')
from generate_series(1, 200) as n;
select results_eq(
  $$ select jsonb_array_length(list) >= 200, list::text like '%Bara i texten%' from (values
       (pg_temp.does('anna', 'select public.editorial_access()'))) as answer (list) $$,
  $$ values (true, false) $$, 'NFR7.4: as does a list of 200 contributors'
);

select pg_temp.save('nils', 60, null), pg_temp.submit('nils', 60, 1);
select pg_temp.does('service', format('select public.access_forgot(%L, ''sv'', %L)', 'writing-karin@example.org', pg_temp.fingerprint('q')));
-- Taking away the test person after the release: the statements in supabase/README.md, "Invitations and sign-in".
insert into public.contributors (id, slug, name, role, bio, language, visible_from)
values (pg_temp.id(61), 'en-provprofil', 'Provprofil', 'Prov', 'Prov.', 'sv', null);
update editorial.contributors set profile_id = pg_temp.id(61) where id = pg_temp.writer('karin');
create temporary table test_person on commit drop as
  select id, profile_id from editorial.contributors where email = 'writing-karin@example.org';
delete from editorial.outgoing_mail where contributor_id in (select id from test_person);
alter table editorial.articles disable trigger articles_contributor_guard;
delete from editorial.articles where from_contributor in (select id from test_person);
alter table editorial.articles enable trigger articles_contributor_guard;
delete from editorial.review_records
where text_id in (select id from editorial.contributor_texts where contributor_id in (select id from test_person));
delete from editorial.contributor_texts where contributor_id in (select id from test_person);
delete from editorial.access_links where contributor_id in (select id from test_person);
delete from editorial.terms_acceptances where contributor_id in (select id from test_person);
delete from editorial.contributors where id in (select id from test_person);
delete from public.contributors where id in (select profile_id from test_person) and visible_from is null;
select is(
  (select count(*)::integer from editorial.contributors where email = 'writing-karin@example.org')
    + (select count(*)::integer from editorial.articles where from_contributor = pg_temp.writer('karin'))
    + (select count(*)::integer from editorial.contributor_texts where contributor_id = pg_temp.writer('karin'))
    + (select count(*)::integer from public.contributors where id = pg_temp.id(61)), 0,
  'README: a test person can be taken away with everything they wrote'
);
select is(
  pg_temp.write(format('delete from editorial.articles where id = %L', pg_temp.id(60))) || ' '
    || (select state from editorial.contributor_texts where id = pg_temp.id(60)),
  '22023 A contributor''s article cannot be changed like this: ' || pg_temp.id(60) || ' waiting',
  'README: and everybody else''s texts are still there, and still protected'
);

select * from finish();
rollback;
