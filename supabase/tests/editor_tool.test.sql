-- pgTAP tests for the editor tool: who may do what (FR1.4-FR1.6, NFR1), saving (FR3),
-- publishing and scheduling (FR5.3, FR7), contributors (FR8) and the record (FR9).
-- Run with: npx supabase start && npx supabase test db supabase/tests/editor_tool.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is
-- made to pass by moving a scheduled article's date back.

begin;

create extension if not exists pgtap with schema extensions;

select plan(104);

-- People -----------------------------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('e0000000-0000-4000-8000-000000000001', 'test-editor@example.org', now(), now()),
  ('e0000000-0000-4000-8000-000000000002', 'test-second@example.org', now(), now()),
  ('e0000000-0000-4000-8000-000000000003', 'test-nobody@example.org', now(), now()),
  ('e0000000-0000-4000-8000-000000000004', 'test-removed@example.org', now(), now()),
  ('e0000000-0000-4000-8000-000000000005', 'test-deleted@example.org', now(), now()),
  ('e0000000-0000-4000-8000-000000000006', 'test-blocked@example.org', now(), now()),
  ('e0000000-0000-4000-8000-000000000007', 'unconfirmed@example.org', null, now());

select lives_ok(
  $$ select editorial.add_editor(email, 'Test ' || email) from auth.users
     where email like 'test-%@example.org' and email <> 'test-nobody@example.org' $$,
  'FR1.5: an administrator adds editors by e-mail address'
);
select lives_ok($$ select editorial.remove_editor(' TEST-removed@example.org ') $$, 'FR1.5: and removes them');
select throws_ok(
  $$ select editorial.add_editor('test-unknown@example.org', 'X') $$, 'P0001', null,
  'FR1.5: only somebody with an account can become an editor'
);
select throws_ok(
  $$ select editorial.add_editor('unconfirmed@example.org', 'X') $$, 'P0001',
  'That account is not confirmed. If you did not create it yourself, delete it and create a new one.',
  'FR1.5: nor an account that somebody signed up for without confirming it'
);
delete from auth.users where email = 'test-deleted@example.org';
update auth.users set banned_until = now() + interval '1 day' where email = 'test-blocked@example.org';

-- Everything below is done as one of them, as the API does it. "visitor" has not signed in.
create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      else json_build_object('role', 'authenticated', 'sub', 'e0000000-0000-4000-8000-00000000000' || case p_who
        when 'editor' then '1' when 'second' then '2' when 'nobody' then '3'
        when 'removed' then '4' when 'deleted' then '5' when 'blocked' then '6' end)::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' else 'authenticated' end, true);
$$;

-- Calls every public.editorial_* function with nothing but nulls. A function that checks
-- anything before who is calling gives another answer than "refused". New functions are
-- included by themselves.
create function pg_temp.call_all() returns table (name text, answer text) language plpgsql as $$
declare
  f record;
  v_result text;
begin
  for f in
    select p.proname, (select string_agg('null::' || format_type(t, null), ', ') from unnest(p.proargtypes) as t) as args
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'editorial\_%'
  loop
    name := f.proname;
    begin
      execute format('select public.%I(%s)::text', f.proname, coalesce(f.args, '')) into v_result;
      answer := coalesce('answered ' || v_result, 'nothing');
    exception
      when insufficient_privilege then answer := 'refused';
      when others then answer := 'error ' || sqlstate;
    end;
    return next;
  end loop;
end;
$$;

-- How many rows a statement changes. Refused and "no rows" are equally good for a test that
-- nothing can be changed.
create function pg_temp.changed(p_sql text) returns integer language plpgsql as $$
declare
  v_count integer;
begin
  execute p_sql;
  get diagnostics v_count = row_count;
  return v_count;
exception when insufficient_privilege then
  return 0;
end;
$$;

-- Access (NFR1) -------------------------------------------------------------------------------

select is(
  (select count(*)::integer from pg_proc where pronamespace = 'public'::regnamespace and proname like 'editorial\_%'),
  45,
  'NFR1: the tool has forty-five functions; a new one needs tests here'
);

select pg_temp.become('visitor');
select is_empty($$ select * from pg_temp.call_all() where answer <> 'refused' $$, 'NFR1: a visitor is refused by every function');
select pg_temp.become('nobody');
select is_empty(
  $$ select * from pg_temp.call_all() where answer <> case name when 'editorial_me' then 'nothing' else 'refused' end $$,
  'FR1.4, NFR1: a signed-in person who is not an editor is refused by every function'
);
select pg_temp.become('removed');
select is_empty(
  $$ select * from pg_temp.call_all() where answer <> case name when 'editorial_me' then 'nothing' else 'refused' end $$,
  'FR1.6, NFR1: a removed editor is refused by every function, also with a valid sign-in'
);
select pg_temp.become('deleted');
select is_empty(
  $$ select * from pg_temp.call_all() where answer <> case name when 'editorial_me' then 'nothing' else 'refused' end $$,
  'FR1.6, NFR1: and so is a deleted user'
);
select pg_temp.become('blocked');
select is_empty(
  $$ select * from pg_temp.call_all() where answer <> case name when 'editorial_me' then 'nothing' else 'refused' end $$,
  'FR1.6, NFR1: and a blocked user'
);
reset role;
update auth.users set banned_until = null, deleted_at = now() where email = 'test-blocked@example.org';
select pg_temp.become('blocked');
select is(public.editorial_me(), null, 'FR1.6, NFR1: and a user who is marked as deleted');
select pg_temp.become('editor');
select is_empty($$ select * from pg_temp.call_all() where answer = 'refused' $$, 'NFR1: an editor is refused by none of them');
select is(public.editorial_me(), 'Test test-editor@example.org', 'FR1.4: an editor gets their name');

reset role;
select is_empty(
  $$ select r.rolname, t.relname, p.privilege
     from pg_class t
     cross join (select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) as r
     cross join unnest(array['select', 'insert', 'update', 'delete', 'truncate']) as p (privilege)
     where t.relnamespace = 'editorial'::regnamespace and t.relkind in ('r', 'v', 'm', 'p')
       and has_table_privilege(r.rolname, t.oid, p.privilege) $$,
  'NFR1, FR9.3: no role can read or change any table in "editorial"'
);
select is_empty(
  $$ select relname from pg_class
     where relnamespace = 'editorial'::regnamespace and relkind = 'r' and not relrowsecurity $$,
  'NFR1: and row security is on for all of them'
);
select results_eq(
  $$ select has_schema_privilege('anon', 'editorial', 'usage'), has_schema_privilege('authenticated', 'editorial', 'create') $$,
  $$ values (false, false) $$,
  'NFR1: a visitor cannot reach the schema, and nobody can add to it'
);
select results_eq(
  $$ select p.proname::text collate "default" from pg_proc p
     where p.pronamespace = 'editorial'::regnamespace
       and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))
     order by 1 $$,
  $$ values ('is_editor'), ('may_add_picture'), ('may_open_picture'), ('may_remove_image') $$,
  'NFR1, FR1.5: is_editor and the three for the storage rules are the only functions there that anybody can run, so nobody can add themselves'
);
select is_empty(
  $$ select p.proname from pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.proname like 'editorial\_%'
       and (not p.prosecdef or not coalesce(p.proconfig @> array['search_path=""'], false)
            or has_function_privilege('anon', p.oid, 'execute')) $$,
  'NFR1: every function has a fixed search path, and the public key may run none of them'
);

-- Nobody, not even an editor, writes to the public tables or reads past the functions.
select pg_temp.become(who) from (values ('editor')) as people (who);
select throws_ok('select * from editorial.articles', '42501', null, 'NFR1: an editor cannot read the working versions directly');
select throws_ok('select * from editorial.editors', '42501', null, 'FR9.3: nor who the editors are');

create function pg_temp.writes() returns integer language sql as $$
  select
    pg_temp.changed($q$ insert into public.articles (slug, language, headline, body, contributor_id)
      select 'intrang', 'sv', 'X', 'Y', id from public.contributors limit 1 $q$)
    + pg_temp.changed($q$ update public.articles set headline = 'X' $q$)
    + pg_temp.changed($q$ delete from public.articles $q$)
    + pg_temp.changed($q$ insert into public.contributors (slug, name, role, bio) values ('intrang', 'X', 'Y', 'Z') $q$)
    + pg_temp.changed($q$ update public.contributors set name = 'X' $q$)
    + pg_temp.changed($q$ delete from public.contributors $q$)
    + pg_temp.changed($q$ insert into editorial.editors (user_id, name)
      values ('e0000000-0000-4000-8000-000000000003', 'X') $q$)
    + pg_temp.changed($q$ update editorial.editors set removed_at = null $q$);
$$;
create function pg_temp.uploads(p_name text) returns integer language sql as $$
  select pg_temp.changed(format('insert into storage.objects (bucket_id, name) values (%L, %L)', 'images', p_name));
$$;

select is(pg_temp.writes(), 0, 'NFR1: an editor cannot write to the public tables either, only through the functions');
select pg_temp.become('visitor');
select is(pg_temp.writes(), 0, 'NFR1: a visitor can write to nothing');
select is(pg_temp.uploads('00000000-0000-4000-8000-000000000001.webp'), 0, 'NFR1, FR5: nor upload an image');
select pg_temp.become('nobody');
select is(pg_temp.writes(), 0, 'NFR1, FR1.5: a signed-in person who is not an editor can write to nothing, or become an editor');
select is(pg_temp.uploads('00000000-0000-4000-8000-000000000002.webp'), 0, 'NFR1, FR5: nor upload an image');
select pg_temp.become('removed');
select is(pg_temp.writes(), 0, 'NFR1: a removed editor can write to nothing, or come back');
select is(pg_temp.uploads('00000000-0000-4000-8000-000000000003.webp'), 0, 'NFR1, FR5: nor upload an image');
select pg_temp.become('deleted');
select is(pg_temp.writes() + pg_temp.uploads('00000000-0000-4000-8000-000000000004.webp'), 0, 'NFR1: and a deleted user neither');

-- Images (FR5) ----------------------------------------------------------------------------------

select pg_temp.become('editor');
select is(pg_temp.uploads('00000000-0000-4000-8000-000000000005.webp'), 1, 'FR5.1: an editor can upload an image');
select is(
  pg_temp.uploads('min-semester.webp') + pg_temp.uploads('00000000-0000-4000-8000-000000000006.svg')
    + pg_temp.uploads('mapp/00000000-0000-4000-8000-000000000007.webp'),
  0,
  'FR5.2: only under a random name, as JPEG or WebP'
);
select is_empty($$ select 1 from storage.objects where bucket_id = 'images' $$, 'FR5: nobody can list the images, not even an editor');
reset role;
select results_eq(
  $$ select public, file_size_limit::integer, allowed_mime_types from storage.buckets where id = 'images' $$,
  $$ values (true, 5242880, array['image/jpeg', 'image/webp']) $$,
  'FR5.2: images have public addresses, and only JPEG and WebP of at most 5 MB are stored'
);
select results_eq(
  $$ select cmd from pg_policies where schemaname = 'storage' and tablename = 'objects' and (qual ~ 'images' or with_check ~ 'images') order by cmd $$,
  $$ values ('DELETE'), ('INSERT'), ('SELECT') $$,
  'FR5: there is no rule for replacing images; reading and deleting are only for files listed by a permanent delete (US-0612, article_archive.test.sql)'
);

-- The articles that were there before the tool -----------------------------------------------------

select is_empty(
  $$ select p.slug from public.articles p
     left join editorial.articles w on w.id = p.id
     left join editorial.article_events e on e.article_id = p.id and e.action = 'imported'
     where w.id is null or e.content ->> 'body' is distinct from p.body or editorial.has_changes(w, p) $$,
  'FR9.2: every article from before the tool has a working version that is the same, and a kept copy'
);
select is(editorial.import_articles(), 0, 'FR9.2: importing again adds nothing');

-- Saving (FR3) ------------------------------------------------------------------------------------------

insert into public.contributors (id, slug, name, role, bio)
values ('c0000000-0000-4000-8000-000000000001', 'verktyg-skribent', 'Verktyg Skribent', 'Testare', 'Text');

create function pg_temp.article(p_changes jsonb default '{}') returns jsonb language sql as $$
  select '{
    "headline": "Verktygsprov", "slug": "verktygsprov", "body": "Ordet verktygsordet.", "language": "en",
    "contributor_id": "c0000000-0000-4000-8000-000000000001", "sections": ["politik"], "topic": "Verktygsprov"
  }'::jsonb || p_changes;
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('a0000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
-- The current revision, so that a test about something else does not need to count.
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select (public.editorial_get(pg_temp.id(p_number)) ->> 'revision')::integer;
$$;

select pg_temp.become('editor');
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{article,state}', answer #>> '{article,created_by}', answer #>> '{article,language}'
     from public.editorial_save(pg_temp.id(1), null, '{"headline": "Bara en rubrik", "slug": "bara-en-rubrik"}') as answer $$,
  $$ values ('saved', 'draft', 'Test test-editor@example.org', null) $$,
  'FR3.3, FR3.2: a draft needs only a headline, and no language is guessed'
);
select results_eq(
  $$ select answer ->> 'outcome', answer -> 'problems' -> 0 ->> 'field'
     from public.editorial_save(pg_temp.id(2), null, '{"headline": " ", "slug": "x"}') as answer $$,
  $$ values ('problems', 'headline') $$,
  'FR3.3: but it needs that'
);
select throws_ok(
  $$ select public.editorial_save(pg_temp.id(2), null, '{"headline": "Hemligt", "slug": "x", "language": "de"}') $$,
  '22023', 'A field has a value that is not allowed.',
  'NFR8: a value that the table refuses gives an error without the text of the draft'
);
select is(
  public.editorial_save(pg_temp.id(1), null, '{"headline": "Bara en rubrik", "slug": "bara-en-rubrik"}') #>> '{article,revision}',
  '1',
  'FR3.7: the same save sent again, after a lost answer, is neither a copy nor a conflict'
);
select is(
  public.editorial_save(pg_temp.id(1), 1, '{"headline": "Ny rubrik", "slug": "bara-en-rubrik"}') #>> '{article,revision}',
  '2',
  'FR3.8: every save gets a new revision'
);
select pg_temp.become('second');
select results_eq(
  $$ select answer ->> 'outcome', answer ->> 'changed_by'
     from public.editorial_save(pg_temp.id(1), 1, '{"headline": "Överskriven", "slug": "bara-en-rubrik"}') as answer $$,
  $$ values ('conflict', 'Test test-editor@example.org') $$,
  'FR3.8: a save of an older revision is refused, and says who saved'
);
select is(public.editorial_get(pg_temp.id(1)) ->> 'headline', 'Ny rubrik', 'FR3.8: and nothing is overwritten');

select is(
  public.editorial_save(pg_temp.id(3), null, '{"headline": "X", "slug": "bara-en-rubrik"}') ->> 'outcome',
  'slug_taken', 'FR3.4: an address that the editor has chosen is refused when it is taken'
);
select is(
  public.editorial_save(pg_temp.id(3), null, '{"headline": "X", "slug": "bara-en-rubrik", "slug_proposed": true}') #>> '{article,slug}',
  'bara-en-rubrik-2', 'FR3.4: a proposed one gets a number'
);
select is(
  public.editorial_save(pg_temp.id(4), null, '{"headline": "X", "slug": "torgnys-redaktion-finns", "origin": "sponsored"}') ->> 'outcome',
  'origin_protected', 'FR3.5: the tool cannot set the label for sponsored content'
);
reset role;
update editorial.articles set origin = 'sponsored' where id = pg_temp.id(3);
select pg_temp.become('second');
select is(
  public.editorial_save(pg_temp.id(3), 1, '{"headline": "X", "slug": "bara-en-rubrik-2", "origin": "editorial"}') ->> 'outcome',
  'origin_protected', 'FR3.5: nor remove it'
);
select is(
  public.editorial_save(pg_temp.id(3), 1, '{"headline": "Y", "slug": "bara-en-rubrik-2", "origin": "sponsored"}') #>> '{article,origin}',
  'sponsored', 'FR3.5: the article can be changed otherwise, and keeps it'
);
select throws_ok(
  $$ select public.editorial_save(pg_temp.id(5), null, pg_temp.article('{"slug": "x-y", "language": "de"}')) $$,
  '22023', null, 'FR3.2: an unknown language is refused'
);

-- What can be published (FR5.3, FR7.1, FR7.2) ---------------------------------------------------------------

reset role;
-- src/editorial/publishCheck.test.ts reads these lines, so that the check in the tool and the one
-- here are tested with the same cases. Keep each case on its own lines in this form.
create temp table publish_base as select
  '{"headline": "Rubrik", "body": "Text.", "language": "sv", "contributor_id": "c0000000-0000-4000-8000-000000000001", "sections": ["eu"], "lead_image_url": "/a.webp", "lead_image_alt": "Alt"}'::jsonb as article;
create temp table publish_cases (place serial, name text, changes jsonb, problems text);
insert into publish_cases (name, changes, problems) values
  ('a complete article', '{}', ''),
  ('no headline', '{"headline": " "}', 'headline missing'),
  ('a headline of only non-breaking spaces', '{"headline": "  "}', 'headline missing'),
  ('no text', '{"body": " \n "}', 'body missing'),
  ('no language', '{"language": null}', 'language missing'),
  ('no contributor', '{"contributor_id": null}', 'contributor_id missing'),
  ('no section', '{"sections": []}', 'sections missing'),
  ('a lead image without alt text', '{"lead_image_alt": null}', 'lead_image_alt missing'),
  ('a lead image on an address that the site cannot show', '{"lead_image_url": "http://example.org/a.jpg"}', 'lead_image_url image_invalid http://example.org/a.jpg'),
  ('a lead image on another server without https', '{"lead_image_url": "//example.org/a.jpg"}', 'lead_image_url image_invalid //example.org/a.jpg'),
  ('no lead image', '{"lead_image_url": null, "lead_image_alt": null}', ''),
  ('an image in the text', '{"body": "Ett.\n\n![Alt](https://example.org/a.webp) Text | Foto: X\n\nTvå."}', ''),
  ('an image in the text without alt text', '{"body": "Ett.\n\n![ ](/b.webp) Text"}', 'body image_alt_missing /b.webp'),
  ('an image in the text with a bad address', '{"body": "![Alt](//example.org/b.webp)"}', 'body image_invalid ![Alt](//example.org/b.webp)'),
  ('an image inside a paragraph', '{"body": "Text ![Alt](/b.webp) mer text"}', 'body image_misplaced ![Alt](/b.webp)'),
  ('good links', '{"body": "[a](https://example.org/x_(y)) [b](/eu) [c](mailto:a@example.org) [d](/) [e](http://example.org)"}', ''),
  ('bad links', '{"body": "[a](javascript:alert(1)) och [b](//example.org)\n\n- [c](example.org)\n- [d](/\\example.org)\n- [e](data:text/html,x)"}', 'body link_invalid javascript:alert(1); body link_invalid //example.org; body link_invalid example.org; body link_invalid /\example.org; body link_invalid data:text/html,x'),
  ('brackets that are no link', '{"body": "Han sa [sic] (och skrattade)."}', ''),
  ('everything missing at once', '{"headline": "", "body": "", "language": null, "contributor_id": null, "sections": [], "lead_image_alt": ""}', 'headline missing; body missing; language missing; contributor_id missing; sections missing; lead_image_alt missing');

select is(
  (
    select coalesce(string_agg(concat_ws(' ', p ->> 'field', p ->> 'reason', p ->> 'detail'), '; ' order by nth), '')
    from jsonb_array_elements(editorial.publish_problems(jsonb_populate_record(null::editorial.articles, b.article || c.changes)))
      with ordinality as problem (p, nth)
  ),
  c.problems,
  'FR7.1, FR7.2, FR5.3: ' || c.name
)
from publish_cases c cross join publish_base b
order by c.place;

-- Publishing (FR7) ---------------------------------------------------------------------------------------------

-- What a visitor sees of the test articles in every way there is to ask: the table, search, the
-- values for the filters, and the count per author.
create function pg_temp.seen(p_slug text) returns text language plpgsql as $$
declare
  v_seen text;
  v_role text := current_setting('role');
begin
  perform set_config('role', 'anon', true);
  select concat_ws(' ',
    (select count(*) from public.articles where slug = p_slug),
    (select total from public.search_articles('verktygsordet')),
    (select ('Verktygsprov' = any(topics))::text from public.article_filter_options('politik', null)),
    (select count(*) from public.articles where contributor_id = 'c0000000-0000-4000-8000-000000000001')
  ) into v_seen;
  perform set_config('role', v_role, true);
  return v_seen;
end;
$$;

select pg_temp.become('editor');
select is(public.editorial_save(pg_temp.id(10), null, pg_temp.article()) ->> 'outcome', 'saved', 'FR3.1: a complete article is saved');
select is(pg_temp.seen('verktygsprov'), '0 0 false 0', 'NFR1: a draft is seen nowhere');

select results_eq(
  $$ select public.editorial_publish(pg_temp.id(1), 2, 'publish') ->> 'outcome',
            jsonb_array_length(public.editorial_publish(pg_temp.id(1), 2, 'publish') -> 'problems') $$,
  $$ values ('problems', 4) $$,
  'FR7.1: an incomplete article is not published, and everything that is missing is said at once'
);
select is(
  public.editorial_publish(pg_temp.id(10), 1, 'schedule', now()) ->> 'outcome',
  'time_passed', 'FR7.3: a time that is not in the future is refused, not published at once'
);
select is(
  public.editorial_publish(pg_temp.id(10), 1, 'schedule', 'infinity') ->> 'outcome',
  'time_invalid', 'FR7.3: and so is a time that will never come'
);
select is(
  public.editorial_publish(pg_temp.id(10), 7, 'publish') ->> 'outcome',
  'conflict', 'FR3.8: publishing compares the revision too'
);
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{article,state}', answer #>> '{article,slug_locked}'
     from public.editorial_publish(pg_temp.id(10), 1, 'schedule', now() + interval '1 hour') as answer $$,
  $$ values ('done', 'scheduled', 'false') $$,
  'FR7.3: an article is scheduled'
);
select is(pg_temp.seen('verktygsprov'), '0 0 false 0', 'FR7.4: a scheduled article is seen nowhere: not in the table, search, filters or counts');
select is_empty(
  $$ select 1 from public.articles where slug = 'verktygsprov' $$,
  'FR7.4: a signed-in editor does not see it on the site either'
);
select is(
  public.editorial_publish(pg_temp.id(10), pg_temp.revision(10), 'reschedule', now() + interval '2 hours') #>> '{article,published_at}',
  to_jsonb(now() + interval '2 hours') #>> '{}', 'FR7.5: it gets a new time'
);
select results_eq(
  $$ select answer #>> '{article,state}', answer #>> '{article,has_changes}'
     from public.editorial_save(pg_temp.id(10), pg_temp.revision(10),
       pg_temp.article('{"headline": "Ändrad", "slug": "annan-adress"}')) as answer $$,
  $$ values ('scheduled', 'true') $$,
  'FR2.2, FR7.6: saving does not change the scheduled version'
);
select is(public.editorial_unpublish(pg_temp.id(10), pg_temp.revision(10)) #>> '{article,state}', 'draft', 'FR7.5: it goes back to draft');
select is(
  public.editorial_publish(pg_temp.id(10), pg_temp.revision(10), 'schedule', now() + interval '1 hour') #>> '{article,state}',
  'scheduled', 'FR7.5: and is scheduled again'
);

-- Saved with another address while it waits, and then its time comes.
select is(
  public.editorial_save(pg_temp.id(10), pg_temp.revision(10), pg_temp.article('{"slug": "tredje-adress"}')) #>> '{article,slug}',
  'tredje-adress', 'FR3.4: the address can be changed until the article is public'
);
reset role;
update public.articles set published_at = now() - interval '1 minute' where id = pg_temp.id(10);
select is(pg_temp.seen('annan-adress'), '1 1 true 1', 'FR7.4: once its time has passed it is seen everywhere, without anybody doing anything');
select pg_temp.become('editor');
select results_eq(
  $$ select answer ->> 'state', answer ->> 'slug', answer ->> 'slug_locked' from public.editorial_get(pg_temp.id(10)) as answer $$,
  $$ values ('published', 'annan-adress', 'true') $$,
  'FR3.4: and its address is locked, as readers know it'
);
select is(
  public.editorial_save(pg_temp.id(10), pg_temp.revision(10), pg_temp.article('{"slug": "tredje-adress"}')) ->> 'outcome',
  'slug_locked', 'FR3.4: so it cannot be changed any more'
);
select is(
  public.editorial_publish(pg_temp.id(10), pg_temp.revision(10), 'schedule', now() + interval '1 hour') ->> 'outcome',
  'state_changed', 'FR7.3: a public article cannot be given a future time, which would hide it'
);

select is(
  public.editorial_save(pg_temp.id(10), pg_temp.revision(10),
    pg_temp.article('{"headline": "Andra versionen", "slug": "annan-adress"}')) #>> '{article,has_changes}',
  'true', 'FR2.2, FR7.6: a change to a published article is a working version'
);
select is_empty($$ select 1 from public.articles where headline = 'Andra versionen' $$, 'FR7.6: which readers do not see');
select results_eq(
  $$ select answer #>> '{article,has_changes}', (answer #>> '{article,published_at}')::timestamptz, answer #>> '{article,released_by}'
     from public.editorial_publish(pg_temp.id(10), pg_temp.revision(10), 'update') as answer $$,
  $$ values ('false', now() - interval '1 minute', 'Test test-editor@example.org') $$,
  'FR7.7: publishing the changes keeps the original date'
);
select results_eq(
  $$ select headline, language from public.articles where slug = 'annan-adress' $$,
  $$ values ('Andra versionen', 'en') $$,
  'FR7.6, FR3.2: now readers see them, and the language is kept'
);

select is(
  public.editorial_save(pg_temp.id(10), pg_temp.revision(10),
    pg_temp.article('{"headline": "Ångrad", "slug": "annan-adress", "body": ""}')) ->> 'outcome',
  'saved', 'FR3.3: a working version may be incomplete'
);
select is(
  public.editorial_publish(pg_temp.id(10), pg_temp.revision(10), 'update') ->> 'outcome',
  'problems', 'FR7.2: but not be published'
);
select isnt_empty($$ select 1 from public.articles where headline = 'Andra versionen' $$, 'FR7.9: and then readers see what they saw before');
select results_eq(
  $$ select answer #>> '{article,headline}', answer #>> '{article,has_changes}'
     from public.editorial_discard(pg_temp.id(10), pg_temp.revision(10)) as answer $$,
  $$ values ('Andra versionen', 'false') $$,
  'FR7.6: the changes can be discarded'
);

select is(public.editorial_unpublish(pg_temp.id(10), pg_temp.revision(10)) #>> '{article,headline}', 'Andra versionen', 'FR7.8: an article is taken down and stays as a draft');
select is(pg_temp.seen('annan-adress'), '0 0 false 0', 'FR7.8: and is seen nowhere');
select results_eq(
  $$ select answer #>> '{article,slug}', (answer #>> '{article,published_at}')::timestamptz
     from public.editorial_publish(pg_temp.id(10), pg_temp.revision(10), 'publish') as answer $$,
  $$ values ('annan-adress', now()) $$,
  'FR7.8, FR3.4: published again it has a new date and the same address'
);

-- The list (FR2) ---------------------------------------------------------------------------------------------------

select results_eq(
  $$ select item ->> 'headline', item ->> 'contributor_name', item ->> 'language', item ->> 'state', item ->> 'has_changes'
     from jsonb_array_elements(public.editorial_list()) as item where item ->> 'id' = pg_temp.id(10)::text $$,
  $$ values ('Andra versionen', 'Verktyg Skribent', 'en', 'published', 'false') $$,
  'FR2.1: the list has headline, author, language and state'
);
select ok(
  (select bool_and(earlier >= later) from (
    select (item ->> 'changed_at')::timestamptz as later,
      lag((item ->> 'changed_at')::timestamptz, 1, 'infinity') over (order by nth) as earlier
    from jsonb_array_elements(public.editorial_list()) with ordinality as entry (item, nth)) as changes),
  'FR2.1: the most recently changed comes first'
);

-- The record (FR9) ----------------------------------------------------------------------------------------------------

reset role;
select results_eq(
  $$ select e.action, ed.name, e.content ->> 'headline'
     from editorial.article_events e left join editorial.editors ed on ed.user_id = e.actor
     where e.article_id = pg_temp.id(10) order by e.id $$,
  $$ select action, 'Test test-editor@example.org', headline from (values
       ('scheduled', 'Verktygsprov'), ('scheduled', 'Verktygsprov'), ('unscheduled', null), ('scheduled', 'Ändrad'),
       ('changes_published', 'Andra versionen'), ('changes_discarded', null), ('unpublished', null),
       ('published', 'Andra versionen')) as expected (action, headline) $$,
  'FR9.1, FR9.2: who did what is recorded, with a copy of every published version'
);

-- Contributors (FR8) ---------------------------------------------------------------------------------------------------

select pg_temp.become('editor');
create function pg_temp.person(p_changes jsonb default '{}') returns jsonb language sql as $$
  select '{"name": "Ny Skribent", "slug": "verktyg-skribent", "role": "Krönikör", "language": "sv", "bio": "Text",
    "topics": ["EU", " "]}'::jsonb || p_changes;
$$;
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{contributor,slug}', answer #>> '{contributor,topics}'
     from public.editorial_save_contributor('c0000000-0000-4000-8000-000000000002', null, pg_temp.person()) as answer $$,
  $$ values ('saved', 'verktyg-skribent-2', '["EU"]') $$,
  'FR8.1: a contributor is added, and gets a number when the address is taken'
);
select results_eq(
  $$ select answer #>> '{contributor,slug}', answer #>> '{contributor,role}'
     from public.editorial_save_contributor('c0000000-0000-4000-8000-000000000002', now(),
       pg_temp.person('{"slug": "helt-annan", "role": "Redaktör"}')) as answer $$,
  $$ values ('verktyg-skribent-2', 'Redaktör') $$,
  'FR8.1, FR8.3: a contributor is changed, and the address stays'
);
select is(
  public.editorial_save_contributor('c0000000-0000-4000-8000-000000000002', now() - interval '1 second', pg_temp.person()) ->> 'outcome',
  'conflict', 'FR8.1: two editors do not overwrite each other here either'
);
select is(
  public.editorial_save_contributor('c0000000-0000-4000-8000-000000000003', null,
    pg_temp.person('{"bio": "", "portrait_url": "//example.org/x.webp"}')) -> 'problems',
  '[{"field": "bio", "reason": "missing", "detail": null},
    {"field": "portrait_url", "reason": "image_invalid", "detail": null},
    {"field": "portrait_alt", "reason": "missing", "detail": null}]'::jsonb,
  'FR8.1, FR5.3: a profile that the site cannot show is refused'
);

-- The allowed values ---------------------------------------------------------------------------------------------------------

reset role;
select is_empty(
  $$ select p.conname from pg_constraint p
     left join pg_constraint w on w.conrelid = 'editorial.articles'::regclass and w.conname = p.conname
     where p.conrelid = 'public.articles'::regclass and p.contype = 'c'
       and p.conname in ('articles_slug_format', 'articles_language_check', 'articles_format_check', 'articles_sections_check',
         'articles_coverage_area_check', 'articles_origin_check', 'articles_pair_only_for_opposing_view')
       and pg_get_constraintdef(w.oid) is distinct from pg_get_constraintdef(p.oid) $$,
  'FR3.1: the working version allows the same values as the public one'
);

select * from finish();

rollback;
