-- pgTAP tests for the link between an article and its translation (US-0103). Ids such as FR1.2 are those
-- of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/article_translations.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still.
--
-- editor_tool.test.sql tries every editorial_* function, also the new ones, with nulls as a visitor, a
-- signed-in person who is not an editor, and a removed, deleted or blocked one (NFR1).

begin;

create extension if not exists pgtap with schema extensions;

select plan(39);

-- People, articles and helpers -----------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f3000000-0000-4000-8000-000000000001', 'translate-anna@example.org', now(), now()),
  ('f3000000-0000-4000-8000-000000000002', 'translate-bertil@example.org', now(), now());
select editorial.add_editor('translate-anna@example.org', 'Anna Administratör');
select editorial.add_editor('translate-bertil@example.org', 'Bertil Redaktör');
select editorial.allow_admin('translate-anna@example.org', true);

create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      else json_build_object('role', 'authenticated', 'sub', 'f3000000-0000-4000-8000-00000000000' || case p_who
        when 'anna' then '1' when 'bertil' then '2' end)::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' else 'authenticated' end, true);
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b3000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
-- 1 and 3 are Swedish, 2 and 4 English, 5 has no language, 7 and 8 are Swedish. 6 is made below.
create function pg_temp.article(p_number integer) returns jsonb language sql as $$
  select jsonb_build_object(
    'headline', case p_number when 2 then 'The tvillingrubrik' else 'Tvilling ' || p_number end,
    'slug', 'tvilling-' || p_number,
    'body', case p_number
      when 1 then 'Om tvillingkropp och tvillingrubrik.'
      when 2 then 'On tvillingkropp.'
      when 3 then 'Också tvillingkropp.'
      else 'Text.' end,
    'language', case when p_number in (2, 4) then 'en' when p_number <> 5 then 'sv' end,
    'contributor_id', 'c3000000-0000-4000-8000-000000000001',
    'sections', jsonb_build_array('politik'));
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select (public.editorial_get(pg_temp.id(p_number)) ->> 'revision')::integer;
$$;
-- Each of these gives the outcome. A save has the text above, and the changes given.
create function pg_temp.save(p_number integer, p_changes jsonb default '{}') returns text language sql as $$
  select public.editorial_save(pg_temp.id(p_number), pg_temp.revision(p_number), pg_temp.article(p_number) || p_changes) ->> 'outcome';
$$;
create function pg_temp.publish(p_number integer, p_action text default 'publish', p_at timestamptz default null)
returns text language sql as $$
  select public.editorial_publish(pg_temp.id(p_number), pg_temp.revision(p_number), p_action, p_at) ->> 'outcome';
$$;
create function pg_temp.archive(p_number integer) returns text language sql as $$
  select public.editorial_archive(pg_temp.id(p_number), pg_temp.revision(p_number), null) ->> 'outcome';
$$;
create function pg_temp.connect(p_translation integer, p_original integer, p_mark text default 'machine')
returns text language sql as $$
  select public.editorial_set_translation(pg_temp.id(p_translation), pg_temp.id(p_original), p_mark) ->> 'outcome';
$$;
-- The link as the tool sees it from one article.
create function pg_temp.link(p_number integer) returns jsonb language sql as $$
  select public.editorial_translation(pg_temp.id(p_number)) -> 'translation';
$$;
-- The slugs of one page of hits, in rank order.
create function pg_temp.hits(
  p_query text, p_language text default null, p_limit integer default 24, p_offset integer default 0
)
returns text[] language sql as $$
  select coalesce(array_agg(a.slug order by hit.place), '{}')
  from public.search_articles(p_query, p_language, p_limit => p_limit, p_offset => p_offset) as found
  cross join lateral unnest(found.ids) with ordinality as hit (id, place)
  join public.articles a on a.id = hit.id;
$$;

insert into public.contributors (id, slug, name, role, bio)
values ('c3000000-0000-4000-8000-000000000001', 'par-skribent', 'Par Skribent', 'Testare', 'Text');
-- An external analysis, which only the job for analyses can make.
insert into editorial.articles (id, slug, language, headline, body, origin)
values (pg_temp.id(6), 'tvilling-6', 'sv', 'Tvilling 6', 'Text.', 'external_analysis');

select pg_temp.become('bertil');
select pg_temp.save(n) from unnest(array[1, 2, 3, 4, 5, 7, 8]) as n;
select pg_temp.publish(n) from unnest(array[1, 2, 3, 8]) as n;
select pg_temp.archive(7);
-- Readers have article 8 in Swedish, and its working version is English.
select pg_temp.save(8, '{"language": "en"}');

-- What can be linked (FR1.2) ------------------------------------------------------------------------

select results_eq(
  $$ select item ->> 'headline', item ->> 'state'
     from jsonb_array_elements(public.editorial_translation(pg_temp.id(2)) -> 'originals') as item
     where item ->> 'id' like 'b3000000-%' $$,
  $$ values ('Tvilling 1', 'published'), ('Tvilling 3', 'published') $$,
  'FR1.2: only articles in the other language, that are not archived, external or between two languages, are offered'
);
select results_eq(
  $$ select pg_temp.connect(3, 1), pg_temp.connect(1, 1), pg_temp.connect(5, 1) $$,
  $$ values ('same_language', 'same_language', 'same_language') $$,
  'FR1.2: two articles in one language, an article and itself, and one without a language are refused'
);
select results_eq(
  $$ select pg_temp.connect(8, 1), pg_temp.connect(2, 8) $$,
  $$ values ('same_language', 'same_language') $$,
  'FR1.2: and so is one whose published version is in another language than its working version'
);
select results_eq(
  $$ select pg_temp.connect(2, 7), pg_temp.connect(7, 2) $$,
  $$ values ('archived', 'archived') $$,
  'FR1.2: an archived article is refused on either side'
);
select results_eq(
  $$ select pg_temp.connect(2, 6), pg_temp.connect(6, 2) $$,
  $$ values ('origin_protected', 'origin_protected') $$,
  'FR1.2: and so is an external analysis'
);
select results_eq(
  $$ select pg_temp.connect(2, 99), public.editorial_translation(pg_temp.id(99)) ->> 'outcome',
       public.editorial_remove_translation(pg_temp.id(99)) ->> 'outcome' $$,
  $$ values ('not_found', 'not_found', 'not_found') $$,
  'FR1.2: and an article that does not exist'
);
select throws_ok(
  $$ select pg_temp.connect(2, 1, 'perfect') $$, '22023', 'Say how the translation was made.',
  'FR2.1: a translation has one of the three marks'
);
reset role;
select is_empty($$ select 1 from editorial.article_translations $$, 'FR1.2: nothing was stored by any of these');

-- Linking (FR1.1, FR1.3, FR2.1, FR2.2) ---------------------------------------------------------------

select pg_temp.become('bertil');
select is(pg_temp.connect(2, 1), 'done', 'FR1.1: an editor links a translation to its original');
select results_eq(
  $$ select link ->> 'role', link #>> '{other,id}', link #>> '{other,headline}', link #>> '{other,language}',
       link #>> '{other,state}', link #>> '{other,archived}'
     from (values (1, pg_temp.link(2)), (2, pg_temp.link(1))) as sides (place, link) order by place $$,
  $$ values
       ('translation', pg_temp.id(1)::text, 'Tvilling 1', 'sv', 'published', 'false'),
       ('original', pg_temp.id(2)::text, 'The tvillingrubrik', 'en', 'published', 'false') $$,
  'FR1.3: both say which side they are, and which the other article is'
);
select results_eq(
  $$ select link ->> 'mark', link ->> 'marked_by', (link ->> 'marked_at')::timestamptz,
       link ->> 'translation_changed', link ->> 'original_changed'
     from pg_temp.link(1) as link $$,
  $$ values ('machine', 'Bertil Redaktör', now(), 'false', 'false') $$,
  'FR2.1, FR2.2: the mark is stored with who set it and when'
);
select results_eq(
  $$ select pg_temp.connect(4, 1), pg_temp.connect(2, 3), pg_temp.connect(1, 4), pg_temp.connect(3, 2) $$,
  $$ values ('already_linked', 'already_linked', 'already_linked', 'already_linked') $$,
  'FR1.2: neither of them can be linked to a third article, as translation or as original'
);
select throws_ok(
  $$ select * from editorial.article_translations $$, '42501', null,
  'NFR1: an editor cannot read the table past the functions'
);

-- What readers get (FR1.5, FR3.1 to FR3.3, NFR1) --------------------------------------------------------

select pg_temp.become('visitor');
select results_eq(
  $$ select * from public.article_translations(array[pg_temp.id(1), pg_temp.id(2)]) order by article_id $$,
  $$ values
       (pg_temp.id(1), null, pg_temp.id(2), 'tvilling-2', 'The tvillingrubrik', 'en'),
       (pg_temp.id(2), 'machine', pg_temp.id(1), 'tvilling-1', 'Tvilling 1', 'sv') $$,
  'FR1.5, FR3.1, FR3.2: readers get the link both ways at once, and the mark on the translation only'
);
select results_eq(
  $$ select article_id from public.article_translations(array[pg_temp.id(1), pg_temp.id(3)]) $$,
  $$ values (pg_temp.id(1)) $$,
  'FR3.1: only for the articles asked for, and nothing for one without a link'
);

-- Searching (FR4) -------------------------------------------------------------------------------------------

select is(pg_temp.hits('tvillingkropp'), array['tvilling-1', 'tvilling-3'], 'FR4.1: a pair is one hit, the original when both match equally well');
select is(pg_temp.hits('tvillingrubrik'), array['tvilling-2'], 'FR4.1: and otherwise the one that matches best');
select results_eq(
  $$ select pg_temp.hits('tvillingkropp', 'en'), pg_temp.hits('tvillingkropp', 'sv') $$,
  $$ values (array['tvilling-2'], array['tvilling-1', 'tvilling-3']) $$,
  'FR4.3: with a language filter it is the version in that language'
);
select results_eq(
  $$ select pg_temp.hits('tvillingkropp', p_limit => 1), pg_temp.hits('tvillingkropp', p_limit => 1, p_offset => 1),
       pg_temp.hits('tvillingkropp', p_limit => 1, p_offset => 2) $$,
  $$ values (array['tvilling-1'], array['tvilling-3'], '{}'::text[]) $$,
  'FR4.4: "show more" neither repeats nor leaves out a hit'
);
select is((select total from public.search_articles('tvillingkropp', p_limit => 1)), 2::bigint, 'FR4.4: and the total counts the pair once');

-- The language is locked (FR1.6) ------------------------------------------------------------------------------

select pg_temp.become('bertil');
select throws_ok(
  $$ select pg_temp.save(2, '{"language": "sv"}') $$, '22023',
  'This article is linked to its other language version. Remove the link to change the language.',
  'FR1.6: the language of a translation cannot be changed'
);
select throws_ok(
  $$ select pg_temp.save(1, '{"language": null}') $$, '22023', null,
  'FR1.6: nor that of an original, or be taken away'
);

-- The texts change after the mark (FR2.3) ---------------------------------------------------------------------------

select pg_temp.save(1, '{"topic": "Ett ämne"}');
select is(pg_temp.link(2) ->> 'original_changed', 'false', 'FR2.3: a change outside headline, standfirst and body gives no warning');
select pg_temp.save(1, '{"body": "Om tvillingkropp, tvillingrubrik och mer."}');
select results_eq(
  $$ select link ->> 'original_changed', link ->> 'translation_changed', link ->> 'mark' from pg_temp.link(2) as link $$,
  $$ values ('true', 'false', 'machine') $$,
  'FR2.3: a changed original gives a warning, and the mark stays'
);
select pg_temp.save(2, '{"standfirst": "A new standfirst"}');
select is(pg_temp.link(1) ->> 'translation_changed', 'true', 'FR2.3: and so does a changed translation');
select pg_temp.become('anna');
select is(pg_temp.connect(2, 1, 'reviewed'), 'done', 'FR2.1: another editor sets the mark again');
select results_eq(
  $$ select link ->> 'mark', link ->> 'marked_by', link ->> 'original_changed', link ->> 'translation_changed'
     from pg_temp.link(2) as link $$,
  $$ values ('reviewed', 'Anna Administratör', 'false', 'false') $$,
  'FR2.2, FR2.3: the link says who, and the warnings are gone'
);

-- The link stays, and readers learn of public versions only (FR3.3, FR5.1) ----------------------------------------------

select results_eq(
  $$ select pg_temp.publish(1, 'update'), public.editorial_unpublish(pg_temp.id(2), pg_temp.revision(2)) ->> 'outcome' $$,
  $$ values ('done', 'done') $$,
  'FR5.1: a linked article can be published again and taken down'
);
select pg_temp.become('visitor');
select is_empty(
  $$ select * from public.article_translations(array[pg_temp.id(1), pg_temp.id(2)]) $$,
  'FR3.3, NFR1: an unpublished translation is not mentioned, and gets no answer itself'
);
select pg_temp.become('bertil');
select pg_temp.publish(2, 'schedule', now() + interval '1 day');
select pg_temp.become('visitor');
select is_empty(
  $$ select * from public.article_translations() where article_id in (pg_temp.id(1), pg_temp.id(2)) $$,
  'FR3.3, NFR1: nor is a scheduled one, also when every link is asked for'
);

select pg_temp.become('bertil');
select pg_temp.publish(2);
select pg_temp.archive(1);
select is(pg_temp.connect(2, 1, 'author_approved'), 'done', 'FR2.1: the mark can be changed while the original is archived');
select is(
  public.editorial_remove_translation(pg_temp.id(1)) ->> 'outcome', 'archived',
  'FR1.4: the link cannot be removed from an archived article'
);
select pg_temp.become('visitor');
select results_eq(
  $$ select * from public.article_translations(array[pg_temp.id(1), pg_temp.id(2)]) $$,
  $$ values (pg_temp.id(2), 'author_approved', null::uuid, null, null, null) $$,
  'FR3.3: a translation still says that it is one, and nothing about an original that is not public'
);
select pg_temp.become('bertil');
select public.editorial_restore(pg_temp.id(1), pg_temp.revision(1), null);
select pg_temp.publish(1);
select pg_temp.save(1, '{"headline": "Kastas"}');
select public.editorial_discard(pg_temp.id(1), pg_temp.revision(1));
select results_eq(
  $$ select link ->> 'mark', link #>> '{other,state}', link #>> '{other,headline}' from pg_temp.link(2) as link $$,
  $$ values ('author_approved', 'published', 'Tvilling 1') $$,
  'FR5.1: the link and its mark are still there after archive, restore, publishing, saving and discarding'
);

-- Removing (FR1.4) -------------------------------------------------------------------------------------------------------

select results_eq(
  $$ select answer ->> 'outcome', answer ->> 'translation' from public.editorial_remove_translation(pg_temp.id(1)) as answer $$,
  $$ values ('done', null) $$,
  'FR1.4: the link can be removed from the original'
);
select pg_temp.connect(2, 1);
select public.editorial_remove_translation(pg_temp.id(2));
select results_eq(
  $$ select pg_temp.link(1), pg_temp.link(2), public.editorial_get(pg_temp.id(1)) ->> 'state', pg_temp.save(2, '{"language": "sv"}') $$,
  $$ values ('null'::jsonb, 'null'::jsonb, 'published', 'saved') $$,
  'FR1.4: or from the translation, and the articles are then ordinary ones'
);

-- Permanent delete (FR5.2) ---------------------------------------------------------------------------------------------------

-- 3 is the original of 4, and 2 becomes a translation of 1 again.
select pg_temp.save(2);
select pg_temp.connect(4, 3);
select pg_temp.connect(2, 1);
select pg_temp.archive(3);
select pg_temp.archive(2);
select pg_temp.become('anna');
select results_eq(
  $$ select public.editorial_delete(pg_temp.id(3), pg_temp.revision(3), null) ->> 'outcome',
       public.editorial_delete(pg_temp.id(2), pg_temp.revision(2), null) ->> 'outcome' $$,
  $$ values ('done', 'done') $$,
  'FR5.2: an archived original can be deleted, and so can an archived translation'
);
reset role;
select is_empty($$ select 1 from editorial.article_translations $$, 'FR5.2: their links are gone');
select pg_temp.become('bertil');
select is(pg_temp.connect(4, 1), 'done', 'FR5.2: and the two that are left can be linked like any others');

select * from finish();
rollback;
