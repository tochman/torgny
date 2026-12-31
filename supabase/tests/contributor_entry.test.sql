-- pgTAP tests for getting in as a contributor (US-0201, the second part): the terms, whose account it is, which
-- e-mail an invitation gives, and links for a forgotten password. Ids such as BR2.3 are those of that part's rules.
-- Run with: npx supabase start && npx supabase test db supabase/tests/contributor_entry.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to pass by
-- moving rows back.

begin;

create extension if not exists pgtap with schema extensions;

select plan(56);

-- People and helpers -----------------------------------------------------------------------------------

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('ae000000-0000-4000-8000-' || lpad(array_position(array['anna', 'eva', 'nobody', 'karin', 'nils', 'gone', 'blocked',
    'both', 'invited', 'own', 'unconfirmed', 'tried', 'chosen', 'moved', 'again', 'x', 'y'], p_who)::text, 12, '0'))::uuid;
$$;
create function pg_temp.writer(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'ae000000', 'ae100000')::uuid;
$$;
create function pg_temp.address(p_who text) returns text language sql as $$ select 'entry-' || p_who || '@example.org'; $$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('be000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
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

-- Accounts. "tried" has one that Torgny made in a try that was interrupted, and "own" one from elsewhere.
insert into auth.users (id, email, email_confirmed_at, created_at, raw_app_meta_data)
select pg_temp.person(who), pg_temp.address(who), case when who <> 'unconfirmed' then now() end, now(),
  case when who in ('tried', 'chosen', 'karin') then jsonb_build_object('torgny_contributor', pg_temp.writer(who)) else '{}' end
from unnest(array['anna', 'eva', 'nobody', 'karin', 'nils', 'gone', 'blocked', 'both', 'own', 'unconfirmed', 'tried', 'chosen', 'moved']) as who;
select editorial.add_editor(pg_temp.address(who), 'Redaktör ' || who) from unnest(array['anna', 'eva', 'both']) as who;
-- People with access, who have accepted the terms.
insert into editorial.contributors (id, name, email, message_language, account_id, account_made_for_torgny, invited_by, accepted_at)
select pg_temp.writer(who), 'Skribent ' || who, pg_temp.address(who), 'sv', pg_temp.person(who), true, pg_temp.person('anna'), now()
from unnest(array['karin', 'nils', 'gone', 'blocked', 'both', 'moved']) as who;
insert into editorial.terms_acceptances (contributor_id, version)
select id, (select max(version) from editorial.terms_versions) from editorial.contributors where email like 'entry-%';
-- People who are invited. "chosen" has chosen a password with the link.
insert into editorial.contributors (id, name, email, message_language, account_id, account_made_for_torgny, invited_by)
select pg_temp.writer(who), 'Skribent ' || who, pg_temp.address(who), 'en', case when who = 'chosen' then pg_temp.person(who) end,
  who = 'chosen', pg_temp.person('anna')
from unnest(array['invited', 'own', 'unconfirmed', 'tried', 'chosen']) as who;
select editorial.set_contributor_removed(pg_temp.writer(who)) from unnest(array['gone', 'moved']) as who;
update auth.users set banned_until = now() + interval '1 day' where id = pg_temp.person('blocked');

create function pg_temp.newest() returns date language sql as $$ select max(version) from editorial.terms_versions; $$;
create function pg_temp.accept(p_who text, p_version date, p_for text default null) returns text language sql as $$
  select format('select public.contributor_accept_terms(%L, %L)', pg_temp.writer(coalesce(p_for, p_who)), p_version);
$$;
create function pg_temp.save(p_who text, p_number integer, p_revision integer, p_headline text default 'Byn') returns text language sql as $$
  select format('select public.contributor_save(%L, %L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), p_revision,
    jsonb_build_object('language', 'sv', 'headline', p_headline, 'standfirst', 'Kort.', 'body', 'Ett ord.'));
$$;
create function pg_temp.submit(p_who text, p_number integer, p_revision integer) returns text language sql as $$
  select format('select public.contributor_submit(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number), p_revision);
$$;
-- Who the tool says that somebody is, and what it says about the terms.
create function pg_temp.me(p_who text) returns text language sql as $$
  select concat_ws(' ', me ->> 'role', me #>> '{terms,must_accept}', me #>> '{terms,first}')
  from pg_temp.does(p_who, 'select public.tool_me()') as me;
$$;
create function pg_temp.forgot(p_address text, p_code text, p_language text default 'en') returns jsonb language sql as $$
  select pg_temp.does('service', format('select public.access_forgot(%L, %L, %L)', p_address, p_language, pg_temp.fingerprint(p_code)));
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
create function pg_temp.resend(p_who text, p_code text) returns jsonb language sql as $$
  select pg_temp.does('service', format('select public.access_resend(%L, %L, %L)', pg_temp.person('anna'), pg_temp.writer(p_who),
    pg_temp.fingerprint(p_code)));
$$;
create function pg_temp.invite(p_who text, p_address text, p_code text) returns jsonb language sql as $$
  select pg_temp.does('service', format('select public.access_invite(%L, %L, ''Ny'', %L, ''sv'', %L)', pg_temp.person('anna'),
    pg_temp.writer(p_who), p_address, pg_temp.fingerprint(p_code)));
$$;
create function pg_temp.sign_in(p_who text) returns void language sql as $$
  insert into auth.sessions (id, user_id, created_at, updated_at) values (gen_random_uuid(), pg_temp.person(p_who), now(), now());
$$;
create function pg_temp.sign_ins(p_who text) returns integer language sql as $$
  select count(*)::integer from auth.sessions where user_id = pg_temp.person(p_who);
$$;

-- Who may call what ---------------------------------------------------------------------------------------

select is_empty(
  $$ select t.relname, r.name from pg_class t cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where t.oid in ('editorial.terms_versions'::regclass, 'editorial.terms_acceptances'::regclass)
       and (has_table_privilege(r.name, t.oid, 'select, insert, update, delete') or not t.relrowsecurity) $$,
  'NFR1.27: no role can reach the new tables, and row security is on'
);
select results_eq(
  $$ select who, split_part(pg_temp.attempt(who, pg_temp.accept(case who when 'visitor' then 'karin' else who end, pg_temp.newest())), ' ', 1)
     from unnest(array['visitor', 'nobody', 'gone', 'blocked', 'both', 'anna', 'unconfirmed', 'chosen', 'own', 'karin']) as who $$,
  $$ values ('visitor', '42501'), ('nobody', '42501'), ('gone', '42501'), ('blocked', '42501'), ('both', '42501'), ('anna', '42501'),
       ('unconfirmed', '42501'), ('chosen', 'answered'), ('own', 'answered'), ('karin', 'answered') $$,
  'BR1.4, BR2.5: only somebody who is invited or has access may accept the terms'
);
select results_eq(
  $$ select who, pg_temp.attempt(who, format('select public.access_forgot(%L, ''sv'', %L)', pg_temp.address('karin'), pg_temp.fingerprint('a')))
     from unnest(array['visitor', 'nobody', 'gone', 'karin', 'anna']) as who $$,
  $$ values ('visitor', '42501'), ('nobody', '42501'), ('gone', '42501'), ('karin', '42501'), ('anna', '42501') $$,
  'NFR1.16: only the server may make a link for a password'
);
select is_empty(
  $$ select p.proname, r.name from pg_proc p cross join unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where p.pronamespace = 'editorial'::regnamespace and has_function_privilege(r.name, p.oid, 'execute')
       and p.proname in ('account_contributor', 'terms_missing', 'password_address', 'address_fingerprint', 'lock_link') $$,
  'BR2.3: nobody from outside can ask who an account belongs to'
);

-- Whose account it is (BR2.3, BR2.5) ---------------------------------------------------------------------------

select results_eq(
  $$ select who, pg_temp.me(who) from unnest(array['karin', 'chosen', 'own', 'tried', 'unconfirmed', 'nobody', 'gone', 'blocked', 'moved',
       'both', 'anna']) as who $$,
  $$ values ('karin', 'contributor false false'), ('chosen', 'contributor true true'), ('own', 'contributor true true'),
       ('tried', 'contributor true true'), ('unconfirmed', 'none'), ('nobody', 'none'), ('gone', 'none'), ('blocked', 'none'),
       ('moved', 'none'), ('both', 'editor'), ('anna', 'editor') $$,
  'BR2.3: an account belongs to who it is tied to, or to who is invited with its confirmed address'
);
select is(
  pg_temp.does('own', 'select public.tool_me()'),
  jsonb_build_object('role', 'contributor', 'contributor_id', pg_temp.writer('own'), 'name', 'Skribent own', 'language', 'en',
    'byline', '{"name": "Skribent own", "slug": null, "role": null, "portrait_url": null, "portrait_alt": null}'::jsonb,
    'terms', jsonb_build_object('must_accept', true, 'version', pg_temp.newest()::text, 'first', true)),
  'BR1.2: the tool gets to know which version, and that it is the first time'
);
select results_eq(
  $$ select who, string_agg(pg_temp.attempt(who, call), ' ' order by place) from unnest(array['chosen', 'own']) as who
     cross join lateral unnest(array['select public.contributor_texts()', format('select public.contributor_text(%L)', pg_temp.id(1)),
       pg_temp.save(who, 1, null), pg_temp.submit(who, 1, 1)]) with ordinality as calls (call, place)
     group by who order by who $$,
  $$ values ('chosen', '42501 42501 42501 42501'), ('own', '42501 42501 42501 42501') $$,
  'BR1.6: until the terms are accepted the first time, nothing about texts can be done'
);
-- The account gets another address, and somebody else's account gets the one that was invited.
update auth.users set email = pg_temp.address('x') where id = pg_temp.person('own');
select is(pg_temp.me('own'), 'none', 'BR2.3: only the address that the account has now counts');
update auth.users set email = pg_temp.address('own') where id = pg_temp.person('own');
-- An account that is tied to somebody whose access is removed gets the address of a new invitation.
update auth.users set email = pg_temp.address('again') where id = pg_temp.person('moved');
insert into editorial.contributors (id, name, email, message_language, invited_by)
values (pg_temp.writer('again'), 'Skribent again', pg_temp.address('again'), 'sv', pg_temp.person('anna'));
select results_eq(
  $$ select pg_temp.me('moved'), pg_temp.attempt('moved', pg_temp.accept('again', pg_temp.newest())) $$, $$ values ('none', '42501') $$,
  'BR2.3, ID R-02: an account that is tied to somebody never belongs to anybody else'
);

-- Which e-mail (BR2.2, BR2.4) ---------------------------------------------------------------------------------------

select results_eq(
  $$ select who, pg_temp.resend(who, 'mail ' || who) - 'name' - 'email' - 'language'
     from unnest(array['invited', 'tried', 'own', 'unconfirmed', 'chosen']) as who $$,
  $$ values ('invited', '{"outcome": "send", "mail": "link"}'::jsonb), ('tried', '{"outcome": "send", "mail": "link"}'),
       ('own', '{"outcome": "send", "mail": "sign_in"}'), ('unconfirmed', '{"outcome": "send", "mail": "sign_in"}'),
       ('chosen', '{"outcome": "send", "mail": "sign_in"}') $$,
  'BR2.2: who has a password already is asked to sign in, and who was interrupted gets a link'
);
select pg_temp.sent('mail ' || who) from unnest(array['invited', 'own']) as who;
select is(
  (select count(distinct item - 'contributor_id' - 'name' - 'email')::integer
   from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_access()')) as item
   where item ->> 'email' in (pg_temp.address('invited'), pg_temp.address('own'))), 1,
  'BR2.4: the list says the same about both'
);
select is((select count(*)::integer from editorial.code_mails where purpose = 'invitation'), 5, 'BR2.4: and both are counted');
select results_eq(
  $$ select pg_temp.invite('x', pg_temp.address('x'), 'x') ->> 'mail', pg_temp.invite('y', pg_temp.address('nobody'), 'y') ->> 'mail' $$,
  $$ values ('link', 'sign_in') $$, 'BR2.2: the same when somebody is invited the first time'
);
-- An address that belongs to somebody else's account now.
delete from editorial.contributors where id = pg_temp.writer('again');
update auth.users set email = pg_temp.address('y') where id = pg_temp.person('nils');
select results_eq(
  $$ select answer ->> 'outcome', (answer ->> 'contributor_id')::uuid from (values (pg_temp.invite('again', pg_temp.address('again'), 'z')),
       (pg_temp.invite('again', pg_temp.address('y'), 'z'))) as answers (answer) $$,
  $$ values ('was_removed', pg_temp.writer('moved')), ('already_active', pg_temp.writer('nils')) $$,
  'ID R-05: the answer is about the contributor who has the account, so that nobody stays invited for ever'
);
select is((select count(*)::integer from editorial.contributors where id = pg_temp.writer('again')), 0, 'ID R-05: and nobody is invited');
update auth.users set email = pg_temp.address('nils') where id = pg_temp.person('nils');

-- Who gets a link for a password (BR3.2) ------------------------------------------------------------------------------

create temp table asked as
select who, pg_temp.attempt('service', format('select public.access_forgot(%L, ''en'', %L)', pg_temp.address(who), pg_temp.fingerprint('q'))) as answer
from unnest(array['anna', 'both', 'karin', 'chosen', 'nobody', 'gone', 'blocked', 'invited', 'own', 'tried', 'unconfirmed', 'moved', 'again']) as who;
select results_eq(
  $$ select who, substr(answer, 10)::jsonb from asked where answer like '%"send"%' order by who $$,
  $$ values
       ('anna', jsonb_build_object('outcome', 'send', 'email', pg_temp.address('anna'), 'language', 'en', 'id', pg_temp.person('anna'))),
       ('both', jsonb_build_object('outcome', 'send', 'email', pg_temp.address('both'), 'language', 'en', 'id', pg_temp.person('both'))),
       ('chosen', jsonb_build_object('outcome', 'send', 'email', pg_temp.address('chosen'), 'language', 'en', 'id', pg_temp.writer('chosen'))),
       ('karin', jsonb_build_object('outcome', 'send', 'email', pg_temp.address('karin'), 'language', 'sv', 'id', pg_temp.writer('karin'))) $$,
  'BR3.2: editors and people who are tied to an account get one, a contributor in their own language'
);
select results_eq(
  $$ select count(*)::integer, count(distinct answer)::integer, min(answer) from asked where answer not like '%"send"%' $$,
  $$ values (9, 1, 'answered {"outcome": "no_access"}') $$,
  'BR3.2, NFR4.9: nobody else does, also not an address that the account had before, and nothing says why'
);

-- The limits (BR3.6, NFR9.4, NFR9.5) -----------------------------------------------------------------------------------

select results_eq(
  $$ select pg_temp.forgot(' Entry-KARIN@example.org ', 'k' || n) ->> 'outcome' from generate_series(1, 4) as n $$,
  $$ values ('send'), ('send'), ('send'), ('limit') $$, 'NFR9.4: an account gets three links in 24 hours, and not a fourth'
);
select is(
  (select count(distinct made_at)::integer from editorial.access_links where account_id = pg_temp.person('karin')), 3,
  'NFR9.7: two links never have the same time'
);
select is(
  (select max(valid_until - made_at) < interval '1 hour 1 second' and min(valid_until - made_at) >= interval '1 hour'
   from editorial.access_links where account_id = pg_temp.person('karin')), true, 'BR3.3: a link is valid for one hour'
);
insert into editorial.code_mails (purpose) select 'password' from generate_series(1, 6);
select results_eq(
  $$ select pg_temp.forgot(pg_temp.address('anna'), 'a1') ->> 'outcome', pg_temp.forgot(pg_temp.address('eva'), 'e1') ->> 'outcome',
       pg_temp.forgot(pg_temp.address('nobody'), 'n1') ->> 'outcome' $$,
  $$ values ('send', 'limit', 'no_access') $$, 'NFR9.4: the tenth e-mail for a password is sent, and the eleventh is not'
);
delete from editorial.access_links where contributor_id = pg_temp.writer('invited');
select is(pg_temp.resend('invited', 'i1') ->> 'outcome', 'send', 'NFR9.5: invitations have a limit of their own');
insert into editorial.code_mails (purpose) select 'invitation' from generate_series(1, 20);
update editorial.code_mails set at = now() - interval '24 hours' where purpose = 'password';
select results_eq(
  $$ select pg_temp.forgot(pg_temp.address('eva'), 'e2') ->> 'outcome', pg_temp.resend('own', 'i2') ->> 'outcome' $$,
  $$ values ('send', 'limit') $$, 'NFR9.5: and those do not stop passwords'
);
select is((select count(*)::integer from editorial.code_mails where purpose = 'password'), 1, 'NFR9.4: after 24 hours there is room again');
delete from editorial.access_links where purpose = 'password';
delete from editorial.code_mails;

-- Links for a password (BR3.3 to BR3.5) ----------------------------------------------------------------------------------

create temp table before as select to_jsonb(c) as contributor from editorial.contributors c where c.id = pg_temp.writer('karin');
select pg_temp.forgot(pg_temp.address('karin'), 'p1');
select is(pg_temp.opened('p1'), 'password', 'BR3.3: a link is opened as one for a password');
select is(
  pg_temp.reserve('p1', 'x'),
  jsonb_build_object('outcome', 'reserved', 'purpose', 'password', 'contributor_id', pg_temp.writer('karin'),
    'email', pg_temp.address('karin'), 'account', 'ours', 'account_id', pg_temp.person('karin')),
  'BR3.4: it is about the account that it names'
);
select pg_temp.forgot(pg_temp.address('karin'), 'p2');
select pg_temp.sent('p2', 'http_500');
select is(pg_temp.reserve('p2', 'y') ->> 'outcome', 'busy', 'NFR1.19: only one link for an account is in use at a time');
select pg_temp.forgot(pg_temp.address('karin'), 'p3');
select pg_temp.sent('p3');
select results_eq(
  $$ select pg_temp.opened('p1'), pg_temp.opened('p2'), pg_temp.opened('p3') $$, $$ values ('password', 'invalid stopped', 'password') $$,
  'NFR7.24, ND R-01: an e-mail that is sent stops the older links, but not one that is in use'
);
select pg_temp.sign_in('karin'), pg_temp.sign_in('karin'), pg_temp.sign_in('nils');
select is(
  pg_temp.finish('p1', 'x', 'nils'), '{"outcome": "invalid", "reason": "other_account", "may_delete": false}'::jsonb,
  'BR3.4: it cannot be finished for another account'
);
select is(pg_temp.reserve('p1', 'x') ->> 'outcome', 'reserved', 'BR3.3: a link that was let go of can be used again');
select pg_temp.sign_in('karin');
select is(pg_temp.finish('p1', 'x', 'karin'), '{"outcome": "done"}'::jsonb, 'BR3.3: the link is used up');
select results_eq(
  $$ select pg_temp.sign_ins('karin'), pg_temp.sign_ins('nils') $$, $$ values (0, 1) $$,
  'BR3.5: every sign-in of the account has ended, and nobody else''s'
);
select results_eq(
  $$ select pg_temp.opened('p1'), pg_temp.opened('p3'), pg_temp.reserve('p1', 'x') ->> 'reason' $$,
  $$ values ('invalid used', 'invalid stopped', 'used') $$, 'ID R-04: it works once, and stops the other links of the account'
);
select is(
  (select to_jsonb(c) from editorial.contributors c where c.id = pg_temp.writer('karin')), (select contributor from before),
  'NFR1.20: nothing about the contributor is changed'
);
delete from editorial.access_links where purpose = 'password';

-- A failed e-mail stops nothing.
select pg_temp.forgot(pg_temp.address('nils'), 'n2');
select pg_temp.sent('n2');
select pg_temp.forgot(pg_temp.address('nils'), 'n3');
select pg_temp.sent('n3', 'http_500');
select is(pg_temp.opened('n2'), 'password', 'NFR7.24: a link that was sent works until a newer one has been sent');
-- An older answer that arrives late stops only what is older than itself.
select pg_temp.sent('n3');
select pg_temp.forgot(pg_temp.address('nils'), 'n4');
select results_eq(
  $$ select pg_temp.opened('n2'), pg_temp.opened('n3'), pg_temp.opened('n4') $$, $$ values ('invalid stopped', 'password', 'password') $$,
  'NR R-03: a newer link is never stopped by an older e-mail'
);
-- The address of the account changes after the e-mail was sent.
select pg_temp.reserve('n4', 'x');
update auth.users set email = pg_temp.address('y') where id = pg_temp.person('nils');
select results_eq(
  $$ select pg_temp.opened('n3'), pg_temp.reserve('n3', 'x') ->> 'reason' $$, $$ values ('invalid closed', 'closed') $$,
  'NFR1.18: a link that went to another address than the account has now does not work'
);
select is(
  pg_temp.finish('n4', 'x', 'nils'), '{"outcome": "invalid", "reason": "closed", "may_delete": false}'::jsonb,
  'NFR1.18: also when it happens while the password is being chosen'
);
select is(pg_temp.sign_ins('nils'), 0, 'ND R-01: and the sign-ins are ended, since the password has been changed by then');
select results_eq(
  $$ select answer ->> 'outcome' from (values (pg_temp.forgot(pg_temp.address('nils'), 'n5')), (pg_temp.forgot(pg_temp.address('y'), 'n5')))
     as answers (answer) $$,
  $$ values ('no_access'), ('limit') $$, 'NFR1.16: the old address gives nothing, and the limit follows the account'
);
update auth.users set email = pg_temp.address('nils') where id = pg_temp.person('nils');
delete from editorial.access_links where purpose = 'password';

-- Access that is removed, time, and an account that disappears.
select pg_temp.forgot(pg_temp.address(who), 'r ' || who) from unnest(array['eva', 'chosen', 'karin']) as who;
update editorial.editors set removed_at = now() where user_id = pg_temp.person('eva');
select editorial.set_contributor_removed(pg_temp.writer('chosen'));
update auth.users set banned_until = now() + interval '1 day' where id = pg_temp.person('karin');
select results_eq(
  $$ select pg_temp.opened('r eva'), pg_temp.opened('r chosen'), pg_temp.opened('r karin') $$,
  $$ values ('invalid closed', 'invalid stopped', 'invalid closed') $$, 'BR3.2: the access is checked again when the link is used'
);
update editorial.editors set removed_at = null where user_id = pg_temp.person('eva');
update editorial.contributors set removed_at = null where id = pg_temp.writer('chosen');
update auth.users set banned_until = null where id = pg_temp.person('karin');
select is(pg_temp.opened('r eva'), 'password', 'BR3.2: an editor''s link works without a contributor');
update editorial.access_links set valid_until = now() where fingerprint = pg_temp.fingerprint('r eva');
select is(pg_temp.opened('r eva'), 'invalid old', 'BR3.3: and not after its time');
select throws_ok(
  $$ insert into editorial.access_links (fingerprint, purpose, valid_until) values (repeat('a', 64), 'password', now()) $$, '23514', null,
  'BR3.4: a link for a password always names its account'
);

-- Accepting the terms (BR1.3, BR1.4, BR2.3) ------------------------------------------------------------------------------------

select is(pg_temp.attempt('karin', pg_temp.accept('karin', pg_temp.newest(), 'nils')), '42501', 'NR R-01: nobody accepts for somebody else');
select is(
  pg_temp.does('own', pg_temp.accept('own', pg_temp.newest() - 1)), '{"outcome": "newer_version"}'::jsonb,
  'BR1.3: a version that is not the newest cannot be accepted'
);
select is(pg_temp.me('own'), 'contributor true true', 'BR1.3, BR1.8: and nothing is saved');
create temp table account_before as select to_jsonb(u) as account from auth.users u where u.id = pg_temp.person('own');
select pg_temp.does(who, pg_temp.accept(who, pg_temp.newest())) from unnest(array['own', 'chosen', 'tried']) as who;
select results_eq(
  $$ select c.email, c.account_id, c.account_made_for_torgny, c.accepted_at, a.version, a.accepted_at
     from editorial.contributors c join editorial.terms_acceptances a on a.contributor_id = c.id
     where c.id in (pg_temp.writer('own'), pg_temp.writer('chosen'), pg_temp.writer('tried')) order by c.email $$,
  $$ select pg_temp.address(who), pg_temp.person(who), who <> 'own', now(), pg_temp.newest(), now()
     from unnest(array['chosen', 'own', 'tried']) as who $$,
  'BR1.4, NFR1.24: the version and the time are saved, and the account is tied and marked by who made it'
);
select is(
  (select to_jsonb(u) from auth.users u where u.id = pg_temp.person('own')), (select account from account_before),
  'BR2.1: the account itself is the same before and after'
);
update editorial.contributors set accepted_at = now() - interval '1 day' where id = pg_temp.writer('own');
update editorial.terms_acceptances set accepted_at = now() - interval '1 day' where contributor_id = pg_temp.writer('own');
select is(pg_temp.does('own', pg_temp.accept('own', pg_temp.newest())), '{"outcome": "accepted"}'::jsonb, 'NFR7.20: accepting twice is fine');
select results_eq(
  $$ select c.accepted_at, a.accepted_at from editorial.contributors c join editorial.terms_acceptances a on a.contributor_id = c.id
     where c.id = pg_temp.writer('own') $$,
  $$ values (now() - interval '1 day', now() - interval '1 day') $$, 'BR1.4: and keeps the first time'
);

-- New versions while somebody writes (BR1.2, BR1.7) ------------------------------------------------------------------------------

select pg_temp.does('karin', pg_temp.save('karin', 1, null));
insert into editorial.terms_versions values (pg_temp.newest() + 1, false);
select results_eq(
  $$ select pg_temp.me('karin'), pg_temp.does('karin', pg_temp.save('karin', 1, 1, 'Två')) ->> 'outcome' $$,
  $$ values ('contributor false false', 'saved') $$, 'BR1.2: a small new version asks nobody'
);
insert into editorial.terms_versions values (pg_temp.newest() + 1, true);
select results_eq(
  $$ select pg_temp.me('karin'), pg_temp.does('karin', call) from unnest(array[pg_temp.save('karin', 1, 2, 'Tre'), pg_temp.submit('karin', 1, 2),
       pg_temp.save('karin', 1, 1, repeat('a', 400)), pg_temp.submit('karin', 99, 1)]) as call $$,
  $$ select 'contributor true false', '{"outcome": "terms_required"}'::jsonb from generate_series(1, 4) $$,
  'BR1.2, NFR1.25: an important one stops saving and submitting, and nothing is said about the text'
);
select results_eq(
  $$ select t.headline, t.state, pg_temp.does('karin', 'select public.contributor_texts()') #>> '{0,content,headline}'
     from editorial.contributor_texts t where t.id = pg_temp.id(1) $$,
  $$ values ('Två', 'draft', 'Två') $$, 'BR1.7: the text is as it was, and can be read'
);
insert into editorial.terms_versions values (pg_temp.newest() + 1, false);
select pg_temp.does('karin', pg_temp.accept('karin', pg_temp.newest()));
select results_eq(
  $$ select pg_temp.me('karin'), pg_temp.does('karin', pg_temp.save('karin', 1, 2, 'Tre')) ->> 'outcome',
       pg_temp.does('karin', pg_temp.submit('karin', 1, 3)) ->> 'outcome' $$,
  $$ values ('contributor false false', 'saved', 'submitted') $$, 'BR1.2: a later version counts too, and then the work goes on'
);
update editorial.terms_versions set must_be_accepted = false;
insert into editorial.contributors (id, name, email, message_language, account_id, invited_by)
values (pg_temp.writer('again'), 'Skribent again', pg_temp.address('again'), 'sv', pg_temp.person('nobody'), pg_temp.person('anna'));
select is(pg_temp.me('nobody'), 'contributor true true', 'ND R-05: somebody new accepts them also when no version is marked');

select * from finish();
rollback;
