-- pgTAP tests for archive, restore and permanent delete of articles (US-0612). Ids such as FR4.6 are
-- those of that work's requirements.
-- Run with: npx supabase start && npx supabase test db supabase/tests/article_archive.test.sql
-- Everything runs in one transaction that is rolled back, where now() stands still.
--
-- editor_tool.test.sql tries every editorial_* function, also the new ones, with nulls as a visitor, a
-- signed-in person who is not an editor, and a removed, deleted or blocked one.

begin;

create extension if not exists pgtap with schema extensions;

select plan(28);

-- People, articles and helpers -----------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f2000000-0000-4000-8000-000000000001', 'archive-anna@example.org', now(), now()),
  ('f2000000-0000-4000-8000-000000000002', 'archive-bertil@example.org', now(), now()),
  ('f2000000-0000-4000-8000-000000000003', 'archive-cecilia@example.org', now(), now());
select editorial.add_editor('archive-anna@example.org', 'Anna Administratör');
select editorial.add_editor('archive-bertil@example.org', 'Bertil Redaktör');
select editorial.add_editor('archive-cecilia@example.org', 'Cecilia Redaktör');
select editorial.allow_admin('archive-anna@example.org', true);

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('f2000000-0000-4000-8000-00000000000' || case p_who
    when 'anna' then '1' when 'bertil' then '2' when 'cecilia' then '3' end)::uuid;
$$;
create function pg_temp.become(p_who text) returns void language sql as $$
  select
    set_config('request.jwt.claims', case p_who
      when 'visitor' then '{"role":"anon"}'
      else json_build_object('role', 'authenticated', 'sub', pg_temp.person(p_who))::text
    end, true),
    set_config('role', case p_who when 'visitor' then 'anon' else 'authenticated' end, true);
$$;
create function pg_temp.id(p_number integer) returns uuid language sql as $$
  select ('b2000000-0000-4000-8000-' || lpad(p_number::text, 12, '0'))::uuid;
$$;
-- 1: only the deleted article uses it. 2: another article uses it too. 3: a contributor's portrait.
create function pg_temp.image_name(p_number integer) returns text language sql as $$
  select case p_number
    when 1 then '11111111-1111-4111-8111-111111111111.jpg'
    when 2 then '22222222-2222-4222-8222-222222222222.webp'
    else '33333333-3333-4333-8333-333333333333.jpg' end;
$$;
create function pg_temp.image(p_number integer) returns text language sql as $$
  select 'https://exempel.supabase.co/storage/v1/object/public/images/' || pg_temp.image_name(p_number);
$$;
-- Article 1 has image 1 as lead image and images 2 and 3 in its text. Article 2 is the other side of
-- article 1, with image 2 as lead image.
create function pg_temp.article(p_number integer) returns jsonb language sql as $$
  select jsonb_build_object(
    'headline', case p_number when 1 then 'Arkiv ett' else 'Arkiv två' end,
    'slug', case p_number when 1 then 'arkiv-ett' else 'arkiv-tva' end,
    'body', case p_number
      when 1 then E'Text om arkivet.\n\n![Delad bild](' || pg_temp.image(2) || E')\n\n![Porträtt](' || pg_temp.image(3) || ')'
      else 'Den andra sidan.' end,
    'language', 'sv',
    'format', case p_number when 1 then 'editorial' else 'opposing_view' end,
    'paired_article_id', case p_number when 2 then pg_temp.id(1) end,
    'contributor_id', 'c2000000-0000-4000-8000-000000000001',
    'sections', jsonb_build_array('debatt'),
    'lead_image_url', pg_temp.image(p_number),
    'lead_image_alt', 'Bild');
$$;
create function pg_temp.revision(p_number integer) returns integer language sql as $$
  select (public.editorial_get(pg_temp.id(p_number)) ->> 'revision')::integer;
$$;

insert into public.contributors (id, slug, name, role, bio, portrait_url, portrait_alt)
values ('c2000000-0000-4000-8000-000000000001', 'arkiv-skribent', 'Arkiv Skribent', 'Testare', 'Text', pg_temp.image(3), 'Porträtt');

insert into editorial.sources (id, name, feed_url) values ('arkiv-kalla', 'Arkivkällan', 'https://example.org/feed/v1');
insert into editorial.analyses (id, source_id, external_id, published_on, current_version, text_version) values
  ('d2000000-0000-4000-8000-000000000001', 'arkiv-kalla', 'arkiv-a', '2026-12-14', repeat('a', 16), repeat('a', 16)),
  ('d2000000-0000-4000-8000-000000000002', 'arkiv-kalla', 'arkiv-b', '2026-12-14', repeat('a', 16), repeat('a', 16));
insert into editorial.analysis_versions (analysis_id, version, status, content) values
  ('d2000000-0000-4000-8000-000000000001', repeat('a', 16), 'published', '{}'),
  ('d2000000-0000-4000-8000-000000000002', repeat('a', 16), 'published', '{}');

select pg_temp.become('bertil');
select public.editorial_save(pg_temp.id(1), null, pg_temp.article(1));
select public.editorial_publish(pg_temp.id(1), 1, 'publish');
select public.editorial_link_analysis(pg_temp.id(1), 'd2000000-0000-4000-8000-000000000001', true);
select public.editorial_save(pg_temp.id(2), null, pg_temp.article(2));
select public.editorial_publish(pg_temp.id(2), 1, 'publish');
select public.editorial_save(pg_temp.id(3), null, '{"headline": "Arkiv tre", "slug": "arkiv-tre"}');

-- A finished draft run that wrote article 1, with its cost.
reset role;
insert into editorial.draft_runs (
  analysis_id, version, language, line_version, status, requested_by, finished_at, model, cost_usd, max_cost_usd,
  claims, article_id
)
values (
  'd2000000-0000-4000-8000-000000000001', repeat('a', 16), 'sv', 1, 'finished', pg_temp.person('bertil'), now(), 'm',
  0.25, 0.5, '[{"claim": "Ett påstående"}]', pg_temp.id(1)
);

-- Archive (FR1) ------------------------------------------------------------------------------------

select pg_temp.become('bertil');
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{article,archived}', answer #>> '{article,state}'
     from public.editorial_archive(pg_temp.id(1), pg_temp.revision(1), ' Inaktuell ') as answer $$,
  $$ values ('done', 'true', 'draft') $$,
  'FR1.1, FR1.2: an editor archives a published article, which is then a draft'
);
select pg_temp.become('visitor');
select is_empty($$ select 1 from public.articles where id = pg_temp.id(1) $$, 'FR1.3: readers cannot reach it');
reset role;
select results_eq(
  $$ select p.status, p.published_at,
       (select ev.action from editorial.article_events ev where ev.article_id = p.id order by ev.id desc limit 1)
     from public.articles p where p.id = pg_temp.id(1) $$,
  $$ values ('draft', null::timestamptz, 'unpublished') $$,
  'FR1.2: its public row is taken down as by unpublishing, and that is recorded'
);
select results_eq(
  $$ select action, slug, headline, actor, reason from editorial.article_removals where article_id = pg_temp.id(1) $$,
  $$ values ('archived', 'arkiv-ett', 'Arkiv ett', pg_temp.person('bertil'), 'Inaktuell') $$,
  'FR5.1, FR1.5: the archiving is recorded with who, the address, the headline and the trimmed reason'
);

select pg_temp.become('bertil');
select is(
  public.editorial_archive(pg_temp.id(1), pg_temp.revision(1), null) ->> 'outcome', 'already_archived',
  'FR1.1: an archived article cannot be archived again'
);
select results_eq(
  $$ select item ->> 'archived' from jsonb_array_elements(public.editorial_list()) as item
     where (item ->> 'id')::uuid in (pg_temp.id(1), pg_temp.id(3)) order by item ->> 'slug' $$,
  $$ values ('true'), ('false') $$,
  'FR2.1: the list says which articles are archived'
);

-- Nothing changes an archived article (FR2.2) ----------------------------------------------------------

select throws_ok(
  $$ select public.editorial_save(pg_temp.id(1), pg_temp.revision(1), pg_temp.article(1) || '{"headline": "Ändrad"}') $$,
  '22023', 'This article is archived. Restore it first.',
  'FR2.2: an archived article cannot be saved'
);
select throws_ok(
  $$ select public.editorial_publish(pg_temp.id(1), pg_temp.revision(1), 'publish') $$,
  '22023', 'This article is archived. Restore it first.',
  'FR2.2: nor published'
);
select throws_ok(
  $$ select public.editorial_link_analysis(pg_temp.id(1), 'd2000000-0000-4000-8000-000000000002', true) $$,
  '22023', 'This article is archived. Restore it first.',
  'FR2.2: nor linked to an analysis'
);
reset role;
select results_eq(
  $$ select w.headline, p.status, (select count(*)::integer from editorial.article_analyses l where l.article_id = w.id)
     from editorial.articles w join public.articles p on p.id = w.id where w.id = pg_temp.id(1) $$,
  $$ values ('Arkiv ett', 'draft', 1) $$,
  'FR2.2: and the article is unchanged'
);

-- Restore (FR2.3) ---------------------------------------------------------------------------------------

select pg_temp.become('bertil');
select results_eq(
  $$ select answer ->> 'outcome', answer #>> '{article,archived}', answer #>> '{article,state}', answer #>> '{article,slug}'
     from public.editorial_restore(pg_temp.id(1), pg_temp.revision(1), null) as answer $$,
  $$ values ('done', 'false', 'draft', 'arkiv-ett') $$,
  'FR2.3: an editor restores it as an unpublished draft at the same address'
);
reset role;
select results_eq(
  $$ select action, reason from editorial.article_removals where article_id = pg_temp.id(1) order by id $$,
  $$ values ('archived', 'Inaktuell'), ('restored', null) $$,
  'FR5.1, FR2.4: the restore is recorded, without a reason when none is given'
);
select pg_temp.become('bertil');
select is(
  public.editorial_restore(pg_temp.id(1), pg_temp.revision(1), null) ->> 'outcome', 'not_archived',
  'FR2.3: an article that is not archived cannot be restored'
);

-- Permanent delete (FR3.3, FR4) -----------------------------------------------------------------------------

select public.editorial_archive(pg_temp.id(1), pg_temp.revision(1), null);
select is(public.editorial_get(pg_temp.id(1)) ->> 'may_delete', 'false', 'FR3.3: an editor is not offered delete');
select pg_temp.become('anna');
select is(public.editorial_get(pg_temp.id(1)) ->> 'may_delete', 'true', 'FR3.3: an administrator is');

select pg_temp.become('bertil');
select results_eq(
  $$ select public.editorial_delete(pg_temp.id(1), pg_temp.revision(1), null) ->> 'outcome',
       public.editorial_get(pg_temp.id(1)) ->> 'archived' $$,
  $$ values ('not_allowed', 'true') $$,
  'FR4.1: an editor who is not an administrator gets "not allowed", and nothing is deleted'
);
select pg_temp.become('anna');
select is(
  public.editorial_delete(pg_temp.id(3), pg_temp.revision(3), null) ->> 'outcome', 'not_archived',
  'FR4.1: an administrator cannot delete an article that is not archived'
);
select results_eq(
  $$ select answer ->> 'outcome', answer -> 'images'
     from public.editorial_delete(pg_temp.id(1), pg_temp.revision(1), 'Felpublicerad') as answer $$,
  $$ values ('done', jsonb_build_array(pg_temp.image_name(1))) $$,
  'FR4.6: an administrator deletes it, and only the image that nothing else uses is to be removed'
);

reset role;
select is(
  (select count(*)::integer from editorial.articles where id = pg_temp.id(1))
    + (select count(*)::integer from public.articles where id = pg_temp.id(1))
    + (select count(*)::integer from editorial.article_events where article_id = pg_temp.id(1))
    + (select count(*)::integer from editorial.article_analyses where article_id = pg_temp.id(1)),
  0,
  'FR4.3: its working version, public row, kept copies and analysis links are gone'
);
select is(
  (select count(*)::integer from editorial.analyses where id = 'd2000000-0000-4000-8000-000000000001'), 1,
  'FR4.3: the analysis itself stays'
);
select results_eq(
  $$ select status, article_id, deleted_article_id, claims, cost_usd::text
     from editorial.draft_runs where deleted_article_id = pg_temp.id(1) $$,
  $$ values ('finished', null::uuid, pg_temp.id(1), null::jsonb, '0.250000') $$,
  'FR4.5: the draft run stays finished with its cost, detached and without the text'
);
select results_eq(
  $$ select action, actor, reason from editorial.article_removals where article_id = pg_temp.id(1) order by id $$,
  $$ values
       ('archived', pg_temp.person('bertil'), 'Inaktuell'),
       ('restored', pg_temp.person('bertil'), null),
       ('archived', pg_temp.person('bertil'), null),
       ('deleted', pg_temp.person('anna'), 'Felpublicerad') $$,
  'FR5.2: the record survives the delete and names the administrator'
);
select results_eq(
  $$ select w.paired_article_id, p.paired_article_id, p.status
     from editorial.articles w join public.articles p on p.id = w.id where w.id = pg_temp.id(2) $$,
  $$ values (null::uuid, null::uuid, 'published') $$,
  'FR4.4: the other side of the pair stays, no longer paired'
);
select results_eq(
  $$ select name from editorial.image_deletions where article_id = pg_temp.id(1) $$,
  $$ values (pg_temp.image_name(1)) $$,
  'FR4.6: only that image is listed for removal'
);

-- Only an administrator may remove the listed file (FR4.6, NFR1).
select pg_temp.become('anna');
select results_eq(
  $$ select editorial.may_remove_image(pg_temp.image_name(1)), editorial.may_remove_image(pg_temp.image_name(2)) $$,
  $$ values (true, false) $$,
  'NFR1: an administrator may remove a listed file, and no other'
);
select pg_temp.become('bertil');
select is(editorial.may_remove_image(pg_temp.image_name(1)), false, 'NFR1: an editor may remove none');

select results_eq(
  $$ select public.editorial_save(pg_temp.id(4), null, '{"headline": "Arkiv ett", "slug": "arkiv-ett"}') ->> 'outcome',
       public.editorial_save(pg_temp.id(4), null, '{"headline": "Arkiv ett", "slug": "arkiv-ett", "slug_proposed": true}')
         #>> '{article,slug}' $$,
  $$ values ('slug_taken', 'arkiv-ett-2') $$,
  'FR4.7: the deleted address is never given to another article'
);

-- The administrator right goes with the access (FR3.2) --------------------------------------------------

reset role;
select editorial.allow_admin('archive-cecilia@example.org', true);
select editorial.remove_editor('archive-cecilia@example.org');
select editorial.add_editor('archive-cecilia@example.org', 'Cecilia Redaktör');
select is(
  (select is_admin from editorial.editors where user_id = pg_temp.person('cecilia')), false,
  'FR3.2: a removed administrator who is added again is not an administrator'
);

select * from finish();
rollback;
