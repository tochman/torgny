-- pgTAP tests for images from Wikimedia Commons (US-0614). Ids such as FR3.2 are those of that work's
-- requirements.
-- Run in CI on a pull request (supabase test db): there is no Docker on the developer's machine.
-- Everything runs in one transaction that is rolled back, where now() stands still.

begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

-- People, articles and helpers -----------------------------------------------------------------

insert into auth.users (id, email, email_confirmed_at, created_at) values
  ('f3000000-0000-4000-8000-000000000001', 'commons-anna@example.org', now(), now()),
  ('f3000000-0000-4000-8000-000000000002', 'commons-nobody@example.org', now(), now());
select editorial.add_editor('commons-anna@example.org', 'Anna Redaktör');

create function pg_temp.person(p_who text) returns uuid language sql as $$
  select ('f3000000-0000-4000-8000-00000000000' || case p_who when 'anna' then '1' else '2' end)::uuid;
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
create function pg_temp.id() returns uuid language sql as $$ select 'b3000000-0000-4000-8000-000000000001'::uuid $$;
create function pg_temp.revision() returns integer language sql as $$
  select (public.editorial_get(pg_temp.id()) ->> 'revision')::integer;
$$;
create function pg_temp.article(p_source text) returns jsonb language sql as $$
  select jsonb_build_object(
    'headline', 'Bild från Commons',
    'slug', 'bild-fran-commons',
    'body', 'Text.',
    'language', 'sv',
    'format', 'editorial',
    'contributor_id', 'c3000000-0000-4000-8000-000000000001',
    'sections', jsonb_build_array('debatt'),
    'lead_image_url', 'https://exempel.supabase.co/storage/v1/object/public/images/33333333-3333-4333-8333-333333333333.jpg',
    'lead_image_alt', 'Riksdagshuset',
    'lead_image_credit', 'Foto: Anna Ek, CC BY-SA 4.0, via Wikimedia Commons',
    'lead_image_source_url', p_source);
$$;

insert into public.contributors (id, slug, name, role, bio)
values ('c3000000-0000-4000-8000-000000000001', 'commons-skribent', 'Commons Skribent', 'Testare', 'Text');

-- The Commons page of a lead image (FR3.2) ----------------------------------------------------------

select pg_temp.become('anna');
select is(
  public.editorial_save(pg_temp.id(), null, pg_temp.article('https://commons.wikimedia.org/wiki/File:Riksdagshuset.jpg'))
    -> 'article' ->> 'lead_image_source_url',
  'https://commons.wikimedia.org/wiki/File:Riksdagshuset.jpg',
  'FR3.2: the Commons page of the lead image is saved and given back'
);
select is(
  public.editorial_save(pg_temp.id(), 1, pg_temp.article('https://example.org/File:X.jpg')) -> 'problems',
  '[{"field": "lead_image_source_url", "reason": "invalid", "detail": null}]'::jsonb,
  'FR3.2: an address that is not on Commons is refused'
);
select is(
  (public.editorial_get(pg_temp.id()) ->> 'revision')::integer, 1,
  'FR3.2: and nothing is saved then'
);
select is(
  public.editorial_publish(pg_temp.id(), pg_temp.revision(), 'publish') ->> 'outcome', 'done',
  'FR3.3: an article with a Commons image can be published'
);
reset role;
select is(
  (select lead_image_source_url from public.articles where id = pg_temp.id()),
  'https://commons.wikimedia.org/wiki/File:Riksdagshuset.jpg',
  'FR3.3: readers get the Commons page'
);
select throws_ok(
  $$ update public.articles set lead_image_source_url = 'javascript:alert(1)' where id = pg_temp.id() $$,
  '23514', null,
  'FR3.2: the table itself refuses anything else'
);
select pg_temp.become('anna');
select is(
  public.editorial_save(pg_temp.id(), pg_temp.revision(), pg_temp.article(null)) -> 'article' ->> 'has_changes', 'true',
  'FR3.2: taking the Commons page away is a change to what readers see'
);
select is(
  public.editorial_discard(pg_temp.id(), pg_temp.revision()) -> 'article' ->> 'lead_image_source_url',
  'https://commons.wikimedia.org/wiki/File:Riksdagshuset.jpg',
  'NFR7: discarding the change brings the Commons page back'
);
select is(
  public.editorial_save(pg_temp.id(), pg_temp.revision(), pg_temp.article(null) - 'lead_image_source_url') -> 'article' ->> 'lead_image_source_url',
  null,
  'NFR7: a save from a tool that does not know the field leaves it empty, as for an uploaded image'
);

-- Who may call the function's database functions (NFR1) ----------------------------------------------

reset role;
select is_empty(
  $$ select p.proname from pg_proc p cross join unnest(array['anon', 'authenticated']) as r (name)
     where p.pronamespace = 'public'::regnamespace
       and p.proname in ('commons_caller', 'image_help_start', 'image_help_finish')
       and has_function_privilege(r.name, p.oid, 'execute') $$,
  'NFR1: only the function may run them'
);
select is_empty(
  $$ select r.name from unnest(array['anon', 'authenticated', 'service_role']) as r (name)
     where has_table_privilege(r.name, 'editorial.image_help_runs', 'select, insert, update, delete') $$,
  'NFR1: no role can reach the new table'
);
select pg_temp.become('service');
select is(public.commons_caller(pg_temp.person('nobody')), null, 'NFR1: a person who is not an editor is no caller');
select is(
  public.commons_caller(pg_temp.person('anna'), pg_temp.id()) -> 'article' ->> 'headline', 'Bild från Commons',
  'FR4.1: an editor is, with the headline that search words are suggested from'
);

-- AI help counts in the month's budget (NFR4) ----------------------------------------------------------

reset role;
update editorial.draft_budget set usd_per_month = 1;
select pg_temp.become('service');
select is(
  public.image_help_start(pg_temp.person('nobody'), 'words', 'claude-haiku-5-5', 0.01) ->> 'outcome', 'refused',
  'NFR1: nobody but an editor can book AI help'
);
select is(
  public.image_help_start(pg_temp.person('anna'), 'words', 'claude-haiku-5-5', 2) ->> 'outcome', 'budget',
  'FR4.4: AI help that does not fit in what is left of the month is refused'
);
reset role;
create temporary table started as
  select (public.image_help_start(pg_temp.person('anna'), 'alt', 'claude-haiku-5-5', 0.5) ->> 'id')::uuid as id;
-- Read in its own statement: draft_cost() is stable, so in the booking statement it would not see the new run.
select is(
  editorial.draft_cost(), 0.5::numeric,
  'NFR4: while it runs, its highest cost counts as the cost of drafts'
);
select public.image_help_finish((select id from started), 100, 20, 0.00002);
select is(editorial.draft_cost(), 0.00002::numeric, 'NFR4: and afterwards what it cost');

select * from finish();
rollback;
