-- Archive, restore and permanent delete of articles (US-0612). Ids such as "archive FR4.6" are those of
-- this work's requirements.
--
-- How it fits together:
--   * Archived is a mark, not a new state: editorial.articles.archived_at. The state that editors see is
--     still what editorial.state_of computes, and it is always "draft" for an archived article, because
--     archiving takes the public row down the same way editorial_unpublish does (archive FR1.2, FR1.3).
--     The answers of the tool get a new field "archived". A tool that is already open ignores it, so it
--     keeps working during the deploy (archive NFR4).
--   * An archived article cannot be changed. That is refused once, by triggers on the tables that every
--     writing function goes through, instead of in each of those functions (archive FR2.2).
--   * Permanent delete is for an administrator: a right on top of being an editor, given with
--     editorial.allow_admin, exactly like the right to change the attitudes (archive FR3).
--   * Image files are removed in two steps. editorial_delete works out which files nothing else uses and
--     lists them in editorial.image_deletions. The tool then removes them through Supabase Storage, which
--     lets only an administrator remove a file, and only one on that list (archive FR4.6, NFR1). If that
--     fails, the article stays deleted and the files can only be reached by their exact address (NFR2).
--   * Every archive, restore and delete is recorded in editorial.article_removals, which has no key to
--     the article and no text of it, so it outlives a delete (archive FR5).
--
-- How it is kept safe (archive NFR1): as before. The new tables are in the closed schema `editorial`
-- with row security and no policies, and the new public.editorial_* first check that the caller is an
-- editor. Delete also checks the administrator right in the database: hiding the button is not the guard.
--
-- How to give an editor the right to delete permanently, or take it away (archive FR3.1). Run in
-- Supabase's SQL editor:
--   select editorial.allow_admin('namn@example.org', true);
--   select editorial.allow_admin('namn@example.org', false);
-- What was archived, restored or deleted, by whom and why (archive FR5.3):
--   select * from editorial.article_removals order by id desc;

-- Tables -------------------------------------------------------------------------------

alter table editorial.articles
  add column archived_at timestamptz;

comment on column editorial.articles.archived_at is 'When the article was archived, or empty when it is not (archive FR1.1, FR2.1). An archived article is never public and cannot be changed until it is restored.';

alter table editorial.editors
  add column is_admin boolean not null default false;

comment on column editorial.editors.is_admin is 'Whether the editor is an administrator, who may delete archived articles permanently (archive FR3.1). Managed with editorial.allow_admin.';

create table editorial.article_removals (
  id bigint generated always as identity primary key,
  -- No foreign key: the row must outlive the article (archive FR5.2).
  article_id uuid not null,
  action text not null
    constraint article_removals_action_check check (action in ('archived', 'restored', 'deleted')),
  -- The address and headline at that moment. No other text of the article is kept here.
  slug text not null,
  headline text not null,
  actor uuid not null references editorial.editors (user_id),
  at timestamptz not null default now(),
  reason text
);

comment on table editorial.article_removals is 'Who archived, restored or permanently deleted an article, when, and why (archive FR5.1, FR5.2). Rows are only ever added. Read by an administrator in Supabase.';

create index article_removals_article_idx on editorial.article_removals (article_id, id desc);

create table editorial.deleted_slugs (
  slug text primary key,
  deleted_at timestamptz not null default now()
);

comment on table editorial.deleted_slugs is 'Addresses of deleted articles, which are never given to another article (archive FR4.7).';

create table editorial.image_deletions (
  -- The object name in the bucket "images".
  name text primary key,
  -- No foreign key: the article is gone.
  article_id uuid not null,
  requested_by uuid not null references editorial.editors (user_id),
  requested_at timestamptz not null default now()
);

comment on table editorial.image_deletions is 'Image files that a permanent delete left without use, and that an administrator may therefore remove through Supabase Storage (archive FR4.6, NFR1).';

alter table editorial.article_removals enable row level security;
alter table editorial.deleted_slugs enable row level security;
alter table editorial.image_deletions enable row level security;

-- A finished draft run keeps its cost and stays a finished run when its article is deleted, but loses
-- the article's text, which is in its claims (archive FR4.5).
alter table editorial.draft_runs
  add column deleted_article_id uuid;

comment on column editorial.draft_runs.deleted_article_id is 'The id of the article that this run wrote, once that article has been deleted permanently (archive FR4.5). Its claims are then removed.';

alter table editorial.draft_runs
  drop constraint draft_runs_finished_check,
  add constraint draft_runs_finished_check
    check (
      (status = 'finished') = (article_id is not null or deleted_article_id is not null)
      and (article_id is null or claims is not null)
    );

-- An archived article cannot be changed (archive FR2.2) ---------------------------------------------

-- Every function that writes an article goes through these tables: save, publish, schedule, unpublish,
-- discard, prepare-analysis and link-analysis. Archive and restore change archived_at, which is allowed.
-- A pair that is cut because the other article was deleted is also allowed (archive FR4.4).
create function editorial.refuse_archived_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_schema = 'editorial' and tg_table_name = 'articles' then
    if old.archived_at is not null and new.archived_at is not null
      and to_jsonb(new) - 'paired_article_id' is distinct from to_jsonb(old) - 'paired_article_id' then
      raise exception 'This article is archived. Restore it first.' using errcode = '22023';
    end if;
  elsif tg_table_schema = 'public' and tg_table_name = 'articles' then
    if new.status = 'published'
      and exists (select 1 from editorial.articles where id = new.id and archived_at is not null) then
      raise exception 'This article is archived. Restore it first.' using errcode = '22023';
    end if;
  elsif exists (select 1 from editorial.articles where id = new.article_id and archived_at is not null) then
    raise exception 'This article is archived. Restore it first.' using errcode = '22023';
  end if;
  return new;
end;
$$;

comment on function editorial.refuse_archived_change() is 'Refuses changing, publishing or linking an archived article (archive FR2.2).';

create trigger articles_archived_guard
  before update on editorial.articles
  for each row execute function editorial.refuse_archived_change();

create trigger public_articles_archived_guard
  before insert or update on public.articles
  for each row execute function editorial.refuse_archived_change();

-- Removing a link (an update) is still allowed; adding one is not.
create trigger article_analyses_archived_guard
  before insert on editorial.article_analyses
  for each row execute function editorial.refuse_archived_change();

-- Helpers -----------------------------------------------------------------------------------

-- As before, and an address of a deleted article is taken for ever (archive FR4.7). The numbering "-2"
-- in editorial_save, draft_finish and editorial_prepare_analysis goes through here.
create or replace function editorial.slug_taken(p_slug text, p_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from editorial.articles where slug = p_slug and id <> p_id)
    or exists (select 1 from public.articles where slug = p_slug and id <> p_id)
    or exists (select 1 from editorial.deleted_slugs where slug = p_slug);
$$;

-- Run by an administrator in Supabase's SQL editor (archive FR3.1). Only somebody who is an editor can
-- get the right, and it can always be taken away.
create function editorial.allow_admin(p_email text, p_allowed boolean)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_name text;
begin
  if p_allowed is null then
    raise exception 'Say true to give the right, or false to take it away.';
  end if;
  update editorial.editors e set is_admin = p_allowed
  from auth.users u
  where u.id = e.user_id and lower(u.email) = lower(btrim(p_email))
    and (not p_allowed or (e.removed_at is null and u.deleted_at is null))
  returning e.name into v_name;
  if v_name is null then
    raise exception 'There is no editor with that e-mail address.';
  end if;
  return v_name || case when p_allowed then ' is' else ' is not' end || ' an administrator.';
end;
$$;

-- As in 20261222090000_party_attitudes.sql, and the administrator right goes with the access too, so
-- that it does not come back by itself if the person is added again (archive FR3.2).
create or replace function editorial.remove_editor(p_email text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_name text;
begin
  update editorial.editors e
  set removed_at = coalesce(e.removed_at, now()), may_change_attitudes = false, is_admin = false
  from auth.users u
  where u.id = e.user_id and lower(u.email) = lower(btrim(p_email))
  returning e.name into v_name;
  if v_name is null then
    raise exception 'There is no editor with that e-mail address.';
  end if;
  return v_name || ' is no longer an editor.';
end;
$$;

-- Whether the signed-in user is an editor and an administrator right now (archive NFR1).
create function editorial.is_admin_now()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select editorial.is_editor()
    and exists (select 1 from editorial.editors where user_id = (select auth.uid()) and is_admin);
$$;

-- What the tool shows about the archive mark of one article, or null when there is no such article.
create function editorial.archive_info(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object('archived', archived_at is not null, 'archived_at', archived_at)
  from editorial.articles
  where id = p_id;
$$;

-- An optional reason as one trimmed line, or null (archive FR1.5, FR2.4, FR4.8).
create function editorial.removal_reason(p_reason text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_reason text := editorial.line(jsonb_build_object('reason', p_reason), 'reason');
begin
  if char_length(v_reason) > 1000 then
    raise exception 'The reason is too long.' using errcode = '22023';
  end if;
  return v_reason;
end;
$$;

-- Whether an administrator may remove an image file: only one that a permanent delete has left
-- without use (archive FR4.6, NFR1). Used by the storage policies below.
create function editorial.may_remove_image(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select editorial.is_admin_now() and exists (select 1 from editorial.image_deletions where name = p_name);
$$;

-- Existing functions: what the tool shows ------------------------------------------------------------

-- As before, and whether the article is archived, and whether the editor may delete it permanently
-- (archive FR2.1, FR3.3).
create or replace function public.editorial_get(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return editorial.article_json(p_id)
    || editorial.archive_info(p_id)
    || jsonb_build_object('may_delete', editorial.is_admin_now());
end;
$$;

-- As in 20261219090000_perspective_drafts.sql, and whether the article is archived (archive FR2.1).
create or replace function public.editorial_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', w.id,
          'slug', case when state.name = 'published' then p.slug else w.slug end,
          'headline', w.headline,
          'language', w.language,
          'format', w.format,
          'contributor_name', coalesce(c.name, source.name),
          'state', state.name,
          'has_changes', editorial.has_changes(w, p) or editorial.sources_changed(w, p),
          'published_at', case when state.name <> 'draft' then p.published_at end,
          'changed_at', change.changed_at,
          'flagged', exists (
            select 1
            from editorial.article_analyses l
            join editorial.analyses a on a.id = l.analysis_id
            where l.article_id = w.id and editorial.needs_review(l, a)
          ),
          'written_with_ai', exists (select 1 from editorial.draft_runs r where r.article_id = w.id),
          'archived', w.archived_at is not null
        )
        order by change.changed_at desc, w.id
      ),
      '[]')
    from editorial.articles w
    left join public.articles p on p.id = w.id
    left join public.contributors c on c.id = w.contributor_id
    left join editorial.analyses published_analysis on published_analysis.id = w.analysis_id
    left join editorial.sources source on source.id = published_analysis.source_id
    cross join lateral (select editorial.state_of(p) as name) as state
    cross join lateral editorial.last_change(w) as change
  );
end;
$$;

-- What the tool calls -----------------------------------------------------------------------------

-- Archives an article in any state (archive FR1). A published or scheduled one is taken off the site in
-- the same step, as editorial_unpublish does, and its address then answers 404 (archive FR1.2, FR1.3).
-- Its text, copies, links and images stay (archive FR1.4). Outcomes:
--   done              with the article as editorial_get gives it
--   not_found, conflict as for saving (archive NFR3)
--   already_archived  nothing is changed
create function public.editorial_archive(p_id uuid, p_revision integer, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_reason text := editorial.removal_reason(p_reason);
  w editorial.articles;
  p public.articles;
  v_state text;
begin
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  if w.archived_at is not null then
    return jsonb_build_object('outcome', 'already_archived');
  end if;

  select * into p from public.articles where id = p_id;
  v_state := editorial.state_of(p);
  if v_state <> 'draft' then
    update public.articles set status = 'draft', published_at = null where id = p_id;
    insert into editorial.article_events (article_id, action, actor, publish_at)
    values (p_id, case v_state when 'scheduled' then 'unscheduled' else 'unpublished' end, v_editor, p.published_at);
  end if;
  update editorial.articles set archived_at = now(), revision = revision + 1 where id = p_id;
  insert into editorial.article_removals (article_id, action, slug, headline, actor, reason)
  values (p_id, 'archived', w.slug, w.headline, v_editor, v_reason);
  return jsonb_build_object('outcome', 'done', 'article', public.editorial_get(p_id));
end;
$$;

-- Restores an archived article (archive FR2.3). Its public row is already a draft, so it comes back as an
-- unpublished draft at the same address and is public again only when an editor publishes it. Outcomes:
--   done, not_found, conflict as for archive
--   not_archived  nothing is changed
create function public.editorial_restore(p_id uuid, p_revision integer, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_reason text := editorial.removal_reason(p_reason);
  w editorial.articles;
begin
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  if w.archived_at is null then
    return jsonb_build_object('outcome', 'not_archived');
  end if;

  update editorial.articles set archived_at = null, revision = revision + 1 where id = p_id;
  insert into editorial.article_removals (article_id, action, slug, headline, actor, reason)
  values (p_id, 'restored', w.slug, w.headline, v_editor, v_reason);
  return jsonb_build_object('outcome', 'done', 'article', public.editorial_get(p_id));
end;
$$;

-- Deletes an archived article for good, for an administrator (archive FR4). Everything happens in this
-- one transaction, or nothing (archive NFR2). Outcomes:
--   done          with "images": the files that nothing else uses, which the tool then removes
--   not_allowed   an editor who is not an administrator. Not the refusal of require_editor, which would
--                 make the tool say that the person has no access at all (archive FR4.1)
--   not_found, conflict as for saving (archive NFR3)
--   not_archived  the article must be archived first (archive FR4.1)
create function public.editorial_delete(p_id uuid, p_revision integer, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  v_reason text := editorial.removal_reason(p_reason);
  w editorial.articles;
  p public.articles;
  v_images text[];
begin
  if not editorial.is_admin_now() then
    return jsonb_build_object('outcome', 'not_allowed');
  end if;
  -- The address is given up under the same lock as it is given out.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  if w.archived_at is null then
    return jsonb_build_object('outcome', 'not_archived');
  end if;
  select * into p from public.articles where id = p_id;

  -- 1. The image files in the working version, the public row and every kept copy, that no other
  --    article, kept copy, contributor or ad uses (archive FR4.6). A rare action: searching every
  --    address is acceptable (archive A3).
  select coalesce(array_agg(distinct found.name order by found.name), '{}')
  into v_images
  from (
    select m[1] as name
    from (
      select to_jsonb(w)::text as t
      union all
      select to_jsonb(p)::text where p.id is not null
      union all
      select ev.content::text from editorial.article_events ev where ev.article_id = p_id and ev.content is not null
    ) as source
    cross join lateral regexp_matches(
      source.t,
      '/storage/v1/object/public/images/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|webp))',
      'g') as m
  ) as found
  where not exists (select 1 from editorial.articles o where o.id <> p_id and strpos(to_jsonb(o)::text, found.name) > 0)
    and not exists (select 1 from public.articles o where o.id <> p_id and strpos(to_jsonb(o)::text, found.name) > 0)
    and not exists (
      select 1 from editorial.article_events ev
      where ev.article_id <> p_id and strpos(coalesce(ev.content::text, ''), found.name) > 0
    )
    and not exists (select 1 from public.contributors c where strpos(coalesce(c.portrait_url, ''), found.name) > 0)
    and not exists (select 1 from public.ads ad where strpos(coalesce(ad.image_url, ''), found.name) > 0);

  -- 2. The record, which outlives the article (archive FR5.2), and the address, which is never given out
  --    again (archive FR4.7).
  insert into editorial.article_removals (article_id, action, slug, headline, actor, reason)
  values (p_id, 'deleted', w.slug, w.headline, v_editor, v_reason);
  insert into editorial.deleted_slugs (slug)
  select distinct s from unnest(array[w.slug, p.slug]) as s where s is not null
  on conflict (slug) do nothing;

  -- 3. A draft run stays, with its cost, but without the article's text (archive FR4.5).
  update editorial.draft_runs set deleted_article_id = article_id, article_id = null, claims = null
  where article_id = p_id;

  -- 4. The links, the record of publications with its copies, the public row and the working version
  --    (archive FR4.3). The other side of a pair is unpaired by "on delete set null" (archive FR4.4).
  delete from editorial.article_analyses where article_id = p_id;
  delete from editorial.article_events where article_id = p_id;
  delete from public.articles where id = p_id;
  delete from editorial.articles where id = p_id;

  -- 5. The files that the tool may now remove.
  insert into editorial.image_deletions (name, article_id, requested_by)
  select name, p_id, v_editor from unnest(v_images) as name
  on conflict (name) do nothing;
  return jsonb_build_object('outcome', 'done', 'images', to_jsonb(v_images));
end;
$$;

comment on function editorial.allow_admin(text, boolean) is 'Run in Supabase''s SQL editor: gives an editor the administrator right, or takes it away (archive FR3.1).';
comment on function editorial.is_admin_now() is 'Whether the signed-in user is an editor and an administrator right now (archive NFR1).';
comment on function editorial.archive_info(uuid) is 'Whether an article is archived, and since when (archive FR2.1).';
comment on function editorial.removal_reason(text) is 'An optional reason for archive, restore or delete, as one trimmed line (archive FR1.5).';
comment on function editorial.may_remove_image(text) is 'Whether the signed-in administrator may remove an image file that a permanent delete left without use (archive FR4.6).';
comment on function public.editorial_archive(uuid, integer, text) is 'Editor tool: archives an article and takes it off the site (archive FR1).';
comment on function public.editorial_restore(uuid, integer, text) is 'Editor tool: restores an archived article as an unpublished draft (archive FR2.3).';
comment on function public.editorial_delete(uuid, integer, text) is 'Editor tool: deletes an archived article permanently, for an administrator (archive FR4).';

-- Images (archive FR4.6, NFR1) ----------------------------------------------------------------------------

-- An administrator can remove a file that a permanent delete has listed, and nothing else. Storage reads
-- the row before it deletes it, so removing needs a select rule too.
create policy editorial_images_delete
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'images' and editorial.may_remove_image(name));

create policy editorial_images_select_for_delete
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'images' and editorial.may_remove_image(name));

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. is_editor keeps its own grant to signed-in users, and may_remove_image gets one,
-- because the storage rules run as the signed-in user.
revoke execute on all functions in schema editorial from public;

grant execute on function editorial.may_remove_image(text) to authenticated;

revoke execute on function
  public.editorial_archive(uuid, integer, text),
  public.editorial_restore(uuid, integer, text),
  public.editorial_delete(uuid, integer, text)
from public, anon;

grant execute on function
  public.editorial_archive(uuid, integer, text),
  public.editorial_restore(uuid, integer, text),
  public.editorial_delete(uuid, integer, text)
to authenticated;
