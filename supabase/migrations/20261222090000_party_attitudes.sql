-- Torgny's attitude to each party, which the product owner changes in the editor tool (US-0713). Ids
-- such as "attitudes FR2.6" are those of this work's requirements.
--
-- This file is public. It must never say what the attitude to a party is, and neither may a later
-- migration. They are chosen in the tool after the release.
--
-- How it fits together:
--   * Every save is a new row in editorial.party_attitudes with all eight attitudes. The row with the
--     highest version applies, and no row is changed or removed (attitudes FR2.6).
--   * The writer of drafts gets the newest version together with the analysis, and the version is
--     recorded with the draft. A draft that has begun is not touched by a change (attitudes FR3.1, FR3.2).
--
-- How it is kept safe (attitudes NFR1, NFR2): as before. The table is in the closed schema `editorial`
-- with row security and no policies, and the new public.editorial_* first check that the caller is an
-- editor. Changing also takes a right of its own. What readers get says nothing about this. A save is
-- checked completely before it is stored: a refused constraint would make Postgres write the row to its log.
--
-- The site, the tool and the functions that are live before this release keep working: every answer
-- keeps its fields, and draft_start can still be called without the new parameter (attitudes NFR5).
--
-- How to give an editor the right to change the attitudes, or take it away (attitudes FR2.2). Run in
-- Supabase's SQL editor:
--   select editorial.allow_attitudes('namn@example.org', true);
--   select editorial.allow_attitudes('namn@example.org', false);

-- What can be chosen ----------------------------------------------------------------------

-- The parties in the Riksdag, in the order of the page (attitudes FR2.5), and the scale (attitudes
-- FR2.3). Keep both in step with supabase/functions/_shared/partyAttitudes.ts.
create function editorial.parties()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['S', 'SD', 'M', 'C', 'V', 'KD', 'MP', 'L'];
$$;

create function editorial.attitude_steps()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    'very_negative', 'negative', 'leaning_negative', 'neutral', 'leaning_positive', 'positive', 'very_positive'
  ];
$$;

-- Whether a value has a step for each of the parties and nothing else.
create function editorial.are_attitudes(p_attitudes jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(p_attitudes) = 'object' then
    p_attitudes ?& editorial.parties()
    and p_attitudes - editorial.parties() = '{}'::jsonb
    and not exists (
      select 1 from jsonb_each(p_attitudes) as item (party, step)
      where jsonb_typeof(item.step) <> 'string' or item.step #>> '{}' <> all (editorial.attitude_steps())
    )
  else false end;
$$;

-- Tables -------------------------------------------------------------------------------

create table editorial.party_attitudes (
  -- Goes up by one with every save. It is recorded with every draft (attitudes FR4.2).
  version integer primary key
    constraint party_attitudes_version_check check (version > 0),
  -- The code of each party with its step on the scale.
  attitudes jsonb not null
    constraint party_attitudes_attitudes_check check (editorial.are_attitudes(attitudes)),
  saved_by uuid not null references editorial.editors (user_id),
  saved_at timestamptz not null default now()
);

comment on table editorial.party_attitudes is 'Every version of Torgny''s attitude to the parties (attitudes FR1.4, FR2.6). The newest applies. Rows are only ever added. Internal: only editors and the writer of drafts get them.';

alter table editorial.party_attitudes enable row level security;

alter table editorial.editors
  add column may_change_attitudes boolean not null default false;

comment on column editorial.editors.may_change_attitudes is 'Whether the editor may change the attitudes to the parties (attitudes FR2.1). Managed with editorial.allow_attitudes.';

alter table editorial.draft_runs
  add column attitudes_version integer references editorial.party_attitudes (version);

comment on column editorial.draft_runs.attitudes_version is 'The version of the attitudes to the parties that the writer got (attitudes FR4.2). Empty for drafts from before the attitudes had versions (attitudes FR4.3).';

-- The right to change ---------------------------------------------------------------------

-- Run by an administrator in Supabase's SQL editor (attitudes FR2.2). Only somebody who is an editor can
-- get the right, and it can always be taken away.
create function editorial.allow_attitudes(p_email text, p_allowed boolean)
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
  update editorial.editors e set may_change_attitudes = p_allowed
  from auth.users u
  where u.id = e.user_id and lower(u.email) = lower(btrim(p_email))
    and (not p_allowed or (e.removed_at is null and u.deleted_at is null))
  returning e.name into v_name;
  if v_name is null then
    raise exception 'There is no editor with that e-mail address.';
  end if;
  return v_name || case when p_allowed then ' may change' else ' may not change' end || ' the attitudes to the parties.';
end;
$$;

-- As before, and the right goes with the access, so that it does not come back by itself if the person
-- is added again (attitudes FR2.1).
create or replace function editorial.remove_editor(p_email text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_name text;
begin
  update editorial.editors e set removed_at = coalesce(e.removed_at, now()), may_change_attitudes = false
  from auth.users u
  where u.id = e.user_id and lower(u.email) = lower(btrim(p_email))
  returning e.name into v_name;
  if v_name is null then
    raise exception 'There is no editor with that e-mail address.';
  end if;
  return v_name || ' is no longer an editor.';
end;
$$;

-- What the tool calls -----------------------------------------------------------------------------

-- What the page shows to one editor: whether they may change the attitudes, who may, and every version
-- with the newest first (attitudes FR1).
create function editorial.attitudes_json(p_editor uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'may_change', coalesce((select e.may_change_attitudes from editorial.editors e where e.user_id = p_editor), false),
    'changers', (
      select coalesce(jsonb_agg(e.name order by e.name, e.user_id), '[]')
      from editorial.editors e
      where e.may_change_attitudes and editorial.is_editor_now(e.user_id)
    ),
    'versions', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'version', v.version, 'attitudes', v.attitudes, 'saved_at', v.saved_at, 'saved_by', e.name)
          order by v.version desc),
        '[]')
      from editorial.party_attitudes v
      join editorial.editors e on e.user_id = v.saved_by
    )
  );
$$;

create function public.editorial_attitudes()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  return editorial.attitudes_json(editorial.require_editor());
end;
$$;

-- Saves all eight attitudes as a new version. p_version is the one that the editor started from, or
-- null when there was none. Outcomes:
--   saved        with the same content as editorial_attitudes(). When nothing differs from the newest
--                version, no new one is made, so a save that is sent twice is one version (attitudes FR2.7)
--   not_allowed  an editor without the right. Not the refusal of require_editor, which would make the
--                tool say that the person has no access at all (attitudes FR2.1)
--   problems     a party has no attitude (attitudes FR2.4)
--   conflict     somebody has saved since: who and when (attitudes FR2.8)
-- No message repeats what was sent (attitudes NFR2).
create function public.editorial_save_attitudes(p_version integer, p_attitudes jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  newest editorial.party_attitudes;
  v_problems jsonb;
begin
  if not exists (select 1 from editorial.editors where user_id = v_editor and may_change_attitudes) then
    return jsonb_build_object('outcome', 'not_allowed');
  end if;

  if jsonb_typeof(p_attitudes) is distinct from 'object' then
    raise exception 'The attitudes must be an object.' using errcode = '22023';
  end if;
  if p_attitudes - editorial.parties() <> '{}'::jsonb then
    raise exception 'Unknown party.' using errcode = '22023';
  end if;
  select jsonb_agg(
    jsonb_build_object('field', 'attitude_' || party, 'reason', 'missing_attitude', 'detail', party) order by place)
  into v_problems
  from unnest(editorial.parties()) with ordinality as expected (party, place)
  where p_attitudes ->> party is null;
  if v_problems is not null then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;
  if not editorial.are_attitudes(p_attitudes) then
    raise exception 'Unknown step.' using errcode = '22023';
  end if;

  -- One at a time, also for the very first version, when there is no row to lock. Reading still works.
  lock table editorial.party_attitudes in share row exclusive mode;
  select * into newest from editorial.party_attitudes order by version desc limit 1;
  if newest.attitudes is distinct from p_attitudes then
    if newest.version is null and p_version is not null then
      raise exception 'There is no such version.' using errcode = '22023';
    end if;
    if newest.version is distinct from p_version then
      return jsonb_build_object(
        'outcome', 'conflict',
        'changed_at', newest.saved_at,
        'changed_by', (select e.name from editorial.editors e where e.user_id = newest.saved_by));
    end if;
    insert into editorial.party_attitudes (version, attitudes, saved_by)
    values (coalesce(newest.version, 0) + 1, p_attitudes, v_editor);
  end if;
  return jsonb_build_object('outcome', 'saved') || editorial.attitudes_json(v_editor);
end;
$$;

-- Existing functions: what the function `write-draft` calls --------------------------------------------

-- As before, and the newest attitudes with their version, or null when none are saved (attitudes FR3.1,
-- FR3.3). This function does not refuse without them: the `write-draft` that is live until the release
-- is finished has its own (attitudes NFR5). The new one starts nothing then.
create or replace function public.draft_material(p_editor uuid, p_analysis uuid, p_version text, p_language text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  a editorial.analyses;
  v_refusal text;
begin
  if p_language is null or p_language not in ('sv', 'en') then
    raise exception 'Unknown language.' using errcode = '22023';
  end if;
  select * into a from editorial.analyses where id = p_analysis;
  v_refusal := editorial.draft_refusal(p_editor, a, p_version);
  if v_refusal is not null then
    return jsonb_build_object('outcome', v_refusal);
  end if;
  return (
    select jsonb_build_object(
      'outcome', 'ready',
      'source_name', s.name,
      'content', v.content,
      'attitudes', (
        select jsonb_build_object('version', p.version, 'values', p.attitudes)
        from editorial.party_attitudes p
        order by p.version desc
        limit 1
      )
    )
    from editorial.analysis_versions v
    join editorial.sources s on s.id = a.source_id
    where v.analysis_id = a.id and v.version = p_version
  );
end;
$$;

-- As before, and records the version of the attitudes that came with draft_material (attitudes FR4.2).
-- The old one is dropped, since two with the same name would make a call with seven values fail. The new
-- parameter can be left out, as the `write-draft` that is live until the release is finished does.
drop function public.draft_start(uuid, uuid, text, text, integer, text, numeric);

create function public.draft_start(
  p_editor uuid, p_analysis uuid, p_version text, p_language text, p_line_version integer, p_model text,
  p_max_cost numeric, p_attitudes_version integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a editorial.analyses;
  v_refusal text;
  v_budget numeric;
  v_id uuid;
begin
  if p_language is null or p_language not in ('sv', 'en') then
    raise exception 'Unknown language.' using errcode = '22023';
  end if;
  select * into a from editorial.analyses where id = p_analysis for update;
  v_refusal := editorial.draft_refusal(p_editor, a, p_version);
  if v_refusal is not null then
    return jsonb_build_object('outcome', v_refusal);
  end if;

  select usd_per_month into v_budget from editorial.draft_budget for update;
  update editorial.draft_runs r set status = 'failed', failure = 'stopped', finished_at = now()
  where editorial.is_given_up(r);
  if exists (
    select 1 from editorial.draft_runs
    where analysis_id = a.id and language = p_language and status in ('waiting', 'writing')
  ) then
    return jsonb_build_object('outcome', 'running');
  end if;
  -- Without a budget there is no money to spend.
  if editorial.draft_cost() + p_max_cost > coalesce(v_budget, 0) then
    return jsonb_build_object('outcome', 'budget');
  end if;

  insert into editorial.draft_runs (
    analysis_id, version, language, line_version, attitudes_version, requested_by, model, max_cost_usd
  )
  values (a.id, p_version, p_language, p_line_version, p_attitudes_version, p_editor, p_model, p_max_cost)
  returning id into v_id;
  return jsonb_build_object('outcome', 'started', 'id', v_id);
end;
$$;

-- Existing functions: what the tool shows about an article ---------------------------------------------

-- As before, and for a piece that the job wrote: the version of the attitudes to the parties, with the
-- time it was saved, or null when it is not recorded (attitudes FR4.2, FR4.3). Only here, for editors:
-- editorial.provenance, which makes what readers see, must never get it (attitudes FR5.2).
create or replace function editorial.article_json(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', w.id,
    'revision', w.revision,
    'state', state.name,
    'has_changes', editorial.has_changes(w, p),
    'published_at', case when state.name <> 'draft' then p.published_at end,
    'slug', case when state.name = 'published' then p.slug else w.slug end,
    'slug_locked', state.name = 'published' or w.first_published_at is not null,
    'language', w.language,
    'headline', w.headline,
    'standfirst', w.standfirst,
    'body', w.body,
    'format', w.format,
    'sections', w.sections,
    'coverage_area', w.coverage_area,
    'topic', w.topic,
    'contributor_id', w.contributor_id,
    'origin', w.origin,
    'paired_article_id', w.paired_article_id,
    'lead_image_url', w.lead_image_url,
    'lead_image_alt', w.lead_image_alt,
    'lead_image_credit', w.lead_image_credit,
    'created_at', w.created_at,
    'created_by', creator.name,
    'saved_at', w.saved_at,
    'saved_by', saver.name,
    'released_at', release.at,
    'released_by', release.name,
    'analysis', (
      select jsonb_build_object('id', a.id, 'version', w.analysis_version, 'source_name', s.name)
      from editorial.analyses a
      join editorial.sources s on s.id = a.source_id
      where a.id = w.analysis_id
    ),
    'draft', (
      select jsonb_build_object(
        'analysis', jsonb_build_object('id', a.id, 'source_name', s.name, 'withdrawn', a.withdrawn_at is not null),
        'written_from', r.version,
        'newest_version', a.current_version,
        'flagged', coalesce((
          select editorial.needs_review(l, a)
          from editorial.article_analyses l
          where l.article_id = w.id and l.analysis_id = a.id and l.removed_at is null
        ), false),
        'claims', r.claims,
        'marked_claims', (
          select count(*) from jsonb_array_elements(r.claims) as claim where claim -> 'supported' = 'false'
        ),
        'model', r.model,
        'line_version', r.line_version,
        'attitudes', (
          select jsonb_build_object('version', v.version, 'saved_at', v.saved_at)
          from editorial.party_attitudes v
          where v.version = r.attitudes_version
        )
      )
      from editorial.draft_runs r
      join editorial.analyses a on a.id = r.analysis_id
      join editorial.sources s on s.id = a.source_id
      where r.article_id = w.id
    ),
    'provenance', editorial.provenance(w),
    'sources_changed', editorial.sources_changed(w, p)
  )
  from editorial.articles w
  left join public.articles p on p.id = w.id
  cross join lateral (select editorial.state_of(p) as name) as state
  left join editorial.editors creator on creator.user_id = w.created_by
  left join editorial.editors saver on saver.user_id = w.saved_by
  -- Who published or scheduled the version that readers see or will see.
  left join lateral (
    select ev.at, e.name
    from editorial.article_events ev
    left join editorial.editors e on e.user_id = ev.actor
    where ev.article_id = w.id and state.name <> 'draft'
      and ev.action in ('published', 'scheduled', 'changes_published')
    order by ev.id desc
    limit 1
  ) as release on true
  where w.id = p_id;
$$;

comment on function public.editorial_attitudes() is 'Editor tool: every version of the attitudes to the parties, and who may change them (attitudes FR1).';
comment on function public.editorial_save_attitudes(integer, jsonb) is 'Editor tool: saves a new version of the attitudes to the parties, for an editor with the right to do it (attitudes FR2).';
comment on function public.draft_start(uuid, uuid, text, text, integer, text, numeric, integer) is 'Function "write-draft" only: starts an attempt within the budget (drafts FR2.6, FR7.3) and records the version of the attitudes to the parties (attitudes FR4.2).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. is_editor keeps its own grant to signed-in users.
revoke execute on all functions in schema editorial from public;

revoke execute on function public.draft_start(uuid, uuid, text, text, integer, text, numeric, integer)
from public, anon, authenticated;

grant execute on function public.draft_start(uuid, uuid, text, text, integer, text, numeric, integer)
to service_role;

revoke execute on function
  public.editorial_attitudes(),
  public.editorial_save_attitudes(integer, jsonb)
from public, anon;

grant execute on function
  public.editorial_attitudes(),
  public.editorial_save_attitudes(integer, jsonb)
to authenticated;
