-- Claps: readers show with a press that they liked an article (US-0311). Ids such as FR3.2 are those of this
-- work's requirements.
--
-- How it fits together:
--   * A reader's browser makes a random code for each article at the first clap. A row holds that code's claps for
--     the article, and nothing else about the reader (FR5.1, FR5.2). The total is counted when it is read, so
--     readers who clap at once never wait for each other (NFR6).
--   * The function `claps` sends how many claps the reader has given in all, not how many were added. A call that
--     is repeated therefore changes nothing (FR3.2).
--   * To stop mass clapping, the claps from each address are counted for each hour, apart from the claps
--     themselves and only under a hash that the function makes with a secret key (FR5.3, FR5.4). The job
--     "clap-addresses-delete" removes the counts before they are 24 hours old.
--   * An editor can turn claps off for an article. That covers its other language version too (FR4.2).
--
-- How it is kept safe (NFR1): as before. The tables are in the closed schema `editorial` with row security and no
-- policies. The functions for readers can be run by the service role alone, and the new public.editorial_* first
-- check that the caller is an editor.
--
-- Everything is added, so the site, the tool and the functions that are live before this release keep working (C1).

-- Tables -------------------------------------------------------------------------------------------------

create table editorial.article_claps (
  -- The public row, which every article that readers have seen has, also one that was entered directly in the
  -- database. It stays when the article is taken down or archived, and goes when it is deleted for good (FR4.4).
  article_id uuid not null references public.articles (id) on delete cascade,
  reader_code uuid not null,
  claps smallint not null
    constraint article_claps_claps_check check (claps between 1 and 50),
  updated_at timestamptz not null default now(),
  primary key (article_id, reader_code)
);

comment on table editorial.article_claps is 'Readers'' claps (US-0311 FR1, FR5.2). The code is random, made in the reader''s browser and new for each article, so two rows cannot be linked to each other.';

create table editorial.clap_addresses (
  address_hash text not null
    constraint clap_addresses_address_hash_check check (address_hash ~ '^[0-9a-f]{64}$'),
  hour timestamptz not null,
  claps integer not null,
  primary key (address_hash, hour)
);

comment on table editorial.clap_addresses is 'How many claps have come from an address in an hour, only to stop mass clapping (US-0311 FR5.3 to FR5.5). Has no article and no reader''s code. Deleted within 24 hours: the privacy policy says so.';

create table editorial.claps_off (
  -- The working version: claps can be turned off before the article is published.
  article_id uuid primary key references editorial.articles (id) on delete cascade,
  turned_off_by uuid not null references editorial.editors (user_id),
  turned_off_at timestamptz not null default now()
);

comment on table editorial.claps_off is 'The articles whose claps an editor has turned off, by whom and when (US-0311 FR4.2). It covers the other language version too.';

alter table editorial.article_claps enable row level security;
alter table editorial.clap_addresses enable row level security;
alter table editorial.claps_off enable row level security;

-- Helpers ------------------------------------------------------------------------------------------------

-- An article and its other language versions, whether they are public or not: a translation and its original, and
-- the same external analysis in two languages. public.language_versions only knows those that are public.
create function editorial.linked_versions(p_article uuid)
returns setof uuid
language sql
stable
set search_path = ''
as $$
  select p_article
  union
  select case when t.translation_id = p_article then t.original_id else t.translation_id end
  from editorial.article_translations t
  where p_article in (t.translation_id, t.original_id)
  union
  select other.id
  from editorial.articles this
  join editorial.articles other on other.analysis_id = this.analysis_id
  where this.id = p_article;
$$;

-- Whether readers can clap: the article is public right now, and claps are on for every version (FR4.1, FR4.2).
create function editorial.claps_are_open(p_article uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
      select 1 from public.articles a
      where a.id = p_article and a.status = 'published' and a.published_at <= now()
    )
    and not exists (
      select 1 from editorial.claps_off o
      where o.article_id in (select editorial.linked_versions(p_article))
    );
$$;

-- All claps for an article and its other language version, those that are public right now (FR2.3). The time is
-- asked for here: language_versions leaves it to row security, which does not apply to the owner.
create function editorial.claps_total(p_article uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(c.claps), 0)::bigint
  from editorial.article_claps c
  join public.articles a on a.id = c.article_id
  where a.status = 'published'
    and a.published_at <= now()
    and (
      a.id = p_article
      or a.id in (select version.other_id from public.language_versions(array[p_article]) as version)
    );
$$;

-- What the tool shows about an article's claps (FR4.2).
create function editorial.claps_json(p_article uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'outcome', 'done',
    'on', latest.article_id is null,
    'turned_off_by', e.name,
    'turned_off_at', latest.turned_off_at,
    'other_version', (select count(*) > 1 from editorial.linked_versions(p_article))
  )
  from (select 1) as always
  left join lateral (
    select o.*
    from editorial.claps_off o
    where o.article_id in (select editorial.linked_versions(p_article))
    order by o.turned_off_at desc
    limit 1
  ) as latest on true
  left join editorial.editors e on e.user_id = latest.turned_off_by;
$$;

-- Function "claps" only ------------------------------------------------------------------------------------

-- The total for an article that readers can clap for. Outcomes: open, with "total", or closed (FR4.1, FR4.3).
create function public.claps_get(p_article uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when editorial.claps_are_open(p_article)
      then jsonb_build_object('outcome', 'open', 'total', editorial.claps_total(p_article))
    else jsonb_build_object('outcome', 'closed')
  end;
$$;

-- Saves how many claps a reader has given an article in all. It never lowers the number, so calls that come twice
-- or in the wrong order do no harm (FR3.2). Outcomes:
--   saved   with the reader's own number and the total
--   closed  the article is not public, or an editor has turned claps off (FR4.1, FR4.3)
--   limit   1,000 claps have already come from the address, or would with these. Nothing is saved (FR5.5)
create function public.claps_save(p_article uuid, p_code uuid, p_claps integer, p_address_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claps integer;
  v_added integer;
begin
  -- Before the tables see it: their own message holds the whole row, and would end up in the database's log.
  if p_code is null or (p_claps between 1 and 50) is not true
    or (p_address_hash ~ '^[0-9a-f]{64}$') is not true then
    raise exception 'A field has a value that is not allowed.' using errcode = '22023';
  end if;
  if not editorial.claps_are_open(p_article) then
    return jsonb_build_object('outcome', 'closed');
  end if;

  -- One at a time for each address, so that calls that arrive together are counted together.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('editorial.claps'), pg_catalog.hashtext(p_address_hash));
  select claps into v_claps from editorial.article_claps where article_id = p_article and reader_code = p_code;
  v_added := p_claps - coalesce(v_claps, 0);

  if v_added > 0 then
    -- What the hourly job has left is less than 24 hours old.
    if v_added + (
      select coalesce(sum(claps), 0) from editorial.clap_addresses where address_hash = p_address_hash
    ) > 1000 then
      return jsonb_build_object('outcome', 'limit');
    end if;
    insert into editorial.clap_addresses as counted (address_hash, hour, claps)
    values (p_address_hash, date_trunc('hour', now()), v_added)
    on conflict (address_hash, hour) do update set claps = counted.claps + excluded.claps;
    insert into editorial.article_claps as given (article_id, reader_code, claps)
    values (p_article, p_code, p_claps)
    on conflict (article_id, reader_code) do update
      set claps = greatest(given.claps, excluded.claps), updated_at = now()
    returning claps into v_claps;
  end if;
  return jsonb_build_object('outcome', 'saved', 'claps', v_claps, 'total', editorial.claps_total(p_article));
end;
$$;

-- Takes back all claps that a reader has given an article (FR1.4, FR5.6). It works whatever has happened to the
-- article, and the address's count stays. "total" is null when readers cannot clap for it.
create function public.claps_take_back(p_article uuid, p_code uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from editorial.article_claps where article_id = p_article and reader_code = p_code;
  return jsonb_build_object('outcome', 'taken_back', 'total', public.claps_get(p_article) -> 'total');
end;
$$;

comment on function public.claps_get(uuid) is 'Function "claps" only: the total for an article that readers can clap for (US-0311 FR2.3, FR4.1).';
comment on function public.claps_save(uuid, uuid, integer, text) is 'Function "claps" only: saves how many claps a reader has given an article in all, within the limits (US-0311 FR1.2, FR3.2, FR5.5).';
comment on function public.claps_take_back(uuid, uuid) is 'Function "claps" only: removes a reader''s claps for an article (US-0311 FR1.4, FR5.6).';

-- What the tool calls ----------------------------------------------------------------------------------------

-- Whether readers can clap for an article. Outcomes: done, with what editorial.claps_json gives, or what
-- editorial.not_there gives, also for a text that its contributor has.
create function public.editorial_claps(p_article uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  w editorial.articles;
begin
  perform editorial.require_editor();
  select * into w from editorial.articles where id = p_article;
  if not editorial.is_open(w) then
    return editorial.not_there(p_article);
  end if;
  return editorial.claps_json(p_article);
end;
$$;

-- Turns claps off or on for an article and its other language version (FR4.2). Claps that exist are kept (FR4.3).
-- Turning them off again keeps who did it first. Outcomes as for editorial_claps, and archived.
create function public.editorial_set_claps(p_article uuid, p_on boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
begin
  select * into w from editorial.articles where id = p_article;
  if not editorial.is_open(w) then
    return editorial.not_there(p_article);
  end if;
  if p_on is null then
    raise exception 'Say whether claps are to be on.' using errcode = '22023';
  end if;
  if w.archived_at is not null then
    return jsonb_build_object('outcome', 'archived');
  end if;
  if p_on then
    delete from editorial.claps_off where article_id in (select editorial.linked_versions(p_article));
  else
    insert into editorial.claps_off (article_id, turned_off_by) values (p_article, v_editor)
    on conflict (article_id) do nothing;
  end if;
  return editorial.claps_json(p_article);
end;
$$;

comment on function public.editorial_claps(uuid) is 'Editor tool: whether readers can clap for an article, and who turned it off (US-0311 FR4.2).';
comment on function public.editorial_set_claps(uuid, boolean) is 'Editor tool: turns claps off or on for an article and its other language version (US-0311 FR4.2).';

-- The job ----------------------------------------------------------------------------------------------------

-- An hour's counts go in the run after it is 23 hours old, since the next one would be too late: no count is ever
-- 24 hours old, counted from the start of its hour (FR5.4).
select cron.schedule(
  'clap-addresses-delete',
  '7 * * * *',
  $$ delete from editorial.clap_addresses where hour <= now() - interval '23 hours' $$
);

-- Who may call what --------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to its roles by
-- name. Both are taken away here.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.claps_get(uuid),
  public.claps_save(uuid, uuid, integer, text),
  public.claps_take_back(uuid, uuid)
from public, anon, authenticated;

grant execute on function
  public.claps_get(uuid),
  public.claps_save(uuid, uuid, integer, text),
  public.claps_take_back(uuid, uuid)
to service_role;

revoke execute on function
  public.editorial_claps(uuid),
  public.editorial_set_claps(uuid, boolean)
from public, anon;

grant execute on function
  public.editorial_claps(uuid),
  public.editorial_set_claps(uuid, boolean)
to authenticated;
