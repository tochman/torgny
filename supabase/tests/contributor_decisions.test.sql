-- pgTAP tests for what editors decide about contributors' texts (US-0201, the third part): returning, declining,
-- publishing and taking back, the records, the protection in the database, and when a profile is visible. Ids such
-- as BR2.4 are those of that part's rules.
-- Run with: npx supabase start && npx supabase test db supabase/tests/contributor_decisions.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to pass by
-- moving rows back.

begin;

create extension if not exists pgtap with schema extensions;

select plan(73);

-- People and helpers -----------------------------------------------------------------------------------

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('af000000-0000-4000-8000-' || lpad(array_position(
    array['anna', 'bo', 'left', 'nobody', 'karin', 'nils', 'gone'], p_who)::text, 12, '0'))::uuid;
$$;
-- The same person as a contributor, and the profile that is written for them.
create function pg_temp.writer(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'af000000', 'af100000')::uuid;
$$;
create function pg_temp.profile(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'af000000', 'cf000000')::uuid;
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('bf000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      else json_build_object('role', 'authenticated', 'sub', pg_temp.person(p_who))::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' else 'authenticated' end, true);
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
-- The outcome of such a call, or whether something was shown.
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
select pg_temp.person(who), 'deciding-' || who || '@example.org', now(), now()
from unnest(array['anna', 'bo', 'left', 'nobody', 'karin', 'nils', 'gone']) as who;
select editorial.add_editor('deciding-anna@example.org', 'Anna Beslutsredaktör');
select editorial.add_editor('deciding-bo@example.org', 'Bo Beslutsredaktör');
select editorial.add_editor('deciding-left@example.org', 'Slutat Redaktör');
select editorial.remove_editor('deciding-left@example.org');
select editorial.allow_admin('deciding-anna@example.org', true);
insert into editorial.contributors (id, name, email, message_language, account_id, account_made_for_torgny, invited_by, accepted_at)
select pg_temp.writer(who), name, 'deciding-' || who || '@example.org', 'sv', pg_temp.person(who), true, pg_temp.person('anna'), now()
from (values ('karin', 'Karin Kontonamn'), ('nils', 'Nils Kontonamn'), ('gone', 'Borttagen Kontonamn')) as people (who, name);
insert into editorial.terms_acceptances (contributor_id, version)
select id, (select max(version) from editorial.terms_versions) from editorial.contributors where email like 'deciding-%';
select editorial.set_contributor_removed(pg_temp.writer('gone'));

create function pg_temp.content(p_changes jsonb default '{}') returns jsonb language sql as $$
  select '{"language": "sv", "headline": "Byn behövs", "standfirst": "En ingress", "body": "Första stycket.",
    "suggested_format": null, "suggested_section": "politik"}'::jsonb || p_changes;
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select revision from editorial.articles where id = pg_temp.id(p_number);
$$;
create function pg_temp.text_revision(p_number integer) returns integer language sql as $$
  select revision from editorial.contributor_texts where id = pg_temp.id(p_number);
$$;
-- The calls about one text, with its newest version.
create function pg_temp.call(p_action text, p_who text, p_number integer, p_value text default null) returns text language sql as $$
  select case p_action
    when 'save' then format('select public.contributor_save(%L, %L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number), pg_temp.content(coalesce(p_value, '{"headline": "Ändrad"}')::jsonb))
    when 'submit' then format('select public.contributor_submit(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number))
    when 'take_back' then format('select public.contributor_take_back(%L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number))
    when 'read' then format('select public.contributor_text(%L)', pg_temp.id(p_number))
    when 'get' then format('select public.editorial_get(%L)', pg_temp.id(p_number))
    when 'return' then format('select public.editorial_return(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      coalesce(p_value, 'Skäl'))
    when 'decline' then format('select public.editorial_decline(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      coalesce(p_value, 'Skäl'))
    when 'publish' then format('select public.editorial_publish(%L, %L, ''publish'', null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'update' then format('select public.editorial_publish(%L, %L, ''update'', null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'schedule' then format('select public.editorial_publish(%L, %L, ''schedule'', %L)', pg_temp.id(p_number), pg_temp.revision(p_number), p_value)
    when 'reschedule' then format('select public.editorial_publish(%L, %L, ''reschedule'', %L)', pg_temp.id(p_number), pg_temp.revision(p_number), p_value)
    -- What the page for an article sends: everything it was given, with a change.
    when 'edit' then format('select public.editorial_save(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      (select to_jsonb(w) || p_value::jsonb from editorial.articles w where w.id = pg_temp.id(p_number)))
  end;
$$;
create function pg_temp.act(p_who text, p_action text, p_number integer, p_value text default null) returns jsonb language sql as $$
  select pg_temp.does(p_who, pg_temp.call(p_action, p_who, p_number, p_value));
$$;
create function pg_temp.waiting(p_who text, p_number integer, p_changes text default '{}') returns text language sql as $$
  select pg_temp.act(p_who, 'save', p_number, p_changes) ->> 'outcome' || ' ' || (pg_temp.act(p_who, 'submit', p_number) ->> 'outcome');
$$;
create function pg_temp.kinds(p_number integer) returns text language sql as $$
  select string_agg(kind, ' ' order by id) from editorial.review_records where text_id = pg_temp.id(p_number);
$$;
-- Everything that a decision about a text changes.
create function pg_temp.kept(p_number integer) returns jsonb language sql as $$
  select jsonb_build_array(
    (select to_jsonb(w) from editorial.articles w where w.id = pg_temp.id(p_number)),
    (select to_jsonb(p) from public.articles p where p.id = pg_temp.id(p_number)),
    (select to_jsonb(t) from editorial.contributor_texts t where t.id = pg_temp.id(p_number)),
    (select count(*) from editorial.review_records),
    (select count(*) from editorial.article_events),
    (select jsonb_agg(jsonb_build_array(id, visible_from) order by id) from public.contributors));
$$;
create function pg_temp.person_json(p_name text, p_slug text) returns jsonb language sql as $$
  select jsonb_build_object('name', p_name, 'slug', p_slug, 'role', 'Krönikör', 'language', 'sv', 'bio', 'En text.', 'topics', '[]'::jsonb);
$$;

-- Who may call what (NFR1.28, NFR1.29) ------------------------------------------------------------------------

select pg_temp.waiting('karin', 1);
select results_eq(
  $$ select who, string_agg(split_part(pg_temp.attempt(who, call), ' ', 1), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'karin', 'gone', 'left', 'anna']) with ordinality as people (who, nr)
     cross join unnest(array[
       pg_temp.call('return', 'anna', 1), pg_temp.call('decline', 'anna', 1), format('select public.editorial_records(%L)', pg_temp.id(1)),
       'select public.editorial_past_submissions(null, null)',
       format('select public.editorial_connect_profile(%L, %L)', pg_temp.writer('karin'), pg_temp.profile('karin')),
       format('select public.editorial_save_profile(%L, %L, null, %L)', pg_temp.writer('karin'), pg_temp.profile('karin'),
         pg_temp.person_json('Karin', 'karin')),
       pg_temp.call('publish', 'anna', 1)
     ]) with ordinality as calls (call, place)
     group by who, nr order by nr $$,
  $$ select who, case when who = 'anna' then rtrim(repeat('answered ', 7)) else rtrim(repeat('42501 ', 7)) end
     from unnest(array['visitor', 'nobody', 'karin', 'gone', 'left', 'anna']) as who $$,
  'NFR1.28: only somebody who is an editor right now decides, reads the decisions and gives out profiles'
);
select results_eq(
  $$ select who, pg_temp.outcome(who, pg_temp.call('take_back', case when who = 'visitor' then 'karin' else who end, 1))
     from unnest(array['visitor', 'nobody', 'anna', 'gone', 'nils', 'karin']) as who $$,
  $$ values ('visitor', '42501'), ('nobody', '42501'), ('anna', '42501'), ('gone', '42501'), ('nils', 'not_found'), ('karin', 'taken_back') $$,
  'NFR1.29: a text is taken back by the person who wrote it, and does not exist for another contributor'
);
select is(
  pg_temp.outcome('karin', format('select public.contributor_take_back(%L, %L)', pg_temp.writer('nils'), pg_temp.id(1))), '42501',
  'NFR1.29: nor by a page that was opened for somebody else'
);
select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace = 'editorial'::regnamespace and p.proname not in ('is_editor', 'may_remove_image', 'may_open_picture', 'may_add_picture')
       and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')) $$,
  'NFR1.28: none of the functions inside can be called'
);

-- Returning (BR1.2 to BR1.6, BR2.2 to BR2.4) ------------------------------------------------------------------

select results_eq(
  $$ select pg_temp.outcome('anna', format('select public.editorial_return(%L, 1, %L)', pg_temp.id(1), comment))
     from unnest(array[null, '', E' \n\t', repeat('å', 2001), repeat('å', 2000)]) as comment $$,
  $$ values ('comment_missing'), ('comment_missing'), ('comment_missing'), ('comment_missing'), ('done') $$,
  'BR2.2: a comment is needed, of at most 2,000 characters'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{record,kind}', answer #>> '{record,by}', answer #>> '{record,own}'
     from pg_temp.does('anna', format('select public.editorial_return(%L, 7, ''Skäl'')', pg_temp.id(1))) as answer $$,
  $$ values ('conflict', 'submitted', 'Karin Kontonamn', 'false') $$, 'BR2.3: an editor decides about the version they have seen'
);
select is(pg_temp.act('anna', 'return', 1, E' Skriv om\r\nslutet. \n'), '{"outcome": "done"}'::jsonb, 'BR2.4: a text is returned');
select is(
  pg_temp.act('karin', 'read', 1) #- '{saved_at}' #- '{content}',
  jsonb_build_object('id', pg_temp.id(1), 'revision', 2, 'state', 'returned', 'changed_by_editor', false, 'publish_at', null,
    'article_address', null, 'delete_on', null, 'once_public', false, 'taken_down_at', null, 'take_down_unseen', false,
    'change', null, 'changed_by_editors_at', null,
    'record', jsonb_build_object('kind', 'returned', 'at', now(), 'comment', E'Skriv om\nslutet.', 'publish_at', null)),
  'BR2.4, BR3.2: the contributor reads the comment, and not who wrote it'
);
select results_eq(
  $$ select pg_temp.act('anna', 'return', 1, E'Skriv om\nslutet.') ->> 'outcome', pg_temp.kinds(1) $$,
  $$ values ('done', 'submitted returned') $$, 'BR1.4: the same call again answers the same, and adds nothing'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{record,kind}', answer #>> '{record,by}', answer #>> '{record,own}', answer #>> '{record,comment}'
     from (values (1, pg_temp.act('bo', 'return', 1, E'Skriv om\nslutet.')), (2, pg_temp.act('anna', 'return', 1, 'Annat')),
       (3, pg_temp.does('anna', format('select public.editorial_decline(%L, 77, ''Nej'')', pg_temp.id(1))))) as answers (nr, answer)
     order by nr $$,
  $$ values ('state_changed', 'returned', 'Anna Beslutsredaktör', 'false', E'Skriv om\nslutet.'),
       ('state_changed', 'returned', 'Anna Beslutsredaktör', 'true', E'Skriv om\nslutet.'),
       ('state_changed', 'returned', 'Anna Beslutsredaktör', 'true', E'Skriv om\nslutet.') $$,
  'BR1.3, NFR1.30: anybody else gets to know who was first and what was done, also with an old version'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{text,state}', answer #>> '{text,record,comment}'
     from pg_temp.act('karin', 'save', 1, '{"headline": "Byn behövs mer"}') as answer $$,
  $$ values ('saved', 'returned', E'Skriv om\nslutet.') $$, 'W6: a returned text is saved as before, and stays returned with its comment'
);

-- An editor changes a waiting text (BR2.1, NFR1.34, NFR1.36), and it comes back with that.
select pg_temp.act('karin', 'submit', 1);
select results_eq(
  $$ select slug, headline, revision, held_by, saved_by from editorial.articles where id = pg_temp.id(1) $$,
  $$ values ('byn-behovs', 'Byn behövs mer', 3, 'editors', null::uuid) $$, 'BR1.5: it goes into the article it has, at the same address'
);
select is(
  pg_temp.act('anna', 'edit', 1, '{"headline": "Redaktionens rubrik", "format": "interview", "sections": ["eu"], "topic": "Byar",
    "body": "Första stycket.\n\n![En by](https://example.org/by.jpg)", "lead_image_url": "https://example.org/stor.jpg",
    "lead_image_alt": "En stor by", "lead_image_source_url": "https://commons.wikimedia.org/wiki/File:By.jpg",
    "origin": "editorial", "contributor_id": "00000000-0000-4000-8000-000000000001"}') #>> '{outcome}', 'saved',
  'NFR1.34: another label and byline than the contributor''s own are no error'
);
select results_eq(
  $$ select origin, contributor_id from editorial.articles where id = pg_temp.id(1) $$, $$ values ('contributor', null::uuid) $$,
  'BR2.1, AC4.2.4: and are not used'
);
select results_eq(
  $$ select answer #>> '{content,headline}', answer ->> 'changed_by_editor', answer ->> 'state' from pg_temp.act('karin', 'read', 1) as answer $$,
  $$ values ('Byn behövs mer', 'false', 'waiting') $$, 'NFR1.36: the contributor sees nothing of it while the text waits'
);
select is(
  (pg_temp.act('anna', 'get', 1) -> 'submission') - 'records',
  jsonb_build_object('contributor_id', pg_temp.writer('karin'), 'contributor_name', 'Karin Kontonamn', 'state', 'waiting', 'submitted_at', now(),
    'suggested_format', null, 'suggested_section', 'politik', 'profile_missing', true, 'changed', true,
    'contributor_state', 'waiting', 'has_access', true, 'once_public', false, 'can_delete', false, 'changes', '[]'::jsonb),
  'NFR7.40: the page gets whose it is, what was suggested, that a profile is missing and that changes would go along'
);
select results_eq(
  $$ select record ->> 'kind', record ->> 'by', record ->> 'comment'
     from jsonb_array_elements(pg_temp.act('anna', 'get', 1) #> '{submission,records}') with ordinality as r (record, nr) order by nr $$,
  $$ values ('submitted', 'Karin Kontonamn', null), ('returned', 'Anna Beslutsredaktör', E'Skriv om\nslutet.'), ('submitted', 'Karin Kontonamn', null) $$,
  'AC4.3.4: and the earlier decisions with their comments'
);
select pg_temp.act('bo', 'return', 1, 'Bättre nu');
select results_eq(
  $$ select answer #>> '{content,headline}', answer #>> '{content,lead_image_url}', answer ->> 'changed_by_editor', answer #>> '{content,suggested_section}'
     from pg_temp.act('karin', 'read', 1) as answer $$,
  $$ values ('Redaktionens rubrik', 'https://example.org/stor.jpg', 'true', 'politik') $$,
  'BR1.2, AC4.3.3: what an editor saved goes along, and the contributor''s suggestions stay'
);
-- Pictures that were there (NFR7.42, NFR7.43).
select is(
  pg_temp.act('karin', 'submit', 1) ->> 'outcome', 'submitted', 'NFR7.42: an editor''s pictures do not stop the text from being submitted again'
);
select results_eq(
  $$ select format, sections, topic, lead_image_url, lead_image_source_url, contributor_id from editorial.articles where id = pg_temp.id(1) $$,
  $$ values ('interview', '{eu}'::text[], 'Byar', 'https://example.org/stor.jpg', 'https://commons.wikimedia.org/wiki/File:By.jpg', null::uuid) $$,
  'BR1.5, NFR7.43: what editors have chosen stays, also the page a picture came from'
);
select pg_temp.act('karin', 'take_back', 1);
select pg_temp.act('karin', 'save', 1, '{"body": "![En by](https://example.org/by.jpg) och ![En ny](https://example.org/ny.jpg)"}');
select is(
  pg_temp.act('karin', 'submit', 1) -> 'problems', '[{"field": "body", "reason": "image_not_allowed", "detail": null}]'::jsonb,
  'NFR7.42: but a new picture does'
);
select pg_temp.act('karin', 'save', 1, '{"body": "Utan bild."}');
update editorial.contributor_texts set lead_image_url = null, lead_image_alt = null where id = pg_temp.id(1);
select pg_temp.act('karin', 'submit', 1);
select is(
  (select lead_image_source_url from editorial.articles where id = pg_temp.id(1)), null, 'NFR7.43: without the picture its page goes too'
);
select results_eq(
  $$ select answer ->> 'outcome', answer ->> 'changed_by', answer #>> '{record,kind}'
     from pg_temp.does('bo', format('select public.editorial_save(%L, 4, %L)', pg_temp.id(1),
       (select to_jsonb(w) || '{"headline": "Sent"}' from editorial.articles w where id = pg_temp.id(1)))) as answer $$,
  $$ values ('conflict', null, 'submitted') $$, 'W5: a page from before gets a conflict when the text has been submitted again'
);

-- Declining (BR2.5) and taking back (BR3.5) -----------------------------------------------------------------------

select pg_temp.waiting('karin', 2);
select pg_temp.act('anna', 'edit', 2, '{"headline": "Sista rubriken"}');
select is(pg_temp.act('anna', 'decline', 2, 'Passar inte'), '{"outcome": "done"}'::jsonb, 'BR2.5: a text is declined');
select results_eq(
  $$ select answer ->> 'state', answer #>> '{record,comment}', answer #>> '{content,headline}', answer ->> 'changed_by_editor'
     from pg_temp.act('karin', 'read', 2) as answer $$,
  $$ values ('declined', 'Passar inte', 'Sista rubriken', 'true') $$, 'AC4.4.1: the contributor reads the text and the comment'
);

select pg_temp.waiting('karin', 3);
select pg_temp.act('anna', 'edit', 3, '{"standfirst": "Redaktionens ingress"}');
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{text,state}', answer #>> '{text,content,standfirst}', answer #>> '{text,changed_by_editor}',
       answer #>> '{text,record,kind}'
     from (values (1, pg_temp.act('karin', 'take_back', 3)), (2, pg_temp.act('karin', 'take_back', 3))) as answers (nr, answer) order by nr $$,
  $$ select 'taken_back', 'draft', 'Redaktionens ingress', 'true', 'taken_back' from generate_series(1, 2) $$,
  'BR3.5, BR1.4, AC3.2.2: a text is taken back with an editor''s changes, and once'
);
select is(pg_temp.kinds(3), 'submitted taken_back', 'BR3.1: with one record');
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{record,kind}', answer #>> '{record,by}', answer ? 'article'
     from (values (1, pg_temp.act('anna', 'edit', 3, '{"headline": "Sent"}')), (2, pg_temp.act('anna', 'publish', 3))) as answers (nr, answer) order by nr $$,
  $$ select 'state_changed', 'taken_back', 'Karin Kontonamn', false from generate_series(1, 2) $$,
  'BR3.6, AC3.2.4: an editor who has it open is told, and changes nothing'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{text,state}', answer #>> '{text,record,kind}' from pg_temp.act('karin', 'take_back', 2) as answer $$,
  $$ values ('state_changed', 'declined', 'declined') $$, 'AC3.2.3: a decision that came first counts, and the contributor sees it'
);

-- Profiles (BR4.1 to BR4.5) -----------------------------------------------------------------------------------------

create function pg_temp.read_by(p_who text, p_word text) returns text language plpgsql as $$
declare
  v_found text;
begin
  perform pg_temp.become(p_who);
  select concat_ws(' ',
    (select jsonb_agg(c)::text from public.contributors c),
    (select jsonb_agg(a)::text from public.articles a),
    (select jsonb_agg(to_jsonb(f))::text from public.search_contributors(p_word) as f),
    (select jsonb_agg(to_jsonb(f))::text from public.article_filter_options() as f),
    (select jsonb_agg(to_jsonb(f))::text from public.articles_for_reader('sv') as f)
  ) into v_found;
  perform set_config('role', 'none', true);
  return v_found;
end;
$$;
create function pg_temp.visible(p_who text) returns timestamptz language sql as $$
  select visible_from from public.contributors where id = pg_temp.profile(p_who);
$$;

alter table public.contributors disable trigger contributors_set_updated_at;
update public.contributors set updated_at = now() - interval '1 day' where slug = 'bart-ketling';
alter table public.contributors enable trigger contributors_set_updated_at;
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{contributor,hidden}', answer #>> '{contributor,belongs_to}', answer #>> '{contributor,free}'
     from pg_temp.does('anna', format('select public.editorial_save_profile(%L, %L, null, %L)', pg_temp.writer('karin'), pg_temp.profile('karin'),
       '{"name": "Kvastord Byström", "slug": "kvastord-bystrom", "role": "Kvastordskribent", "language": "sv", "bio": "Om kvastord.",
         "topics": ["kvastord"]}')) as answer $$,
  $$ values ('saved', 'true', 'Karin Kontonamn', 'false') $$, 'BR4.2: a profile for a contributor is hidden, and theirs from the start'
);
select results_eq(
  $$ select id, contributor_id from editorial.articles where from_contributor = pg_temp.writer('karin') order by id $$,
  $$ values (pg_temp.id(1), pg_temp.profile('karin')), (pg_temp.id(2), pg_temp.profile('karin')), (pg_temp.id(3), pg_temp.profile('karin')) $$,
  'BR4.5: every text that is not accepted gets the byline, whoever holds it'
);
select results_eq(
  $$ select who, pg_temp.read_by(who, 'kvastord') ~* 'kvastord' from unnest(array['visitor', 'nobody', 'karin']) as who $$,
  $$ values ('visitor', false), ('nobody', false), ('karin', false) $$, 'BR4.1, NFR2.4, NFR2.5: nobody but editors finds a hidden profile, nor its owner'
);
select results_eq(
  $$ select pg_temp.read_by('visitor', 'ketling') ~ 'Bart Ketling', (select count(*)::integer from public.contributors
       where slug in ('bart-ketling', 'torgnys-redaktion', 'torgny-eu-monitor', 'sofia-nilsson') and visible_from is not null) $$,
  $$ values (true, 4) $$, 'BR4.2, NR R-05: those who had a profile before are still visible'
);
select results_eq(
  $$ select profile ->> 'slug', profile ->> 'hidden', profile ->> 'free', profile ? 'visible_from'
     from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_contributors()')) as profile
     where profile ->> 'slug' in ('bart-ketling', 'torgnys-redaktion', 'torgny-eu-monitor', 'kvastord-bystrom') order by 1 $$,
  $$ values ('bart-ketling', 'false', 'true', false), ('kvastord-bystrom', 'true', 'false', false), ('torgny-eu-monitor', 'false', 'false', false),
       ('torgnys-redaktion', 'false', 'false', false) $$,
  'NFR7.45, BR4.4: editors see which profiles are hidden and which are free. Torgny''s own two never are'
);
select is(
  (select person ->> 'profile_id' from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_access()')) as person
   where person ->> 'contributor_id' = pg_temp.writer('karin')::text), pg_temp.profile('karin')::text, 'NFR7.45: and who has which'
);
create function pg_temp.connect(p_who text, p_profile uuid) returns text language sql as $$
  select pg_temp.does('anna', format('select public.editorial_connect_profile(%L, %L)', pg_temp.writer(p_who), p_profile)) ->> 'outcome';
$$;
create function pg_temp.slug(p_slug text) returns uuid language sql as $$ select id from public.contributors where slug = p_slug; $$;
select results_eq(
  $$ select pg_temp.connect('nils', pg_temp.profile('karin')), pg_temp.connect('nils', pg_temp.slug('torgnys-redaktion')),
       pg_temp.connect('nils', pg_temp.slug('torgny-eu-monitor')), pg_temp.connect('nils', pg_temp.id(99)), pg_temp.connect('anna', pg_temp.slug('bart-ketling')),
       pg_temp.connect('karin', pg_temp.profile('karin')) $$,
  $$ values ('profile_taken', 'profile_taken', 'profile_taken', 'not_found', 'not_found', 'done') $$,
  'BR4.4: a profile has one contributor, and the same connection again is no error'
);
select pg_temp.waiting('nils', 10);
select results_eq(
  $$ select pg_temp.connect('nils', pg_temp.slug('bart-ketling')), pg_temp.connect('nils', pg_temp.slug('sofia-nilsson')),
       pg_temp.connect('nils', pg_temp.slug('bart-ketling')) $$,
  $$ values ('done', 'done', 'done') $$, 'BR4.4: until a text is accepted, another profile can be chosen'
);
select results_eq(
  $$ select w.contributor_id = pg_temp.slug('bart-ketling'), w.revision, c.updated_at, c.visible_from <= now()
     from editorial.articles w, public.contributors c where w.id = pg_temp.id(10) and c.slug = 'bart-ketling' $$,
  $$ values (true, 1, now() - interval '1 day', true) $$,
  'NFR7.41, AC5.2.3: the text gets the byline without a new version, and the profile stays as it was'
);
select is(
  pg_temp.outcome('anna', format('select public.editorial_save(%L, 1, %L)', pg_temp.id(10),
    (select to_jsonb(w) || '{"headline": "Ny", "contributor_id": null}' from editorial.articles w where id = pg_temp.id(10)))), 'saved',
  'NFR7.41: an editor who had it open before can still save'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{contributor,hidden}' from pg_temp.does('anna', format('select public.editorial_save_contributor(%L, null, %L)',
       pg_temp.profile('bo'), pg_temp.person_json('Vanlig Person', 'vanlig-person'))) as answer $$,
  $$ values ('saved', 'false') $$, 'BR4.2: a profile that is added in the ordinary way is visible at once'
);
-- A form that is sent again, one that is old, and one for somebody else's profile.
select results_eq(
  $$ select pg_temp.outcome('anna', format('select public.editorial_save_profile(%L, %L, %L, %L)', pg_temp.writer(who), pg_temp.profile(whose),
       at, pg_temp.person_json(name, 'kvastord-bystrom')))
     from (values (1, 'karin', 'karin', now(), 'Nytt Namn'), (2, 'karin', 'karin', now() - interval '1 hour', 'Nytt Namn'),
       (3, 'karin', 'bo', now(), 'Nytt Namn'), (4, 'karin', 'bo', null, 'Nytt Namn'), (5, 'anna', 'nils', null, 'Nytt Namn'), (6, 'karin', 'karin', now(), ''))
       as forms (nr, who, whose, at, name) order by nr $$,
  $$ values ('saved'), ('conflict'), ('not_found'), ('not_found'), ('not_found'), ('problems') $$,
  'BR4.2: the form changes the person''s own profile and no other'
);
-- A hidden byline on Torgny's own (BR4.6).
select pg_temp.does('anna', format('select public.editorial_save(%L, null, %L)', pg_temp.id(50),
  '{"headline": "Redaktionens egen", "slug": "redaktionens-egen", "body": "Text.", "language": "en", "sections": ["politik"]}'));
select is(
  pg_temp.act('anna', 'edit', 50, jsonb_build_object('contributor_id', pg_temp.profile('karin'))::text),
  '{"outcome": "problems", "problems": [{"field": "contributor_id", "reason": "hidden", "detail": null}]}'::jsonb,
  'BR4.6: a hidden profile cannot be the byline of another article'
);
update editorial.articles set contributor_id = pg_temp.profile('karin') where id = pg_temp.id(50);
select is(pg_temp.outcome('anna', pg_temp.call('publish', 'anna', 50)), 'problems', 'BR4.6: nor be published, however it got there');
update editorial.articles set contributor_id = pg_temp.slug('torgnys-redaktion') where id = pg_temp.id(50);

-- Publishing (BR2.6 to BR2.9, BR4.3) -----------------------------------------------------------------------------------

select pg_temp.act('anna', 'return', 1, 'En gång till');
select pg_temp.waiting('karin', 5, '{"headline": "Kvastord i kommunen"}');
select pg_temp.waiting('karin', 6, '{"headline": "Den andra texten"}');
update editorial.contributors set profile_id = null where id = pg_temp.writer('nils');
update editorial.articles set contributor_id = null where id = pg_temp.id(10);
select results_eq(
  $$ select answer ->> 'outcome', answer -> 'problems' from pg_temp.act('anna', 'publish', 10) as answer $$,
  $$ values ('problems', '[{"field": "contributor_id", "reason": "missing", "detail": null}]'::jsonb) $$,
  'BR2.6, AC4.2.3: without a profile nothing becomes public, and the answer says so'
);
select pg_temp.connect('nils', pg_temp.slug('bart-ketling'));

-- When the last step fails, nothing is left of the others (NFR7.37).
create function pg_temp.stop() returns trigger language plpgsql as $$ begin raise exception 'Stopped by the test.'; end; $$;
create temp table before_failure as select pg_temp.kept(5) as kept;
create trigger stopped_by_test before insert on editorial.review_records for each row execute function pg_temp.stop();
select results_eq(
  $$ select action, pg_temp.outcome(who, pg_temp.call(action, who, 5)), pg_temp.kept(5) = (select kept from before_failure)
     from (values ('publish', 'anna'), ('return', 'anna'), ('decline', 'anna'), ('take_back', 'karin')) as calls (action, who) $$,
  $$ values ('publish', 'P0001', true), ('return', 'P0001', true), ('decline', 'P0001', true), ('take_back', 'P0001', true) $$,
  'NFR7.37: a decision that cannot be recorded is not made'
);
drop trigger stopped_by_test on editorial.review_records;

select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{article,state}', answer #>> '{article,submission,state}', answer #>> '{article,submission,changed}'
     from pg_temp.act('anna', 'schedule', 5, (now() + interval '3 days')::text) as answer $$,
  $$ values ('done', 'scheduled', 'accepted', 'false') $$, 'BR2.7: a text with a time is accepted'
);
select results_eq(
  $$ select (select accepted_at from editorial.articles where id = pg_temp.id(5)), pg_temp.visible('karin'), pg_temp.kinds(5),
       (select publish_at from editorial.review_records where text_id = pg_temp.id(5) order by id desc limit 1), text ->> 'state', (text ->> 'publish_at')::timestamptz
     from pg_temp.act('karin', 'read', 5) as text $$,
  $$ values (now(), now() + interval '3 days', 'submitted accepted', now() + interval '3 days', 'scheduled', now() + interval '3 days') $$,
  'BR2.7, BR4.3: in the same step it is recorded, and the profile gets the time'
);
select is(pg_temp.read_by('visitor', 'kvastord') ~* 'kvastord', false, 'NFR2.6, AC5.2.2: which nobody sees before it has come');
select results_eq(
  $$ select answer ->> 'outcome', pg_temp.visible('karin') from pg_temp.act('anna', 'schedule', 6, (now() + interval '1 day')::text) as answer $$,
  $$ values ('done', now() + interval '1 day') $$, 'BR4.3: another text with an earlier time makes the profile visible earlier'
);
select results_eq(
  $$ select answer ->> 'outcome', pg_temp.visible('karin'), pg_temp.kinds(6)
     from pg_temp.act('bo', 'reschedule', 6, (now() + interval '9 days')::text) as answer $$,
  $$ values ('done', now() + interval '3 days', 'submitted accepted time_changed') $$,
  'BR2.8, BR4.3: a new time is recorded, and the earliest that is left counts'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{record,kind}', answer #>> '{record,by}'
     from pg_temp.does('anna', format('select public.editorial_publish(%L, 1, ''publish'')', pg_temp.id(6))) as answer $$,
  $$ values ('conflict', 'time_changed', 'Bo Beslutsredaktör') $$, 'NR R-03: a second editor is told what the first one decided, also about an accepted text'
);
select results_eq(
  $$ select pg_temp.connect('karin', pg_temp.profile('bo')), pg_temp.outcome('anna', format('select public.editorial_save_profile(%L, %L, null, %L)',
       pg_temp.writer('karin'), pg_temp.id(98), pg_temp.person_json('Ny', 'ny-profil'))) $$,
  $$ values ('has_texts', 'has_texts') $$, 'BR4.4: after that the profile is not exchanged'
);
select pg_temp.act('anna', 'edit', 5, '{"headline": "Kvastord i hela kommunen"}');
select pg_temp.act('anna', 'publish', 5);
select results_eq(
  $$ select pg_temp.visible('karin'), pg_temp.kinds(5), answer #>> '{content,headline}', answer ->> 'state', answer ->> 'changed_by_editor'
     from pg_temp.act('karin', 'read', 5) as answer $$,
  $$ values (now(), 'submitted accepted time_changed', 'Kvastord i hela kommunen', 'published', 'false') $$,
  'BR2.8, FR7.10: published before its time, with the version that readers get'
);
select is(
  pg_temp.read_by('visitor', 'kvastord') ~ 'Kvastord Byström' and pg_temp.read_by('visitor', 'kvastord') ~ 'Kvastord i hela kommunen', true,
  'AC5.2.2: the profile and the text are public together'
);
select pg_temp.act('anna', 'edit', 5, '{"body": "Rättat stycke."}');
select results_eq(
  $$ select answer ->> 'outcome', pg_temp.kinds(5), pg_temp.act('karin', 'read', 5) #>> '{content,body}' from pg_temp.act('bo', 'update', 5) as answer $$,
  $$ values ('done', 'submitted accepted time_changed', 'Rättat stycke.') $$, 'BR2.9: later changes reach the contributor''s copy, without a new decision'
);
update public.articles set published_at = now() - interval '2 days' where id = pg_temp.id(5);
select is(pg_temp.visible('karin'), now(), 'BR4.3: a time that has passed is never changed');

-- Every step and every function, in every state (BR1.1, BR2.10, NFR1.31, NFR1.35) -----------------------------------------

select pg_temp.act('karin', 'save', 7);
select pg_temp.waiting('karin', 8);
create temp table states (nr integer, name text, number integer);
insert into states values (1, 'draft', 7), (2, 'waiting', 8), (3, 'returned', 1), (4, 'declined', 2), (5, 'taken back', 3), (6, 'scheduled', 6),
  (7, 'published', 5);
select results_eq(
  $$ select s.name, string_agg(pg_temp.outcome(a.who, pg_temp.call(a.action, a.who, s.number)), ' ' order by a.place)
     from states s cross join (values (1, 'save', 'karin'), (2, 'submit', 'karin'), (3, 'take_back', 'karin'), (4, 'return', 'anna'), (5, 'decline', 'anna'),
       (6, 'publish', 'anna')) as a (place, action, who)
     group by s.nr, s.name order by s.nr $$,
  $$ values ('draft', 'saved submitted state_changed not_found not_found not_found'),
       ('waiting', 'state_changed submitted taken_back done done done'),
       ('returned', 'saved submitted state_changed state_changed state_changed state_changed'),
       ('declined', 'state_changed state_changed state_changed state_changed state_changed state_changed'),
       ('taken back', 'saved submitted taken_back state_changed state_changed state_changed'),
       ('scheduled', 'state_changed state_changed state_changed state_changed state_changed done'),
       ('published', 'state_changed state_changed state_changed state_changed state_changed state_changed') $$,
  'BR1.1: each step leads only from the states it should'
);
select results_eq(
  $$ select f.name, string_agg(pg_temp.outcome('anna', replace(replace(f.call, '$A', quote_literal(pg_temp.id(s.number))), '$R',
         pg_temp.revision(s.number)::text)), ' ' order by s.nr)
     from states s cross join (values
       (1, 'get', 'editorial_get($A)'), (2, 'versions', 'editorial_versions($A)'),
       (3, 'save', 'editorial_save($A, $R, ''{"headline": "Ny", "slug": "ny", "language": "sv", "body": "Text"}'')'),
       (4, 'discard', 'editorial_discard($A, $R)'), (5, 'unpublish', 'editorial_unpublish($A, $R)'), (6, 'archive', 'editorial_archive($A, $R, null)'),
       (7, 'restore', 'editorial_restore($A, $R, null)'), (8, 'delete', 'editorial_delete($A, $R, null)'),
       (9, 'report', 'editorial_add_report($A, ''Fel'', ''2026-12-01'')'), (10, 'correction', 'editorial_publish_correction($A, ''Ord'', ''Fel'', null)'),
       (11, 'translation', 'editorial_translation($A)'), (12, 'mark', format('editorial_set_translation($A, %L, ''reviewed'')', pg_temp.id(50))),
       (13, 'unmark', 'editorial_remove_translation($A)'), (14, 'link', 'editorial_link_analysis($A, gen_random_uuid(), true)'),
       (15, 'withdrawal', 'editorial_handle_withdrawal($A, gen_random_uuid())'), (16, 'review', 'editorial_review_draft($A, ''x'')'),
       (17, 'records', 'editorial_records($A)')
     ) as f0 (nr, name, body) cross join lateral (select f0.nr, f0.name, 'select public.' || f0.body as call) as f
     where s.name in ('waiting', 'returned', 'declined', 'scheduled', 'published')
     group by f.nr, f.name order by f.nr $$,
  $$ values ('get', 'shown answered nothing answered nothing shown shown'), ('versions', 'empty empty empty shown shown'),
       ('save', 'saved state_changed state_changed saved slug_locked'), ('discard', 'state_changed state_changed state_changed done done'),
       ('unpublish', 'state_changed state_changed state_changed done done'), ('archive', 'state_changed state_changed state_changed done done'),
       ('restore', 'not_archived state_changed state_changed not_archived not_archived'),
       ('delete', 'not_archived state_changed state_changed not_archived state_changed'),
       ('report', 'state_changed state_changed state_changed done done'), ('correction', 'state_changed state_changed state_changed not_published done'),
       ('translation', 'not_found not_found not_found done done'), ('mark', 'state_changed state_changed state_changed done done'),
       ('unmark', 'state_changed state_changed state_changed done done'), ('link', 'state_changed state_changed state_changed not_found not_found'),
       ('withdrawal', 'state_changed state_changed state_changed not_found not_found'), ('review', 'state_changed state_changed state_changed not_found not_found'),
       ('records', 'done done done done done') $$,
  'NFR1.31, NFR1.33, NFR1.35: what each function for editors answers for a text that waits, is returned, declined, scheduled and published'
);
select results_eq(
  $$ select article ->> 'id' from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_list()')) as article
     where article ->> 'id' like 'bf000000%' order by 1 $$,
  $$ select pg_temp.id(n)::text from unnest(array[5, 6, 50]) as n $$, 'BR3.4: only accepted texts are among the editors'' articles'
);

-- The protection in the database, with direct writes (NFR1.32, NFR7.47) -------------------------------------------------------

create function pg_temp.write(p_sql text, p_number integer) returns text language plpgsql as $$
begin
  execute replace(p_sql, '$A', quote_literal(pg_temp.id(p_number)));
  raise exception using errcode = 'ZZ001', message = 'written';
exception
  when sqlstate 'ZZ001' then return 'written';
  when others then
    return case when sqlstate = '22023' and sqlerrm = 'A contributor''s article cannot be changed like this: ' || pg_temp.id(p_number) then 'refused'
      else sqlstate || ' ' || sqlerrm end;
end;
$$;
select results_eq(
  $$ select w.name, string_agg(pg_temp.write(w.statement, s.number), ' ' order by s.nr)
     from states s cross join (values
       (1, 'whose', format('update editorial.articles set from_contributor = %L where id = $A', pg_temp.writer('nils'))),
       (2, 'nobody''s', 'update editorial.articles set from_contributor = null, origin = ''editorial'' where id = $A'),
       (3, 'another''s byline', format('update editorial.articles set contributor_id = %L where id = $A', pg_temp.slug('bart-ketling'))),
       (4, 'no byline', 'update editorial.articles set contributor_id = null where id = $A'),
       (5, 'content', 'update editorial.articles set headline = ''x'' where id = $A'),
       (6, 'to the editors', 'update editorial.articles set headline = ''x'', held_by = ''editors'' where id = $A'),
       (7, 'deleting', 'delete from editorial.articles where id = $A'),
       (8, 'publishing', format('insert into public.articles (id, slug, language, headline, body, sections, origin, contributor_id, status, published_at)
          values ($A, ''x'', ''sv'', ''x'', ''x'', ''{ideer}'', ''contributor'', %L, ''published'', now())
          on conflict (id) do update set headline = excluded.headline', pg_temp.profile('karin'))),
       (9, 'publishing as ours', format('insert into public.articles (id, slug, language, headline, body, sections, origin, contributor_id, status, published_at)
          values ($A, ''x'', ''sv'', ''x'', ''x'', ''{ideer}'', ''editorial'', %L, ''published'', now())
          on conflict (id) do update set origin = excluded.origin', pg_temp.profile('karin'))),
       (10, 'an analysis', 'insert into editorial.article_analyses (article_id, analysis_id, linked_by) values ($A, gen_random_uuid(), pg_temp.person(''anna''))'),
       (11, 'a translation', format('insert into editorial.article_translations (translation_id, original_id, mark, marked_by, translation_text, original_text)
          values ($A, %L, ''reviewed'', pg_temp.person(''anna''), ''x'', ''x'')', pg_temp.id(50)))
     ) as w (nr, name, statement)
     where s.name in ('waiting', 'returned', 'declined', 'published')
     group by w.nr, w.name order by w.nr $$,
  $$ values ('whose', 'refused refused refused refused'), ('nobody''s', 'refused refused refused refused'),
       ('another''s byline', 'refused refused refused refused'), ('no byline', 'written written written written'),
       ('content', 'written refused refused written'), ('to the editors', 'written written written written'),
       ('deleting', 'refused written written refused'), ('publishing', 'written refused refused written'),
       ('publishing as ours', 'refused refused refused refused'), ('an analysis', 'refused refused refused refused'),
       ('a translation', 'refused refused refused written') $$,
  'NFR1.32: the guard, for a text that waits, is returned, declined and published'
);
select results_eq(
  $$ select pg_temp.write('delete from public.articles where id = $A', 5),
       pg_temp.write(format('update editorial.articles set from_contributor = %L, origin = ''contributor'' where id = $A', pg_temp.writer('karin')), 50),
       pg_temp.write(format('insert into editorial.articles (id, slug, headline, origin, from_contributor, contributor_id)
         values ($A, ''x'', ''x'', ''contributor'', %L, %L)', pg_temp.writer('karin'), pg_temp.slug('bart-ketling')), 97) $$,
  $$ values ('refused', 'refused', 'refused') $$,
  'NFR1.32: nor is a public row deleted, an article made a contributor''s afterwards, or one made with another''s byline'
);

-- The other side of a returned text is deleted (ND R-01).
select pg_temp.act('anna', 'publish', 50);
select pg_temp.act('anna', 'edit', 8, jsonb_build_object('format', 'opposing_view', 'paired_article_id', pg_temp.id(50))::text);
select pg_temp.act('anna', 'return', 8);
select pg_temp.does('anna', format('select public.editorial_archive(%L, %s, null)', pg_temp.id(50), pg_temp.revision(50)));
select results_eq(
  $$ select (select paired_article_id from editorial.articles where id = pg_temp.id(8)),
       pg_temp.does('anna', format('select public.editorial_delete(%L, %s, null)', pg_temp.id(50), pg_temp.revision(50))) ->> 'outcome' $$,
  $$ values (pg_temp.id(50), 'done') $$, 'ND R-01: an article can be deleted although a returned text is its other side'
);
select results_eq(
  $$ select paired_article_id, held_by from editorial.articles where id = pg_temp.id(8) $$, $$ values (null::uuid, 'contributor') $$,
  'ND R-01: which then has none'
);

-- What the answers say (BR3.2, BR3.3, BR4.7, NFR1.36, NFR2.3, NFR2.6) ---------------------------------------------------------------

select results_eq(
  $$ select answer ->> 'headline', answer ->> 'contributor_name', answer ->> 'state',
       (select string_agg(record ->> 'kind', ' ' order by nr) from jsonb_array_elements(answer -> 'records') with ordinality as r (record, nr)), answer::text ~ 'ingress'
     from pg_temp.does('anna', format('select public.editorial_records(%L)', pg_temp.id(3))) as answer $$,
  $$ values ('Byn behövs', 'Karin Kontonamn', 'draft', 'submitted taken_back', false) $$,
  'BR3.3, AC4.1.4: editors see what was decided about a text they don''t have, and not what it says'
);
select is(
  pg_temp.outcome('anna', format('select public.editorial_records(%L)', pg_temp.id(7))), 'not_found', 'W7: a draft that was never submitted is not known'
);
select results_eq(
  $$ select text ->> 'id', text ->> 'kind', answer ->> 'more', text::text ~ 'ingress'
     from pg_temp.does('anna', 'select public.editorial_past_submissions(null, null)') as answer, lateral jsonb_array_elements(answer -> 'texts') with ordinality as t (text, nr)
     order by nr $$,
  $$ values (pg_temp.id(8)::text, 'returned', 'false', false), (pg_temp.id(1)::text, 'returned', 'false', false), (pg_temp.id(3)::text, 'taken_back', 'false', false),
       (pg_temp.id(2)::text, 'declined', 'false', false) $$,
  'BR3.3: what has left Inkommet, the newest first'
);
update editorial.review_records set at = now() - interval '13 months' where text_id = pg_temp.id(2);
select is(
  jsonb_array_length(pg_temp.does('anna', 'select public.editorial_past_submissions(null, null)') -> 'texts'), 3, 'BR3.3: and not after 12 months'
);
select is_empty(
  $$ select n from generate_series(1, 8) as n cross join lateral pg_temp.act('karin', 'read', n) as text
     where text::text ~ 'Beslutsredaktör|"by"|"own"' or strpos(text::text, pg_temp.person('anna')::text) > 0 or strpos(text::text, pg_temp.person('bo')::text) > 0
     union all
     select 0 where pg_temp.does('karin', 'select public.contributor_texts()')::text ~ 'Beslutsredaktör|"by"|"own"' $$,
  'BR3.2, NFR1.36: a contributor never gets an editor''s name or id'
);
select is(
  pg_temp.read_by('visitor', 'byn') ~ 'Kontonamn|Passar inte|deciding-', false, 'BR4.7, NFR2.6: no name of an account, no address and no comment is public'
);
select results_eq(
  $$ select p.proname::text collate "default" from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'editorial'::regnamespace) and (p.prosecdef or p.pronamespace = 'editorial'::regnamespace)
       and p.prosrc ~ 'public\.contributors\y' order by 1 $$,
  $$ values ('byline_json'), ('delete_profile'), ('draft_finish'), ('due'), ('editorial_connect_profile'), ('editorial_contributors'), ('editorial_list'),
       ('editorial_save_contributor'), ('editorial_save_profile'), ('image_is_used'), ('is_hidden_profile'), ('remove_access'), ('set_visible_from'), ('writer_name') $$,
  'NFR2.3: these read profiles past the rule for readers. A new one must be for editors only, for the person''s own, or repeat the rule'
);

-- Many texts (NFR7.31) ------------------------------------------------------------------------------------------------------------

insert into editorial.contributor_texts (id, contributor_id, language, headline, state)
select pg_temp.id(1000 + n), pg_temp.writer('nils'), 'sv', 'Text ' || n, case when n <= 100 then 'waiting' else 'returned' end
from generate_series(1, 500) as n;
insert into editorial.articles (id, slug, language, headline, origin, from_contributor, held_by)
select pg_temp.id(1000 + n), 'manga-' || n, 'sv', 'Text ' || n, 'contributor', pg_temp.writer('nils'), case when n <= 100 then 'editors' else 'contributor' end
from generate_series(1, 500) as n;
insert into editorial.review_records (text_id, kind, actor, at, revision, headline, comment)
select pg_temp.id(1000 + n), case when step % 2 = 1 then 'submitted' else 'returned' end, pg_temp.writer('nils'),
  now() - make_interval(hours => 600 - n, mins => 10 * (5 - step)), step, 'Text ' || n, case when step % 2 = 0 then 'Skäl' end
from generate_series(1, 500) as n cross join generate_series(1, 4) as step
where step < 4 or n > 100
order by step, n;
analyze editorial.contributor_texts, editorial.articles, editorial.review_records;
create function pg_temp.seconds(p_call text) returns numeric language plpgsql as $$
declare
  v_start timestamptz := clock_timestamp();
begin
  perform pg_temp.does('anna', p_call);
  return extract(epoch from clock_timestamp() - v_start);
end;
$$;
select results_eq(
  $$ select pg_temp.seconds('select public.editorial_waiting()') < 1, pg_temp.seconds('select public.editorial_past_submissions(null, null)') < 1,
       (pg_temp.does('anna', 'select public.editorial_waiting()') ->> 'count')::integer $$,
  $$ values (true, true, 101) $$, 'NFR7.31: both lists answer within a second with 500 texts and 2,000 records'
);
create temp table pages as
with first_page as (select pg_temp.does('anna', 'select public.editorial_past_submissions(null, null)') as page),
second_page as (
  select pg_temp.does('anna', format('select public.editorial_past_submissions(%L, %L)', page #>> '{texts,19,at}', page #>> '{texts,19,record_id}')) as page from first_page
)
select 1 as nr, page from first_page union all select 2, page from second_page;
select results_eq(
  $$ select (select string_agg(jsonb_array_length(page -> 'texts') || ' ' || (page ->> 'more'), ', ' order by nr) from pages),
       (select count(distinct text ->> 'id')::integer from pages, jsonb_array_elements(page -> 'texts') as text) $$,
  $$ values ('20 true, 20 true', 40) $$, 'BR3.3: 20 at a time, and none twice'
);
-- Whether they can be read through their indexes: a small table is otherwise read from end to end.
set local enable_seqscan = off;
discard plans;
create temp table scans as
select name, pg_stat_get_xact_numscans(('editorial.' || name)::regclass) as times
from unnest(array['contributor_texts_state_idx', 'review_records_left_idx']) as name;
select pg_temp.does('anna', 'select public.editorial_waiting()'), pg_temp.does('anna', 'select public.editorial_past_submissions(null, null)');
select is_empty(
  $$ select name from scans where pg_stat_get_xact_numscans(('editorial.' || name)::regclass) <= times $$,
  'NFR7.31: and through their indexes'
);

select * from finish();
rollback;
