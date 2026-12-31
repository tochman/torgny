-- pgTAP tests for contributors' pictures and for deleting a text (US-0201, the fourth part): who may open and add a
-- picture, submitting and publishing with pictures, deleting, and the nightly cleaning. Ids such as BR2.4 are those of
-- that part's rules.
-- Run with: npx supabase start && npx supabase test db supabase/tests/contributor_pictures.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still. Time is made to pass by moving rows
-- and files back.

begin;

create extension if not exists pgtap with schema extensions;

select plan(58);

-- People and helpers -----------------------------------------------------------------------------------

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('ad000000-0000-4000-8000-' || lpad(array_position(
    array['anna', 'left', 'nobody', 'karin', 'nils', 'gone', 'invited', 'pending'], p_who)::text, 12, '0'))::uuid;
$$;
-- The same person as a contributor, and the profile that is written for them.
create function pg_temp.writer(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'ad000000', 'ad100000')::uuid;
$$;
create function pg_temp.profile(p_who text) returns uuid language sql as $$
  select replace(pg_temp.person(p_who)::text, 'ad000000', 'cd000000')::uuid;
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('bd000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
-- The name of a text's picture in the storage, and its address in a text.
create function pg_temp.file(p_number integer, p_picture integer) returns text language sql as $$
  select pg_temp.id(p_number) || '/ed000000-0000-4000-8000-' || lpad((p_number * 1000 + p_picture)::text, 12, '0') || '.jpg';
$$;
create function pg_temp.address(p_number integer, p_picture integer) returns text language sql as $$
  select '/bilder/' || pg_temp.file(p_number, p_picture);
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
  return case when v_answer ~ '^answered \{' then substr(v_answer, 10)::jsonb ->> 'outcome' else v_answer end;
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
-- How many files a statement in the storage changes or shows for one person, or how it is refused. Taken back.
create function pg_temp.files(p_who text, p_statement text) returns text language plpgsql as $$
declare
  v_count bigint;
begin
  perform pg_temp.become(p_who);
  -- The storage service sets this itself before it deletes a row.
  perform set_config('storage.allow_delete_query', 'true', true);
  execute p_statement;
  get diagnostics v_count = row_count;
  raise exception using errcode = 'ZZ001', message = v_count::text;
exception
  when sqlstate 'ZZ001' then return sqlerrm;
  when others then return sqlstate;
end;
$$;
create function pg_temp.add(p_name text, p_bucket text default 'contributor-pictures') returns text language sql as $$
  select format('insert into storage.objects (bucket_id, name, owner_id) values (%L, %L, auth.uid()::text)', p_bucket, p_name);
$$;
-- y or n for each of a text's three files: the main picture, the one in the text, and one that was never used.
create function pg_temp.opens(p_who text, p_number integer) returns text language sql as $$
  select string_agg(case pg_temp.files(p_who, format('select 1 from storage.objects where bucket_id = ''contributor-pictures'' and name = %L',
    pg_temp.file(p_number, nr))) when '1' then 'y' when '0' then 'n' else '?' end, '' order by nr)
  from generate_series(1, 3) as nr;
$$;
create function pg_temp.public(p_number integer) returns text language sql as $$
  select string_agg(case when public.public_picture(pg_temp.id(p_number), split_part(pg_temp.file(p_number, nr), '/', 2)) then 'y' else 'n' end, '' order by nr)
  from generate_series(1, 3) as nr;
$$;

insert into auth.users (id, email, email_confirmed_at, created_at)
select pg_temp.person(who), 'pictures-' || who || '@example.org', now(), now()
from unnest(array['anna', 'left', 'nobody', 'karin', 'nils', 'gone', 'invited', 'pending']) as who;
select editorial.add_editor('pictures-anna@example.org', 'Anna Bildredaktör');
select editorial.add_editor('pictures-left@example.org', 'Slutat Redaktör');
select editorial.remove_editor('pictures-left@example.org');
insert into editorial.contributors (id, name, email, message_language, account_id, account_made_for_torgny, invited_by, accepted_at)
select pg_temp.writer(who), 'Skribent ' || who, 'pictures-' || who || '@example.org', 'sv', pg_temp.person(who), true, pg_temp.person('anna'),
  case when who <> 'invited' then now() end
from unnest(array['karin', 'nils', 'gone', 'invited', 'pending']) as who;
insert into editorial.terms_acceptances (contributor_id, version)
select pg_temp.writer(who), (select max(version) from editorial.terms_versions) from unnest(array['karin', 'nils', 'gone']) as who;
insert into editorial.terms_versions (version, must_be_accepted)
select max(version), true from editorial.terms_versions on conflict (version) do update set must_be_accepted = true;
select editorial.set_contributor_removed(pg_temp.writer('gone'));

create function pg_temp.content(p_changes jsonb default '{}') returns jsonb language sql as $$
  select '{"language": "sv", "headline": "Byn i bild", "standfirst": "En ingress", "body": "Första stycket.",
    "suggested_format": null, "suggested_section": "politik"}'::jsonb || p_changes;
$$;
-- A text with its first file as the main picture and its second in the text.
create function pg_temp.pictured(p_number integer) returns jsonb language sql as $$
  select jsonb_build_object('headline', 'Byn i bild ' || p_number, 'lead_image_url', pg_temp.address(p_number, 1), 'lead_image_alt', 'En by',
    'lead_image_credit', 'Karin', 'body', format(E'Första stycket.\n\n![En gata](%s) Gatan | Foto: Karin', pg_temp.address(p_number, 2)));
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select revision from editorial.articles where id = pg_temp.id(p_number);
$$;
create function pg_temp.text_revision(p_number integer) returns integer language sql as $$
  select revision from editorial.contributor_texts where id = pg_temp.id(p_number);
$$;
create function pg_temp.call(p_action text, p_who text, p_number integer, p_value text default null) returns text language sql as $$
  select case p_action
    when 'save' then format('select public.contributor_save(%L, %L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number), pg_temp.content(coalesce(p_value, '{}')::jsonb))
    when 'submit' then format('select public.contributor_submit(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number))
    when 'delete' then format('select public.contributor_delete(%L, %L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number),
      pg_temp.text_revision(p_number))
    when 'room' then format('select public.contributor_picture_room(%L, %L)', pg_temp.writer(p_who), pg_temp.id(p_number))
    when 'read' then format('select public.contributor_text(%L)', pg_temp.id(p_number))
    when 'return' then format('select public.editorial_return(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number), coalesce(p_value, 'Skäl'))
    when 'decline' then format('select public.editorial_decline(%L, %L, ''Skäl'')', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'publish' then format('select public.editorial_publish(%L, %L, ''publish'', null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'update' then format('select public.editorial_publish(%L, %L, ''update'', null)', pg_temp.id(p_number), pg_temp.revision(p_number))
    when 'schedule' then format('select public.editorial_publish(%L, %L, ''schedule'', %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      now() + interval '3 days')
    when 'edit' then format('select public.editorial_save(%L, %L, %L)', pg_temp.id(p_number), pg_temp.revision(p_number),
      (select to_jsonb(w) || p_value::jsonb from editorial.articles w where w.id = pg_temp.id(p_number)))
  end;
$$;
create function pg_temp.act(p_who text, p_action text, p_number integer, p_value text default null) returns jsonb language sql as $$
  select pg_temp.does(p_who, pg_temp.call(p_action, p_who, p_number, p_value));
$$;
-- A text of Karin's with three files, in one of the states.
create function pg_temp.make(p_number integer, p_state text) returns text language plpgsql as $$
begin
  perform pg_temp.act('karin', 'save', p_number);
  insert into storage.objects (bucket_id, name) select 'contributor-pictures', pg_temp.file(p_number, nr) from generate_series(1, 3) as nr;
  perform pg_temp.act('karin', 'save', p_number, pg_temp.pictured(p_number)::text);
  if p_state <> 'draft' then
    perform pg_temp.act('karin', 'submit', p_number);
  end if;
  if p_state not in ('draft', 'waiting') then
    perform pg_temp.act('anna', case p_state when 'returned' then 'return' when 'declined' then 'decline' when 'scheduled' then 'schedule' else 'publish' end, p_number);
  end if;
  return pg_temp.act('karin', 'read', p_number) ->> 'state';
end;
$$;

select pg_temp.does('anna', format('select public.editorial_save_profile(%L, %L, null, %L)', pg_temp.writer(who), pg_temp.profile(who),
  jsonb_build_object('name', 'Profil ' || who, 'slug', 'profil-' || who, 'role', 'Krönikör', 'language', 'sv', 'bio', 'En text.', 'topics', '[]'::jsonb)))
from unnest(array['karin', 'nils']) as who;

-- Saves a text of Karin's and then submits it.
create function pg_temp.send(p_number integer, p_changes jsonb) returns jsonb language plpgsql as $$
begin
  perform pg_temp.act('karin', 'save', p_number, p_changes::text);
  return pg_temp.act('karin', 'submit', p_number);
end;
$$;

create temp table states (nr integer, name text);
insert into states values (1, 'draft'), (2, 'waiting'), (3, 'returned'), (4, 'declined'), (5, 'scheduled'), (6, 'published');
select results_eq(
  $$ select pg_temp.make(nr, name) from states order by nr $$, $$ select name from states order by nr $$,
  'US3.1: a text with its own pictures goes through every state'
);

-- Who may call what ------------------------------------------------------------------------------------------------

select results_eq(
  $$ select who, string_agg(pg_temp.attempt(who, call), ' ' order by place)
     from unnest(array['visitor', 'nobody', 'karin', 'anna']) with ordinality as people (who, nr)
     cross join unnest(array[format('select public.public_picture(%L, ''x'')', pg_temp.id(6)), 'select public.pictures_to_delete()',
       'select public.pictures_deleted(1, 0)', 'select public.pictures_late()']) with ordinality as calls (call, place)
     group by who, nr order by nr $$,
  $$ select who, '42501 42501 42501 42501' from unnest(array['visitor', 'nobody', 'karin', 'anna']) as who $$,
  'BR2.4, BR6.5: only the function "pictures" may ask what is public and what is to be deleted'
);
select results_eq(
  $$ select who, pg_temp.outcome(who, format('select public.contributor_picture_room(%L, %L)', pg_temp.writer(case who when 'visitor' then 'karin' else who end), pg_temp.id(1))),
       pg_temp.outcome(who, format('select public.contributor_delete(%L, %L, 2)', pg_temp.writer(case who when 'visitor' then 'karin' else who end), pg_temp.id(1)))
     from unnest(array['visitor', 'nobody', 'anna', 'left', 'gone', 'invited', 'nils', 'pending', 'karin']) with ordinality as people (who, nr) order by nr $$,
  $$ values ('visitor', '42501', '42501'), ('nobody', '42501', '42501'), ('anna', '42501', '42501'), ('left', '42501', '42501'), ('gone', '42501', '42501'),
       ('invited', '42501', '42501'), ('nils', 'not_found', 'not_found'), ('pending', 'terms_required', 'not_found'), ('karin', 'ok', 'deleted') $$,
  'BR1.3, NFR1.47: only the contributor may ask for room and delete, and the text does not exist for another one'
);
select results_eq(
  $$ select pg_temp.outcome('karin', format('select public.contributor_picture_room(%L, %L)', pg_temp.writer('nils'), pg_temp.id(1))),
       pg_temp.outcome('karin', format('select public.contributor_delete(%L, %L, 2)', pg_temp.writer('nils'), pg_temp.id(1))) $$,
  $$ values ('42501', '42501') $$, 'NFR1.47: nor by a page that was opened for somebody else'
);
select results_eq(
  $$ select public, file_size_limit::integer, allowed_mime_types from storage.buckets where id = 'contributor-pictures' $$,
  $$ values (false, 5242880, array['image/jpeg', 'image/webp']) $$, 'NFR1.37, NFR1.39: the storage is closed, for JPEG and WebP of at most 5 MB'
);

-- Opening (BR2.1 to BR2.5) ----------------------------------------------------------------------------------------------

select results_eq(
  $$ select s.name, pg_temp.opens('karin', s.nr), pg_temp.opens('anna', s.nr), pg_temp.public(s.nr) from states s order by s.nr $$,
  $$ values ('draft', 'yyy', 'nnn', 'nnn'), ('waiting', 'yyy', 'yyn', 'nnn'), ('returned', 'yyy', 'nnn', 'nnn'), ('declined', 'yyy', 'nnn', 'nnn'),
       ('scheduled', 'yyy', 'yyn', 'nnn'), ('published', 'yyy', 'yyn', 'yyn') $$,
  'BR2.2 to BR2.4: who can open the main picture, the one in the text and one that was never used: the contributor, an editor, a reader'
);
select is_empty(
  $$ select who, s.name from states s cross join unnest(array['visitor', 'nobody', 'nils', 'gone', 'invited', 'pending', 'left']) as who
     where pg_temp.opens(who, s.nr) <> 'nnn' $$,
  'NFR1.37: nobody else can open any of them in the storage, whatever the state'
);
-- Texts of somebody whose access is removed, and of somebody with new terms to accept.
insert into editorial.contributor_texts (id, contributor_id, headline) values (pg_temp.id(7), pg_temp.writer('gone'), 'Borttagen'),
  (pg_temp.id(8), pg_temp.writer('pending'), 'Nya villkor'), (pg_temp.id(9), pg_temp.writer('invited'), 'Aldrig godkänt');
insert into storage.objects (bucket_id, name) select 'contributor-pictures', pg_temp.file(n, 1) from generate_series(7, 9) as n;
select results_eq(
  $$ select pg_temp.opens('gone', 7), pg_temp.opens('pending', 8), pg_temp.opens('invited', 9),
       pg_temp.files('gone', pg_temp.add(pg_temp.file(7, 5))), pg_temp.files('pending', pg_temp.add(pg_temp.file(8, 5))),
       pg_temp.files('invited', pg_temp.add(pg_temp.file(9, 5))) $$,
  $$ values ('nnn', 'ynn', 'nnn', '42501', '42501', '42501') $$,
  'NFR1.37: somebody without access opens nothing. Somebody with new terms to accept opens their own, and adds nothing'
);
select results_eq(
  $$ select pg_temp.files('karin', 'select 1 from storage.objects where bucket_id = ''contributor-pictures''')::integer,
       pg_temp.files('nils', 'select 1 from storage.objects where bucket_id = ''contributor-pictures''')::integer $$,
  $$ values (18, 0) $$, 'NFR1.39: a list has the person''s own files and no others'
);
select is_empty(
  $$ select name from unnest(array[null, '', 'x', 'x.jpg', '../' || pg_temp.file(1, 1), upper(pg_temp.file(1, 1)), pg_temp.file(1, 1) || '/x', pg_temp.id(1) || '/x.jpg',
       replace(pg_temp.file(1, 1), '.jpg', '.svg'), repeat('/', 3)]) as name
     where pg_temp.attempt('karin', format('select editorial.may_open_picture(%L)', name)) <> 'answered false'
       or pg_temp.attempt('karin', format('select editorial.may_add_picture(%L)', name)) <> 'answered false' $$,
  'ND R-01: a name of another form gets a no and never an error'
);

-- The editor takes one away, first unpublished and then published.
select pg_temp.act('anna', 'edit', 6, jsonb_build_object('body', format(E'Kvar.\n\n![Ny](%s)\n\nEn [länk](%s).', pg_temp.address(6, 3), pg_temp.address(6, 2)))::text);
select results_eq(
  $$ select pg_temp.opens('anna', 6), pg_temp.public(6) $$, $$ values ('yyy', 'yyn') $$,
  'BR2.4: a picture that is only in unpublished changes is not public, and one that is taken away there still is'
);
select pg_temp.act('anna', 'update', 6);
select results_eq(
  $$ select pg_temp.opens('anna', 6), pg_temp.public(6) $$, $$ values ('yyy', 'yny') $$,
  'BR2.4, BR2.5: once published, readers cannot open it, also with a link to it. An editor can, since a kept version uses it'
);
select pg_temp.act('anna', 'edit', 2, '{"lead_image_url": null, "lead_image_alt": null, "body": "Utan bilder."}');
select is(pg_temp.opens('anna', 2), 'yyn', 'FD R-05: what an editor takes away from a waiting text can still be opened, and undone');
-- A time that passes, and an article that is taken down.
update public.articles set published_at = now() - interval '1 minute' where id = pg_temp.id(5);
select is(pg_temp.public(5), 'yyn', 'BR2.4: when the time has come its pictures are public, without anybody doing anything');
create temp table once_public as select 'time passed' as name, editorial.once_public(pg_temp.id(5)) as answer;
update public.articles set status = 'draft', published_at = null where id = pg_temp.id(5);
select results_eq(
  $$ select pg_temp.public(5), pg_temp.opens('anna', 5), pg_temp.opens('karin', 5) $$, $$ values ('nnn', 'yyn', 'yyy') $$,
  'BR2.4, AC5.4.1: a text that is taken down closes its pictures for readers'
);

-- Adding (BR1.3) ----------------------------------------------------------------------------------------------------------

select results_eq(
  $$ select s.name, pg_temp.files('karin', pg_temp.add(pg_temp.file(s.nr, 9))), pg_temp.act('karin', 'room', s.nr) ->> 'outcome' from states s order by s.nr $$,
  $$ values ('draft', '1', 'ok'), ('waiting', '42501', 'state_changed'), ('returned', '1', 'ok'), ('declined', '42501', 'state_changed'),
       ('scheduled', '42501', 'state_changed'), ('published', '42501', 'state_changed') $$,
  'BR1.3: a picture is added to a draft or a returned text and no other, and the page gets to know why'
);
select is_empty(
  $$ select who from unnest(array['visitor', 'nobody', 'nils', 'gone', 'invited', 'pending', 'left', 'anna']) as who
     where pg_temp.files(who, pg_temp.add(pg_temp.file(1, 9))) <> '42501' $$,
  'NFR1.39: nobody else can add one, nor an editor'
);
select is_empty(
  $$ select name from unnest(array['bild.jpg', pg_temp.id(1) || '/bild.jpg', replace(pg_temp.file(1, 9), '.jpg', '.png'), pg_temp.file(98, 1), 'x/' || pg_temp.file(1, 9)]) as name
     where pg_temp.files('karin', pg_temp.add(name)) <> '42501' $$,
  'NFR1.39: only with a name of the right form, in a text that exists'
);
select results_eq(
  $$ select s.name, pg_temp.files('karin', format('update storage.objects set metadata = ''{}'' where name = %L', pg_temp.file(s.nr, 1))),
       pg_temp.files('karin', format('update storage.objects set name = %L where name = %L', pg_temp.file(1, 9), pg_temp.file(s.nr, 1))),
       pg_temp.files('karin', format('update storage.objects set bucket_id = ''images'' where name = %L', pg_temp.file(s.nr, 1))),
       pg_temp.files('karin', format('delete from storage.objects where name = %L', pg_temp.file(s.nr, 1)))
     from states s where s.name in ('draft', 'waiting', 'published') order by s.nr $$,
  $$ values ('draft', '0', '0', '0', '0'), ('waiting', '0', '0', '0', '0'), ('published', '0', '0', '0', '0') $$,
  'NFR1.39: nobody replaces, renames, moves or deletes a file, not even who added it'
);
-- The limits (NFR1.40).
select pg_temp.act('karin', 'save', 11);
insert into storage.objects (bucket_id, name) select 'contributor-pictures', pg_temp.file(11, n) from generate_series(1, 49) as n;
select results_eq(
  $$ select pg_temp.act('karin', 'room', 11) ->> 'outcome', pg_temp.files('karin', pg_temp.add(pg_temp.file(11, 50))) $$, $$ values ('ok', '1') $$,
  'NFR1.40: a text can have 50 files'
);
insert into storage.objects (bucket_id, name) values ('contributor-pictures', pg_temp.file(11, 50));
select results_eq(
  $$ select pg_temp.act('karin', 'room', 11) ->> 'outcome', pg_temp.files('karin', pg_temp.add(pg_temp.file(11, 51))) $$, $$ values ('text_full', '42501') $$,
  'NFR1.40: and not one more'
);
update storage.objects set owner_id = pg_temp.person('karin')::text where name like pg_temp.id(11) || '/%';
select pg_temp.act('karin', 'save', 12);
insert into storage.objects (bucket_id, name, owner_id) select 'contributor-pictures', pg_temp.file(12, n), pg_temp.person('karin') from generate_series(1, 49) as n;
select is(pg_temp.act('karin', 'room', 1) ->> 'outcome', 'ok', 'NFR1.40: 99 in a day are not too many');
insert into storage.objects (bucket_id, name, owner_id) values ('contributor-pictures', pg_temp.file(3, 9), pg_temp.person('karin'));
select pg_temp.act('karin', 'delete', 11);
select results_eq(
  $$ select pg_temp.act('karin', 'room', 1) ->> 'outcome', pg_temp.files('karin', pg_temp.add(pg_temp.file(1, 9))) $$, $$ values ('day_full', '42501') $$,
  'NFR1.40, FD R-02: 100 are, also when a draft with half of them has been deleted'
);
update storage.objects set created_at = now() - interval '25 hours' where bucket_id = 'contributor-pictures' and owner_id = pg_temp.person('karin')::text;
select is(pg_temp.act('karin', 'room', 1) ->> 'outcome', 'ok', 'NFR1.40: and a day later there is room again');

-- The limiting rules (NFR3.6, ND R-01): somebody adds a rule that opens every storage to everybody -----------------------------

insert into storage.buckets (id, name, public) values ('another-storage', 'another-storage', false);
insert into storage.objects (bucket_id, name) values ('another-storage', 'fil.jpg');
create policy test_wide_open on storage.objects for all to public using (true) with check (true);
select results_eq(
  $$ select who, pg_temp.files(who, 'select 1 from storage.objects where bucket_id = ''contributor-pictures'''), pg_temp.files(who, pg_temp.add(pg_temp.file(1, 9))),
       pg_temp.files(who, 'update storage.objects set metadata = ''{}'' where bucket_id = ''contributor-pictures'''),
       pg_temp.files(who, 'delete from storage.objects where bucket_id = ''contributor-pictures'''),
       pg_temp.files(who, 'update storage.objects set bucket_id = ''contributor-pictures'' where bucket_id = ''another-storage''')
     from unnest(array['visitor', 'nobody', 'nils', 'left']) with ordinality as people (who, nr) order by nr $$,
  $$ select who, '0', '42501', '0', '0', '42501' from unnest(array['visitor', 'nobody', 'nils', 'left']) as who $$,
  'NFR3.6: contributors'' pictures stay closed'
);
select results_eq(
  $$ select pg_temp.opens('karin', 1), pg_temp.files('karin', format('delete from storage.objects where name = %L', pg_temp.file(1, 1))) $$,
  $$ values ('yyy', '0') $$, 'NFR3.6: also for the person whose they are, who still can only open them'
);
select results_eq(
  $$ select who, pg_temp.files(who, 'select 1 from storage.objects where bucket_id = ''another-storage'''), pg_temp.files(who, pg_temp.add('min.jpg', 'another-storage')),
       pg_temp.files(who, 'update storage.objects set metadata = ''{}'' where bucket_id = ''another-storage'''),
       pg_temp.files(who, 'delete from storage.objects where bucket_id = ''another-storage''')
     from unnest(array['visitor', 'nobody']) with ordinality as people (who, nr) order by nr $$,
  $$ values ('visitor', '1', '1', '1', '1'), ('nobody', '1', '1', '1', '1') $$, 'NFR3.6: and files in another storage follow the wide rule, as before'
);
drop policy test_wide_open on storage.objects;

-- Saving and submitting (BR3.1 to BR3.3) --------------------------------------------------------------------------------------------

select pg_temp.act('karin', 'save', 10);
insert into storage.objects (bucket_id, name) select 'contributor-pictures', pg_temp.file(10, nr) from generate_series(1, 3) as nr;
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{text,revision}', answer #>> '{text,content,lead_image_url}', answer #>> '{text,content,lead_image_alt}',
       answer #>> '{text,content,lead_image_credit}'
     from generate_series(1, 2) as n cross join lateral pg_temp.act('karin', 'save', 10, pg_temp.pictured(10)::text) as answer order by n $$,
  $$ select 'saved', '2', pg_temp.address(10, 1), 'En by', 'Karin' from generate_series(1, 2) $$, 'US2.3: the main picture is saved with the draft, once'
);
select is(
  pg_temp.act('karin', 'save', 10, jsonb_build_object('lead_image_url', '/' || repeat('x', 2000), 'lead_image_alt', repeat('å', 1001), 'lead_image_credit', repeat('å', 301))::text) -> 'problems',
  '[{"field": "lead_image_url", "reason": "too_long", "detail": null}, {"field": "lead_image_alt", "reason": "too_long", "detail": null},
    {"field": "lead_image_credit", "reason": "too_long", "detail": null}]'::jsonb,
  'US2.3: within the limits that an article has'
);
select pg_temp.act('karin', 'save', 10, jsonb_build_object('lead_image_url', pg_temp.address(10, 1), 'body', format('![ ](%s)', pg_temp.address(10, 2)))::text);
select is(
  pg_temp.act('karin', 'submit', 10),
  '{"outcome": "problems", "problems": [{"field": "body", "reason": "image_alt_missing", "detail": null},
    {"field": "lead_image_alt", "reason": "image_alt_missing", "detail": null}]}'::jsonb,
  'BR3.1: every picture in a submitted text has a description'
);
select results_eq(
  $$ select name, (select string_agg((problem ->> 'field') || ' ' || (problem ->> 'reason'), ', ' order by nr)
       from jsonb_array_elements(answer -> 'problems') with ordinality as p (problem, nr))
     from (values (1, 'another text''s', pg_temp.address(1, 1)), (2, 'another site', 'https://example.org/bild.jpg'), (3, 'not there', pg_temp.address(10, 77)),
       (4, 'not https', 'http://example.org/bild.jpg')) as pictures (place, name, address)
     cross join lateral pg_temp.send(10,
       jsonb_build_object('lead_image_url', address, 'lead_image_alt', 'En by', 'body', format('![En by](%s)', address))) as answer order by place $$,
  $$ select name, 'body image_not_allowed, lead_image_url image_not_allowed' from unnest(array['another text''s', 'another site', 'not there', 'not https']) as name $$,
  'BR3.2, NFR1.44: no other picture can be used'
);
select pg_temp.act('karin', 'save', 10, jsonb_build_object('body', format('Mitt i ![En by](%s) stycket.', pg_temp.address(10, 1)))::text);
select is(
  pg_temp.act('karin', 'submit', 10) -> 'problems', '[{"field": "body", "reason": "image_not_allowed", "detail": null}]'::jsonb,
  'BR3.2: nor one that would be shown as written, inside a paragraph'
);
-- An editor's picture comes with a returned text, and beside it the contributor adds one of their own (BR3.3).
select pg_temp.act('karin', 'save', 10, pg_temp.pictured(10)::text);
select pg_temp.act('karin', 'submit', 10);
select pg_temp.act('anna', 'edit', 10, '{"lead_image_url": "https://exempel.org/torgny.jpg", "lead_image_alt": "Torgnys"}');
select pg_temp.act('anna', 'return', 10);
select pg_temp.act('karin', 'save', 10, jsonb_build_object('lead_image_url', 'https://exempel.org/torgny.jpg', 'lead_image_alt', 'Torgnys',
  'body', format(E'![En by](%s)\n\n![En ny](%s)', pg_temp.address(10, 2), pg_temp.address(10, 3)))::text);
create temp table sent as select pg_temp.act('karin', 'submit', 10) ->> 'outcome' as outcome;
select results_eq(
  $$ select outcome, (select body like '%' || pg_temp.address(10, 3) || '%' and lead_image_url like '%torgny.jpg'
       from editorial.articles where id = pg_temp.id(10)) from sent $$,
  $$ values ('submitted', true) $$, 'BR3.2, BR3.3: a picture from the editors and the text''s own follow it to the article'
);

-- Publishing (BR2.6, NFR2.12) ---------------------------------------------------------------------------------------------------------

select pg_temp.does('anna', format('select public.editorial_save(%L, null, %L)', pg_temp.id(50), jsonb_build_object('headline', 'Redaktionens egen',
  'slug', 'redaktionens-egen-bild', 'language', 'sv', 'sections', '["politik"]'::jsonb, 'contributor_id', (select id from public.contributors where slug = 'bart-ketling'),
  'lead_image_url', pg_temp.address(6, 1), 'lead_image_alt', 'En by',
  'body', format(E'[länk](%s)\n\n![En gata](%s)', pg_temp.address(6, 1), pg_temp.address(6, 3)))));
select is(
  pg_temp.act('anna', 'publish', 50),
  jsonb_build_object('outcome', 'problems', 'problems', jsonb_build_array(
    jsonb_build_object('field', 'body', 'reason', 'image_belongs_elsewhere', 'detail', left(pg_temp.address(6, 3), 100)),
    jsonb_build_object('field', 'lead_image_url', 'reason', 'image_belongs_elsewhere', 'detail', left(pg_temp.address(6, 1), 100)))),
  'BR2.6: another article cannot be published with a contributor''s picture. A link is no picture'
);
select is(
  pg_temp.does('anna', format('select public.editorial_save_contributor(gen_random_uuid(), null, %L)', jsonb_build_object('name', 'Ny', 'slug', 'ny-i-bild',
    'role', 'Krönikör', 'language', 'sv', 'bio', 'Text.', 'portrait_url', pg_temp.address(6, 1), 'portrait_alt', 'Ny'))) -> 'problems',
  '[{"field": "portrait_url", "reason": "image_invalid", "detail": null}]'::jsonb, 'NFR2.12: nor a profile be saved with one'
);

-- What a text says about itself (BR4.3, BR4.4, BR6.3) -----------------------------------------------------------------------------------

select results_eq(
  $$ select s.name, answer ->> 'article_address', answer ->> 'once_public' from states s cross join lateral pg_temp.act('karin', 'read', s.nr) as answer
     where s.name <> 'scheduled' order by s.nr $$,
  $$ values ('draft', null, 'false'), ('waiting', null, 'false'), ('returned', null, 'false'), ('declined', null, 'false'), ('published', '/articles/byn-i-bild-6', 'true') $$,
  'BR4.3: a published text says where it is on the site'
);
-- Half past eleven in the evening in London is the next day in Stockholm.
update editorial.review_records set at = '2026-12-31 23:30+00' where text_id = pg_temp.id(4) and kind = 'declined';
select is(pg_temp.act('karin', 'read', 4) ->> 'delete_on', '2028-01-01', 'BR4.4: a declined one says which day it is deleted, in Swedish time');
insert into once_public values ('published', editorial.once_public(pg_temp.id(6))), ('never came', editorial.once_public(pg_temp.id(2))),
  ('taken down unseen', editorial.once_public(pg_temp.id(5)));
update editorial.articles set first_published_at = now() where id = pg_temp.id(5);
insert into once_public values ('taken down', editorial.once_public(pg_temp.id(5)));
select pg_temp.make(13, 'scheduled');
insert into once_public values ('time to come', editorial.once_public(pg_temp.id(13)));
select results_eq(
  $$ select name, answer from once_public order by name $$,
  $$ values ('never came', false), ('published', true), ('taken down', true), ('taken down unseen', false), ('time passed', true), ('time to come', false) $$,
  'NFR1.45: once public is that readers have been able to open it. What takes an article down has to fill in the time'
);

-- Deleting (BR6.1 to BR6.4) -------------------------------------------------------------------------------------------------------------

select results_eq(
  $$ select s.name, pg_temp.outcome('karin', pg_temp.call('delete', 'karin', s.nr)) from states s where s.nr <> 5
     union all select 'scheduled', pg_temp.outcome('karin', pg_temp.call('delete', 'karin', 13)) order by 1 $$,
  $$ values ('declined', 'state_changed'), ('draft', 'deleted'), ('published', 'once_public'), ('returned', 'deleted'), ('scheduled', 'state_changed'),
       ('waiting', 'state_changed') $$, 'BR6.1, BR6.3: only a draft and a returned text that has never been public can be deleted'
);
select results_eq(
  $$ select answer ->> 'outcome', answer ? 'changed_at' from pg_temp.does('karin', format('select public.contributor_delete(%L, %L, 1)', pg_temp.writer('karin'), pg_temp.id(1))) as answer $$,
  $$ values ('conflict', true) $$, 'BR6.1: and only the version that the person has seen'
);
-- A returned text with everything that can belong to one: a public row that never opened, a kept version and a link.
select pg_temp.make(14, 'waiting');
select pg_temp.act('anna', 'edit', 14, '{"headline": "Kvasterord i rubriken", "lead_image_alt": "Kvasterord i beskrivningen", "topic": "Kvasterord"}');
select pg_temp.act('anna', 'return', 14, 'Kvasterord i kommentaren');
alter table editorial.articles disable trigger articles_contributor_guard;
alter table public.articles disable trigger public_articles_contributor_guard;
alter table editorial.article_translations disable trigger article_translations_contributor_guard;
insert into public.articles (id, slug, language, headline, body, origin, status, contributor_id)
values (pg_temp.id(14), 'kvasterord', 'sv', 'Kvasterord', 'Kvasterord', 'contributor', 'draft', pg_temp.profile('karin'));
insert into editorial.article_events (article_id, action, actor, content) values (pg_temp.id(14), 'scheduled', pg_temp.person('anna'), '{"headline": "Kvasterord"}');
insert into editorial.article_translations (translation_id, original_id, mark, marked_by, translation_text, original_text)
values (pg_temp.id(50), pg_temp.id(14), 'reviewed', pg_temp.person('anna'), 'x', 'Kvasterord');
alter table editorial.articles enable trigger articles_contributor_guard;
alter table public.articles enable trigger public_articles_contributor_guard;
alter table editorial.article_translations enable trigger article_translations_contributor_guard;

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
select is(
  pg_temp.holding('kvasterord'),
  'editorial.article_events editorial.article_translations editorial.articles editorial.contributor_texts editorial.outgoing_mail editorial.review_records public.articles',
  'NFR4.15: a rare word is in every table that holds something about the text'
);
-- When the last step fails, nothing is gone (NFR7.56).
create function pg_temp.stop() returns trigger language plpgsql as $$ begin raise exception 'Stopped by the test.'; end; $$;
create trigger stopped_by_test before delete on editorial.contributor_texts for each row execute function pg_temp.stop();
select results_eq(
  $$ select pg_temp.outcome('karin', pg_temp.call('delete', 'karin', 14)), array_length(string_to_array(pg_temp.holding('kvasterord'), ' '), 1) $$,
  $$ values ('P0001', 7) $$, 'NFR7.56: a deletion that fails in its last step has deleted nothing'
);
drop trigger stopped_by_test on editorial.contributor_texts;
-- The guard, with direct writes (NFR1.46).
create function pg_temp.write(p_statement text, p_number integer) returns text language plpgsql as $$
begin
  execute replace(p_statement, '$A', quote_literal(pg_temp.id(p_number)));
  raise exception using errcode = 'ZZ001', message = 'written';
exception
  when sqlstate 'ZZ001' then return 'written';
  when others then return case when sqlerrm like 'A contributor''s article cannot be changed like this%' then 'refused' else sqlstate || ' ' || sqlerrm end;
end;
$$;
select results_eq(
  $$ select pg_temp.write('delete from public.articles where id = $A', n), pg_temp.write('delete from editorial.article_events where article_id = $A;
       delete from public.articles where id = $A; delete from editorial.review_records where text_id = $A; delete from editorial.articles where id = $A', n)
     from unnest(array[14, 13, 6]) with ordinality as texts (n, nr) order by nr $$,
  $$ values ('written', 'written'), ('refused', 'refused'), ('refused', 'refused') $$,
  'NFR1.46: the article and its public row can be deleted for a returned text, and not for one with a time or a published one'
);
alter table editorial.articles disable trigger articles_contributor_guard;
update editorial.articles set first_published_at = now() where id = pg_temp.id(14);
alter table editorial.articles enable trigger articles_contributor_guard;
select results_eq(
  $$ select pg_temp.outcome('karin', pg_temp.call('delete', 'karin', 14)), pg_temp.write('delete from public.articles where id = $A', 14) $$,
  $$ values ('once_public', 'written') $$, 'BR6.3: a contributor cannot delete one that has once been public. The guard lets it through for an administrator (leaving BR4.1)'
);
alter table editorial.articles disable trigger articles_contributor_guard;
update editorial.articles set first_published_at = null where id = pg_temp.id(14);
alter table editorial.articles enable trigger articles_contributor_guard;
select results_eq(
  $$ select pg_temp.act('karin', 'delete', 14) ->> 'outcome', pg_temp.outcome('karin', format('select public.contributor_delete(%L, %L, 1)', pg_temp.writer('karin'), pg_temp.id(14))),
       pg_temp.holding('kvasterord') $$,
  $$ values ('deleted', 'not_found', null::text) $$, 'BR6.2, BR6.4, NFR4.15: a deletion takes everything along, and nothing in any table has its words'
);
select results_eq(
  $$ select pg_temp.opens('karin', 14), pg_temp.opens('anna', 14), pg_temp.act('anna', 'publish', 50) ->> 'outcome',
       (select count(*)::integer from storage.objects where name like pg_temp.id(14) || '/%') $$,
  $$ values ('nnn', 'nnn', 'problems', 3) $$, 'BR6.2: its files are there until the night, but nobody can open them'
);

-- The cleaning (BR6.5, NFR7.62 to NFR7.66) -------------------------------------------------------------------------------------------------

select is(public.pictures_late(), false, 'NFR7.65: a cleaning that has not had time to run is not late');
-- Everything is old but one file that is not used, and those of the deleted text.
update storage.objects set created_at = now() - interval '25 hours'
where bucket_id = 'contributor-pictures' and name <> pg_temp.file(2, 3) and name not like pg_temp.id(14) || '/%';
insert into storage.objects (bucket_id, name, created_at) values ('contributor-pictures', 'skräp.jpg', now());
-- Only as a link in a draft.
select pg_temp.act('karin', 'save', 1, jsonb_build_object('body', format('En [länk](%s).', pg_temp.address(1, 3)))::text);
create temp table cleaning as select public.pictures_to_delete() as answer;
select results_eq(
  $$ select name from cleaning, jsonb_array_elements_text(answer -> 'names') as name
     where name not like pg_temp.id(11) || '/%' and name not like pg_temp.id(12) || '/%' order by name collate "C" $$,
  $$ select name from unnest(array[pg_temp.file(1, 1), pg_temp.file(1, 2), pg_temp.file(3, 3), pg_temp.file(3, 9), pg_temp.file(4, 3), pg_temp.file(5, 3), pg_temp.file(7, 1), pg_temp.file(8, 1),
       pg_temp.file(9, 1), pg_temp.file(10, 1), pg_temp.file(13, 3), pg_temp.file(14, 1), pg_temp.file(14, 2), pg_temp.file(14, 3), 'skräp.jpg']) as name order by name collate "C" $$,
  'BR6.5, NFR7.63: files of a text that is gone, and old ones that nothing names. One that is young, only linked to or only in a kept version stays'
);
select is(
  (select count(*)::integer from cleaning, jsonb_array_elements_text(answer -> 'names') as name where name like pg_temp.id(11) || '/%'), 50,
  'BR6.5: also those of a draft that was deleted'
);
select is(public.pictures_to_delete(), null, 'ND R-04: another run does not begin within an hour');
update editorial.picture_cleanings set began = now() - interval '2 hours';
create temp table again as select public.pictures_to_delete() as answer;
select is(
  (select jsonb_array_length(answer -> 'names') from again), (select jsonb_array_length(answer -> 'names') from cleaning),
  'NFR7.62: a run that never said that it was done is done again'
);
insert into editorial.picture_cleanings (began) values (now() - interval '91 days');
select public.pictures_deleted((select (answer ->> 'run')::bigint from again), 7);
update editorial.picture_cleanings set began = began - interval '3 hours';
select results_eq(
  $$ select public.pictures_to_delete(), (select string_agg(coalesce(files::text, '-'), ' ' order by id) from editorial.picture_cleanings) $$,
  $$ values (null::jsonb, '- - 7') $$, 'NFR7.66, ND R-04: one that is done is recorded, the oldest are removed, and nothing is done for 20 hours'
);
delete from editorial.picture_cleanings;
insert into editorial.picture_cleanings (began) values (now() - interval '4 days');
create temp table late as select public.pictures_late() as never;
update editorial.picture_cleanings set succeeded = now() - interval '2 days';
alter table late add column recent boolean;
update late set recent = public.pictures_late();
update editorial.picture_cleanings set succeeded = now() - interval '4 days';
select results_eq(
  $$ select never, recent, public.pictures_late() from late $$, $$ values (true, false, true) $$,
  'NFR7.65: it is late after three days without a success, also before the first one'
);
select is((select schedule from cron.job where jobname = 'pictures-clean'), '41 3 * * *', 'BR6.5: it runs every night');

-- Corrections to the part before, and the contributor's name (BR7.1, BR7.2, NFR4.17) --------------------------------------------------------------

select results_eq(
  $$ select n, public.commons_caller(pg_temp.person('anna'), pg_temp.id(n)) #>> '{article,headline}' from unnest(array[10, 13, 6, 50]) as n $$,
  $$ values (10, null), (13, null), (6, null), (50, 'Redaktionens egen') $$,
  'BR7.1, NFR4.16: nothing of a contributor''s is given to the AI service: waiting, accepted or published'
);
select results_eq(
  $$ select person ->> 'name', person ->> 'may_change_profile' from jsonb_array_elements(pg_temp.does('anna', 'select public.editorial_access()')) as person
     where person ->> 'contributor_id' in (pg_temp.writer('karin')::text, pg_temp.writer('nils')::text) order by 1 $$,
  $$ values ('Skribent karin', 'false'), ('Skribent nils', 'true') $$, 'BR7.2: editors see whose profile can be exchanged: until a text is accepted'
);
select results_eq(
  $$ select pg_temp.does('nils', 'select public.tool_me()') -> 'byline', pg_temp.does('karin', 'select public.tool_me()') -> 'byline' $$,
  $$ values ('{"name": "Profil nils", "slug": null, "role": null, "portrait_url": null, "portrait_alt": null}'::jsonb,
       '{"name": "Profil karin", "slug": "profil-karin", "role": "Krönikör", "portrait_url": null, "portrait_alt": null}'::jsonb) $$,
  'NFR4.17: a contributor gets the name in their profile, and the rest of it when readers can see it'
);

-- Many texts (NFR7.52) ----------------------------------------------------------------------------------------------------------------------

insert into editorial.contributor_texts (id, contributor_id, language, headline, state)
select pg_temp.id(1000 + n), pg_temp.writer('nils'), 'sv', 'Text ' || n, 'returned' from generate_series(1, 200) as n;
insert into editorial.articles (id, slug, language, headline, origin, from_contributor, held_by)
select pg_temp.id(1000 + n), 'manga-bilder-' || n, 'sv', 'Text ' || n, 'contributor', pg_temp.writer('nils'), 'contributor' from generate_series(1, 200) as n;
create function pg_temp.seconds(p_who text, p_call text) returns numeric language plpgsql as $$
declare
  v_start timestamptz := clock_timestamp();
begin
  perform pg_temp.does(p_who, p_call);
  return extract(epoch from clock_timestamp() - v_start);
end;
$$;
select cmp_ok(pg_temp.seconds('nils', 'select public.contributor_texts()'), '<', 1::numeric, 'NFR7.52: a list of 200 texts answers within a second');

select * from finish();
rollback;
