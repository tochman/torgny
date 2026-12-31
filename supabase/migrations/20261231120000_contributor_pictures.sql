-- Contributors add their own pictures and delete their drafts (US-0201, the fourth part). Ids such as
-- "pictures BR2.4" are those of this part's rules, "decisions BR…" those of 20261231110000_contributor_decisions.sql,
-- "writing BR…" those of 20261231090000_contributor_writing.sql.
--
-- How it fits together:
--   * A picture is a file in the closed storage `contributor-pictures`, named {text}/{picture}.jpg or .webp. In a text
--     its address is /bilder/{text}/{picture}.jpg. Nobody can open that address before the text is public.
--   * Who may open a picture is never stored. It is worked out at every request, from the text's id in its name:
--     editorial.may_open_picture for somebody who is signed in, public.public_picture for readers.
--   * editorial.pictures_in is the only place that knows which pictures a version uses.
--   * A deleted text takes everything about it along in one step. Its files are closed from that moment, and are
--     deleted the next night by the function `pictures`, since the database cannot delete files itself.
--
-- Deleting takes the locks in the usual order: the article with its public row, the text, the contributor.

-- Tables -------------------------------------------------------------------------------

create table editorial.picture_cleanings (
  id bigint generated always as identity primary key,
  began timestamptz not null default now(),
  succeeded timestamptz,
  files integer
);

comment on table editorial.picture_cleanings is 'One row for each time that files nothing uses were to be deleted (pictures BR6.5). Rows older than 90 days are deleted by the next run.';

alter table editorial.picture_cleanings enable row level security;

-- Before the first success, how late the cleaning is counts from here. An hour ago, so that the first run may begin.
insert into editorial.picture_cleanings (began) values (now() - interval '1 hour');

-- Helpers: which pictures -----------------------------------------------------------------------------------

-- The addresses under /bilder/ that a version uses as pictures: the main picture, and those in the text that are shown
-- as pictures. An address in an ordinary link does not count. Splits the text as parseArticleBody does.
create function editorial.pictures_in(p_body text, p_lead_image text)
returns setof text
language sql
immutable
set search_path = ''
as $$
  select p_lead_image where p_lead_image like '/bilder/%'
  union
  select found.image[1]
  from regexp_split_to_table(coalesce(p_body, ''), '\n\s*\n') as block
  cross join lateral regexp_match(block, '^\s*!\[[^\]]*\]\((/bilder/[^\s)]+)\)') as found (image)
  where found.image is not null;
$$;

-- Those of them that belong to another text than the one with this id (pictures BR2.6).
create function editorial.foreign_pictures(p_id uuid, p_body text, p_lead_image text)
returns setof text
language sql
immutable
set search_path = ''
as $$
  select address from editorial.pictures_in(p_body, p_lead_image) as address
  where address !~ ('^/bilder/' || p_id || '/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|webp)$')
  order by address collate "C";
$$;

-- Whether a file's name in the storage has the right form.
create function editorial.is_picture_name(p_name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|webp)$', false);
$$;

-- Whether readers have been able to open an article at some time (pictures BR6.3). A time that was set and never came
-- does not count. What takes an article down must fill in first_published_at before it does.
create function editorial.once_public(p_article uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from editorial.articles w where w.id = p_article and w.first_published_at is not null)
    or exists (select 1 from public.articles p where p.id = p_article and editorial.state_of(p) = 'published');
$$;

-- Whether a contributor can add one more picture to a text now, or why not (pictures BR1.3). Asked by the page before a
-- file is sent, and by the storage again. The day is counted by the account that added the files, so that deleting a
-- draft does not start it again. Two files at the same moment can pass a limit by one, which does no harm.
create function editorial.picture_room(p_contributor editorial.contributors, p_text uuid)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when editorial.terms_missing(p_contributor) then 'terms_required'
    when t.id is null then 'not_found'
    when t.state not in ('draft', 'returned') then 'state_changed'
    when (
      select count(*) from storage.objects o
      where o.bucket_id = 'contributor-pictures' and o.name like p_text || '/%'
    ) >= 50 then 'text_full'
    when (
      select count(*) from storage.objects o
      where o.bucket_id = 'contributor-pictures' and o.owner_id = p_contributor.account_id::text
        and o.created_at > now() - interval '24 hours'
    ) >= 100 then 'day_full'
    else 'ok'
  end
  from (select 1) as one
  left join editorial.contributor_texts t on t.id = p_text and t.contributor_id = p_contributor.id;
$$;

-- Helpers: who may -------------------------------------------------------------------------------------------

-- Whether the signed-in person may open a file that is not public (pictures BR2.2, BR2.3). Run by the storage at every
-- request. Never raises: that would also stop requests for other files.
--   * Contributors open those in their own texts, whatever the state, also while there are new terms to accept.
--   * Editors open those of a text while they hold it, if a version uses the file: the working one, the public one, a
--     kept one, or the contributor's copy, which nobody can change meanwhile.
create function editorial.may_open_picture(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_text uuid;
begin
  if not editorial.is_picture_name(p_name) then
    return false;
  end if;
  v_text := split_part(p_name, '/', 1)::uuid;
  if exists (
    select 1 from editorial.contributor_texts t
    where t.id = v_text and t.contributor_id = (editorial.current_contributor()).id
  ) then
    return true;
  end if;
  return editorial.is_editor() and exists (
    select 1
    from editorial.articles w
    join editorial.contributor_texts t on t.id = w.id
    cross join lateral (
      select editorial.pictures_in(w.body, w.lead_image_url)
      union all
      select editorial.pictures_in(t.body, t.lead_image_url)
      union all
      select editorial.pictures_in(p.body, p.lead_image_url) from public.articles p where p.id = w.id
      union all
      select editorial.pictures_in(ev.content ->> 'body', ev.content ->> 'lead_image_url')
      from editorial.article_events ev
      where ev.article_id = w.id and ev.content is not null
    ) as used (address)
    where w.id = v_text and w.held_by = 'editors' and used.address = '/bilder/' || p_name
  );
end;
$$;

-- Whether the signed-in person may add a file with this name (pictures BR1.3). Never raises either.
create function editorial.may_add_picture(p_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c editorial.contributors;
begin
  if not editorial.is_picture_name(p_name) then
    return false;
  end if;
  c := editorial.current_contributor();
  return c.id is not null and editorial.picture_room(c, split_part(p_name, '/', 1)::uuid) = 'ok';
end;
$$;

comment on function editorial.may_open_picture(text) is 'Whether the signed-in person may open a contributor''s picture that is not public (pictures BR2.2, BR2.3).';
comment on function editorial.may_add_picture(text) is 'Whether the signed-in contributor may add a picture with this name (pictures BR1.3).';

-- The storage (pictures BR2.1) ----------------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contributor-pictures', 'contributor-pictures', false, 5242880, array['image/jpeg', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy contributor_pictures_read
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'contributor-pictures' and editorial.may_open_picture(name));

create policy contributor_pictures_add
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'contributor-pictures' and editorial.may_add_picture(name));

-- Rules add to each other, and the service is shared with Fulcrum: one wide rule there would open everything here. These
-- limit whatever other rules allow, in this storage only (pictures NFR3.6). "case" makes sure that the functions are not
-- asked about files in other storages.
create policy contributor_pictures_limit_read
  on storage.objects
  as restrictive
  for select
  to authenticated
  using (case when bucket_id <> 'contributor-pictures' then true else editorial.may_open_picture(name) end);

create policy contributor_pictures_limit_add
  on storage.objects
  as restrictive
  for insert
  to authenticated
  with check (case when bucket_id <> 'contributor-pictures' then true else editorial.may_add_picture(name) end);

create policy contributor_pictures_limit_change
  on storage.objects
  as restrictive
  for update
  to authenticated
  using (bucket_id <> 'contributor-pictures')
  with check (bucket_id <> 'contributor-pictures');

create policy contributor_pictures_limit_delete
  on storage.objects
  as restrictive
  for delete
  to authenticated
  using (bucket_id <> 'contributor-pictures');

create policy contributor_pictures_limit_visitors
  on storage.objects
  as restrictive
  for all
  to anon
  using (bucket_id <> 'contributor-pictures')
  with check (bucket_id <> 'contributor-pictures');

-- What the tool calls: pictures -----------------------------------------------------------------------------------

-- Whether there is room for one more picture, so that the page can say why not before it sends the file. Outcomes:
--   ok, text_full (50 files), day_full (100 files in 24 hours), state_changed (not a draft any more), terms_required,
--   not_found (also somebody else's)
create function public.contributor_picture_room(p_contributor uuid, p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_contributor is distinct from editorial.require_contributor(false) then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  return jsonb_build_object('outcome', editorial.picture_room(editorial.current_contributor(), p_id));
end;
$$;

-- What the function `pictures` calls ------------------------------------------------------------------------------

-- Whether anybody may open a picture right now: the article with its text's id is public, and the public version uses
-- it (pictures BR2.4). A set time that has not come, an article that is taken down, and a picture that is only in
-- unpublished changes give no right.
create function public.public_picture(p_text uuid, p_picture text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.articles p
    cross join lateral editorial.pictures_in(p.body, p.lead_image_url) as address
    where p.id = p_text and editorial.state_of(p) = 'published'
      and address = '/bilder/' || p_text || '/' || p_picture
  );
$$;

-- The files that may be deleted now, at most 1,000, and the run that it is (pictures BR6.5): those whose text is gone, and
-- those older than 24 hours whose name is nowhere in the text or in any version of its article. The name is looked for in
-- any form, also in a link, so that a file is kept too often rather than too seldom. Null when a run has succeeded in the
-- last 20 hours or began in the last hour, so it does no harm that anybody can ask the function for it.
create function public.pictures_to_delete()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_run bigint;
begin
  -- Two calls at the same moment are one run.
  lock table editorial.picture_cleanings in share row exclusive mode;
  if exists (
    select 1 from editorial.picture_cleanings
    where succeeded > now() - interval '20 hours' or began > now() - interval '1 hour'
  ) then
    return null;
  end if;
  insert into editorial.picture_cleanings default values returning id into v_run;
  return jsonb_build_object('run', v_run, 'names', (
    select coalesce(jsonb_agg(due.name), '[]')
    from (
      select o.name
      from storage.objects o
      cross join lateral (select split_part(o.name, '/', 1) as text_id, split_part(o.name, '/', 2) as file) as part
      where o.bucket_id = 'contributor-pictures'
        and (
          not editorial.is_picture_name(o.name)
          or not exists (select 1 from editorial.contributor_texts t where t.id::text = part.text_id)
          or (
            o.created_at < now() - interval '24 hours'
            and not exists (
              select 1 from editorial.contributor_texts t
              where t.id::text = part.text_id and strpos(to_jsonb(t)::text, part.file) > 0
            )
            and not exists (
              select 1 from editorial.articles w
              where w.id::text = part.text_id and strpos(to_jsonb(w)::text, part.file) > 0
            )
            and not exists (
              select 1 from public.articles p
              where p.id::text = part.text_id and strpos(to_jsonb(p)::text, part.file) > 0
            )
            and not exists (
              select 1 from editorial.article_events ev
              where ev.article_id::text = part.text_id and strpos(coalesce(ev.content::text, ''), part.file) > 0
            )
          )
        )
      order by o.created_at
      limit 1000
    ) as due
  ));
end;
$$;

-- Says that the files of a run are gone. A run that is never finished here has failed, and the next night tries again.
create function public.pictures_deleted(p_run bigint, p_files integer)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from editorial.picture_cleanings where began < now() - interval '90 days' and id <> p_run;
  update editorial.picture_cleanings set succeeded = now(), files = p_files where id = p_run;
$$;

-- Whether somebody has to look: no run has succeeded for three days.
create function public.pictures_late()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(max(succeeded), min(began), '-infinity') < now() - interval '3 days' from editorial.picture_cleanings;
$$;

comment on function public.contributor_picture_room(uuid, uuid) is 'The tool: whether a contributor can add one more picture to a text (pictures BR1.3).';
comment on function public.public_picture(uuid, text) is 'Function "pictures" only: whether anybody may open a contributor''s picture right now (pictures BR2.4).';
comment on function public.pictures_to_delete() is 'Function "pictures" only: begins a cleaning and gives the files that nothing uses (pictures BR6.5).';
comment on function public.pictures_deleted(bigint, integer) is 'Function "pictures" only: records that the files of a cleaning are gone (pictures BR6.5).';
comment on function public.pictures_late() is 'Function "pictures" only: whether no cleaning has succeeded for three days (pictures NFR7.65).';

-- Every night (pictures BR6.5). It is beside the function `feed`, whose address every release writes
-- (editorial.set_feed_address). Without that address, as on a developer's computer, nothing happens.
create function editorial.start_picture_cleaning()
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_address text := (select decrypted_secret from vault.decrypted_secrets where name = 'feed_address');
begin
  if v_address is null or v_address !~ '/feed$' then
    return;
  end if;
  perform net.http_post(
    url := regexp_replace(v_address, '/feed$', '/pictures'),
    body := '{"action": "clean"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json'),
    timeout_milliseconds := 30000
  );
end;
$$;

comment on function editorial.start_picture_cleaning() is 'Run every night by the job "pictures-clean": asks the function "pictures" to delete files that nothing uses (pictures BR6.5).';

select cron.schedule('pictures-clean', '41 3 * * *', 'select editorial.start_picture_cleaning()');

-- Submitting with pictures -----------------------------------------------------------------------------------------

-- What is wrong with the pictures of a text that is submitted (pictures BR3.1, BR3.2), one line for each kind. Allowed are
-- the text's own files, and whatever address the article already has from editors, but for one of another text.
create function editorial.picture_problems(p_text editorial.contributor_texts, p_article editorial.articles)
returns table (nth bigint, field text, reason text)
language sql
stable
set search_path = ''
as $$
  with allowed (address) as (
    select '/bilder/' || o.name from storage.objects o
    where o.bucket_id = 'contributor-pictures' and o.name like p_text.id || '/%'
    union all
    select known.address
    from (
      select found[1] from regexp_matches(coalesce(p_article.body, ''), '!\[[^\]]*\]\(([^\s)]+)\)', 'g') as found
      union all
      select p_article.lead_image_url
    ) as known (address)
    where known.address not like '/bilder/%'
  ),
  body_problem as (
    select found.reason, found.detail from editorial.body_problems(p_text.body) as found (reason, detail)
  )
  select 1::bigint, 'body', 'image_alt_missing'
  where exists (select 1 from body_problem where body_problem.reason = 'image_alt_missing')
  union all
  select 2, 'body', 'image_not_allowed'
  where exists (
      select 1 from regexp_matches(p_text.body, '!\[[^\]]*\]\(([^\s)]+)\)', 'g') as used (found)
      where used.found[1] not in (select address from allowed)
    )
    -- One that cannot be shown: it has no address, or stands inside a paragraph.
    or exists (
      select 1 from body_problem
      where body_problem.reason = 'image_invalid'
        or (body_problem.reason = 'image_misplaced' and body_problem.detail like '%](/bilder/%')
    )
  union all
  select 3, 'lead_image_url', 'image_not_allowed'
  where p_text.lead_image_url is not null and p_text.lead_image_url not in (select address from allowed)
  union all
  select 4, 'lead_image_alt', 'image_alt_missing'
  where p_text.lead_image_url is not null and editorial.is_blank(p_text.lead_image_alt);
$$;

-- Deleting (pictures BR6.1 to BR6.3) --------------------------------------------------------------------------------

-- Deletes everything about a contributor's text: the links to other articles, the kept versions, the public row, the
-- records, the article and the contributor's copy, or nothing. Nothing is written about it anywhere, since its headline and
-- address are the contributor's words too. Decides nothing: the caller holds the locks and has looked at the state. The
-- guard reads the contributor's copy, so that one goes last.
create function editorial.delete_text(p_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from editorial.article_translations where p_id in (translation_id, original_id);
  delete from editorial.article_events where article_id = p_id;
  delete from public.articles where id = p_id;
  delete from editorial.review_records where text_id = p_id;
  delete from editorial.articles where id = p_id;
  delete from editorial.contributor_texts where id = p_id;
end;
$$;

-- A contributor deletes a draft or returned text of their own that has never been public. New terms need not be accepted
-- first, since nothing is given to Torgny. Outcomes:
--   deleted
--   conflict       the text has been changed since it was opened, with when
--   state_changed  it is not a draft any more, with the text as it is now
--   once_public    readers have been able to open it
--   not_found      there is no such text, it is somebody else's, or it is already deleted
create function public.contributor_delete(p_contributor uuid, p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor uuid := editorial.require_contributor(false);
  t editorial.contributor_texts;
begin
  if p_contributor is distinct from v_contributor then
    raise exception 'Somebody else is signed in now.' using errcode = '42501';
  end if;
  perform 1 from editorial.articles where id = p_id and from_contributor = v_contributor for update;
  if found then
    perform 1 from public.articles where id = p_id for update;
  end if;
  select * into t from editorial.contributor_texts where id = p_id and contributor_id = v_contributor for update;
  perform 1 from editorial.contributors where id = v_contributor for update;
  perform editorial.require_contributor(true);

  if t.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if editorial.once_public(p_id) then
    return jsonb_build_object('outcome', 'once_public');
  end if;
  if t.state not in ('draft', 'returned') then
    return jsonb_build_object('outcome', 'state_changed', 'text', editorial.contributor_text_json(t));
  end if;
  if p_revision is distinct from t.revision then
    return jsonb_build_object('outcome', 'conflict', 'changed_at', t.saved_at);
  end if;
  perform editorial.delete_text(p_id);
  return jsonb_build_object('outcome', 'deleted');
end;
$$;

comment on function editorial.delete_text(uuid) is 'Deletes everything about a contributor''s text (pictures BR6.2). The caller decides whether it may be done.';
comment on function public.contributor_delete(uuid, uuid, integer) is 'The tool: a contributor deletes a draft or returned text that has never been public (pictures BR6.1).';

-- Whether the guard lets an article and its public row be deleted (pictures NFR1.46).
create function editorial.may_be_deleted(p_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from editorial.articles w
    join editorial.contributor_texts t on t.id = w.id
    where w.id = p_id and w.held_by = 'contributor' and t.state in ('draft', 'returned')
  ) and not editorial.once_public(p_id);
$$;

-- The contributor's own name ----------------------------------------------------------------------------------------

-- What readers see, or will see, as the writer of a person's texts (pictures NFR4.17): the name in the profile, or the one
-- in the invitation when there is none. The rest of the profile only when readers can see it too.
create function editorial.byline_json(p_contributor editorial.contributors)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'name', coalesce(profile.name, p_contributor.name),
    'slug', case when profile.visible_from <= now() then profile.slug end,
    'role', case when profile.visible_from <= now() then profile.role end,
    'portrait_url', case when profile.visible_from <= now() then profile.portrait_url end,
    'portrait_alt', case when profile.visible_from <= now() then profile.portrait_alt end
  )
  from (select 1) as one
  left join public.contributors profile on profile.id = p_contributor.profile_id;
$$;

-- Existing functions: a few words -------------------------------------------------------------------------------------

-- As in 20261231110000_contributor_decisions.sql: changes a function where only a few words are different, and stops the
-- migration when the words are not there.
create function pg_temp.change(p_function regprocedure, p_from text, p_to text)
returns void
language plpgsql
as $$
declare
  v_definition text := pg_catalog.pg_get_functiondef(p_function);
begin
  if strpos(v_definition, p_from) = 0 then
    raise exception 'The function % does not have the words to change.', p_function;
  end if;
  execute replace(v_definition, p_from, p_to);
end;
$$;

-- A draft has a main picture, with the same limits as an article.
select pg_temp.change('public.contributor_save(uuid, uuid, integer, jsonb)', words, words || added)
from (values
  ($w$  n.suggested_section := editorial.line(p_content, 'suggested_section');
$w$, $w$  n.lead_image_url := editorial.line(p_content, 'lead_image_url');
  -- What is said about a picture goes with it.
  if n.lead_image_url is not null then
    n.lead_image_alt := editorial.line(p_content, 'lead_image_alt');
    n.lead_image_credit := editorial.line(p_content, 'lead_image_credit');
  end if;
$w$),
  ($w$(6, 'body', 'too_long', char_length(n.body) > 200000)$w$, $w$,
    (7, 'lead_image_url', 'too_long', char_length(n.lead_image_url) > 2000),
    (8, 'lead_image_alt', 'too_long', char_length(n.lead_image_alt) > 1000),
    (9, 'lead_image_credit', 'too_long', char_length(n.lead_image_credit) > 300)$w$),
  ($w$id, contributor_id, language, headline, standfirst, body, suggested_format, suggested_section$w$, $w$,
      lead_image_url, lead_image_alt, lead_image_credit$w$),
  ($w$p_id, v_contributor, n.language, n.headline, n.standfirst, n.body, n.suggested_format, n.suggested_section$w$, $w$,
      n.lead_image_url, n.lead_image_alt, n.lead_image_credit$w$),
  ($w$(t.language, t.headline, t.standfirst, t.body, t.suggested_format, t.suggested_section$w$, $w$,
      t.lead_image_url, t.lead_image_alt, t.lead_image_credit$w$),
  ($w$(n.language, n.headline, n.standfirst, n.body, n.suggested_format, n.suggested_section$w$, $w$,
      n.lead_image_url, n.lead_image_alt, n.lead_image_credit$w$),
  ($w$    suggested_section = n.suggested_section,
$w$, $w$    lead_image_url = n.lead_image_url,
    lead_image_alt = n.lead_image_alt,
    lead_image_credit = n.lead_image_credit,
$w$)
) as changed (words, added);

-- Submitting asks editorial.picture_problems, instead of refusing every new picture. In this order, since the function is
-- checked after each change: the variable goes last.
select pg_temp.change('public.contributor_submit(uuid, uuid, integer)', words, new_words)
from (values
  ($w$    -- No other picture is allowed until contributors can add their own (writing BR5.2). One line says it.
    select 5, 0, 'body', 'image_not_allowed', null where v_body ~ '!\[[^\]]*\]\(' or v_body ~ '(^|\n)\s*!\['
    union all
    select 6, 0, 'lead_image_url', 'image_not_allowed', null
    where t.lead_image_url is not null and t.lead_image_url is distinct from w.lead_image_url
$w$, $w$    -- One line for each kind of problem (pictures BR3.1, BR3.2).
    select 5, picture.nth, picture.field, picture.reason, null from editorial.picture_problems(t, w) as picture
$w$),
  ($w$  -- The text without the pictures that the article already has.
  select coalesce(string_agg(
    case
      when part.found[1] is not null
        and part.found[1] in (
          select known.found[1] from regexp_matches(w.body, '!\[[^\]]*\]\(([^\s)]+)\)', 'g') as known (found)
          union all
          select w.lead_image_url
        ) then ''
      else part.piece
    end, '' order by part.place), '')
  into v_body
  from (
    -- Pieces that each begin with a picture, but for the first one.
    select place, piece, regexp_match(piece, '^!\[[^\]]*\]\(([^\s)]+)\)') as found
    from regexp_split_to_table(t.body, '(?=!\[)') with ordinality as split (piece, place)
  ) as part;

$w$, ''),
  ($w$  v_body text;
$w$, '')
) as changed (words, new_words);

-- A text also says where it is on the site, which day it is deleted, and whether it has been public (pictures BR4.3, BR4.4).
select pg_temp.change('editorial.contributor_text_json(editorial.contributor_texts)', words, words || $w$
    'article_address', case when p_text.state = 'accepted' and editorial.state_of(p) = 'published' then '/articles/' || p.slug end,
    'delete_on', case when p_text.state = 'declined' and not editorial.once_public(p_text.id) then
      ((r.at at time zone 'Europe/Stockholm') + interval '12 months')::date end,
    'once_public', editorial.once_public(p_text.id),$w$)
from (values ($w$'publish_at', case when p_text.state = 'accepted' then p.published_at end,$w$)) as changed (words);

-- A contributor gets their own public name, for the preview (pictures NFR4.17).
select pg_temp.change('public.tool_me()', $w$'language', c.message_language,$w$, $w$'language', c.message_language,
    'byline', editorial.byline_json(c),$w$);

-- A picture is shown with its own text only (pictures BR2.6). Same names, reasons and order as in publishCheck.ts.
select pg_temp.change('editorial.publish_problems(editorial.articles)', words, new_words || words)
from (values
  ($w$    select 3, 0, 'language', 'missing', null where p_working.language is null$w$,
   $w$    select 2, 1000000 + found.nth, 'body', 'image_belongs_elsewhere', left(found.address, 100)
    from editorial.foreign_pictures(p_working.id, p_working.body, null) with ordinality as found (address, nth)
    where p_working.analysis_id is null
    union all
$w$),
  ($w$    select 8, 0, 'lead_image_alt', 'missing', null$w$,
   $w$    select 7, found.nth, 'lead_image_url', 'image_belongs_elsewhere', left(found.address, 100)
    from editorial.foreign_pictures(p_working.id, null, p_working.lead_image_url) with ordinality as found (address, nth)
    union all
$w$)
) as changed (words, new_words);

-- And never as a portrait.
select pg_temp.change('public.editorial_save_contributor(uuid, timestamptz, jsonb)',
  $w$(not editorial.is_image_address(n.portrait_url)$w$,
  $w$(not editorial.is_image_address(n.portrait_url) or n.portrait_url like '/bilder/%'$w$);

-- The one deletion of a contributor's article that is allowed (pictures NFR1.46).
select pg_temp.change('editorial.refuse_contributor_change()', words, new_words)
from (values
  ($w$      v_refused := v_from is not null;$w$, $w$      v_refused := v_from is not null and not editorial.may_be_deleted(v_id);$w$),
  ($w$    elsif tg_op = 'DELETE' then
      v_refused := true;$w$, $w$    elsif tg_op = 'DELETE' then
      v_refused := not editorial.may_be_deleted(v_id);$w$)
) as changed (words, new_words);

-- Nothing that a contributor has written is sent to the AI service, whatever its state (pictures BR7.1).
select pg_temp.change('public.commons_caller(uuid, uuid)', 'editorial.is_open(', 'editorial.is_own(');

-- Whether another profile can be chosen for a person (pictures BR7.2). Choosing one is refused after that anyway.
select pg_temp.change('public.editorial_access()', $w$'profile_id', c.profile_id$w$, $w$'profile_id', c.profile_id,
          'may_change_profile', not editorial.has_accepted_texts(c.id)$w$);

drop function pg_temp.change(regprocedure, text, text);

-- Who may call what ------------------------------------------------------------------------------------------

-- Functions that are replaced keep their rights. Those that are new get none by themselves. The two that the storage's
-- rules call run as the signed-in person.
revoke execute on all functions in schema editorial from public;

grant execute on function editorial.may_open_picture(text), editorial.may_add_picture(text) to authenticated;

revoke execute on function
  public.public_picture(uuid, text),
  public.pictures_to_delete(),
  public.pictures_deleted(bigint, integer),
  public.pictures_late()
from public, anon, authenticated;

grant execute on function
  public.public_picture(uuid, text),
  public.pictures_to_delete(),
  public.pictures_deleted(bigint, integer),
  public.pictures_late()
to service_role;

revoke execute on function
  public.contributor_picture_room(uuid, uuid),
  public.contributor_delete(uuid, uuid, integer)
from public, anon;

grant execute on function
  public.contributor_picture_room(uuid, uuid),
  public.contributor_delete(uuid, uuid, integer)
to authenticated;
