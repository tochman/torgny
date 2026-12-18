-- Images from Wikimedia Commons in the editor tool (US-0614). Ids such as "commons FR3.2" are those
-- of this work's requirements.
--
-- How it fits together:
--   * The tool calls the function `commons-images` with the editor's sign-in. That function asks
--     public.commons_caller whether the person is an editor, searches Commons and copies a picked
--     file into the bucket `images`.
--   * A lead image from Commons keeps the address of its page on Commons in lead_image_source_url,
--     which goes with the article as lead_image_credit does (commons FR3.2).
--   * AI help with search words and alt texts is a row in editorial.image_help_runs. Its cost counts
--     in the same monthly budget as drafts: editorial.draft_cost() adds it (commons FR4.4, NFR4).
--
-- How it is kept safe: as before. The new table is in the closed schema `editorial` with row
-- security and no policies, and the new public functions can be run by the service role alone.
-- Every answer keeps its fields and gets the new one, so the tool and the site that are live before
-- this release keep working (commons NFR7).

-- The Commons page of a lead image (commons FR3.2) ---------------------------------------------------

alter table editorial.articles
  add column lead_image_source_url text
    constraint articles_lead_image_source_url_check
      check (lead_image_source_url ~ '^https://commons\.wikimedia\.org/[^\s"<>\\]+$'
        and char_length(lead_image_source_url) <= 2000);

alter table public.articles
  add column lead_image_source_url text
    constraint articles_lead_image_source_url_check
      check (lead_image_source_url ~ '^https://commons\.wikimedia\.org/[^\s"<>\\]+$'
        and char_length(lead_image_source_url) <= 2000);

comment on column public.articles.lead_image_source_url is 'The page of the lead image on Wikimedia Commons, which its credit links to. Empty for an uploaded image (commons FR3.2, FR3.3).';

-- AI help with images (commons FR4, NFR4) -------------------------------------------------------------

create table editorial.image_help_runs (
  id uuid primary key default gen_random_uuid(),
  kind text not null
    constraint image_help_runs_kind_check check (kind in ('words', 'alt')),
  requested_by uuid not null references editorial.editors (user_id),
  requested_at timestamptz not null default now(),
  model text not null,
  input_tokens bigint,
  output_tokens bigint,
  -- Empty as long as the cost is unknown. The highest possible one is then counted.
  cost_usd numeric(12, 6)
    constraint image_help_runs_cost_check check (cost_usd >= 0),
  max_cost_usd numeric(12, 6) not null
    constraint image_help_runs_max_cost_check check (max_cost_usd > 0)
);

comment on table editorial.image_help_runs is 'Every request for AI help with an image, with its cost, which counts in the monthly budget for drafts (commons FR4.4, NFR4).';

create index image_help_runs_requested_idx on editorial.image_help_runs (requested_at);

alter table editorial.image_help_runs enable row level security;

-- As before, and the AI help with images in the same month (commons NFR4). A request whose cost is
-- not known counts with the highest possible one.
create or replace function editorial.draft_cost()
returns numeric
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(coalesce(r.cost_usd, r.max_cost_usd)), 0)
    + (
      select coalesce(sum(coalesce(h.cost_usd, h.max_cost_usd)), 0)
      from editorial.image_help_runs h
      where h.requested_at >= date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm'
    )
  from editorial.draft_runs r
  where r.requested_at >= date_trunc('month', now() at time zone 'Europe/Stockholm') at time zone 'Europe/Stockholm'
    or (r.status in ('waiting', 'writing') and not editorial.is_given_up(r));
$$;

-- Function "commons-images" only --------------------------------------------------------------------------

-- Null when the person is not an editor right now (commons NFR1). Else the headline, standfirst and
-- language of the article that the search words are for, when it is asked for and exists.
create function public.commons_caller(p_editor uuid, p_article uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when editorial.is_editor_now(p_editor) then jsonb_build_object(
    'article', (
      select jsonb_build_object('headline', w.headline, 'standfirst', w.standfirst, 'language', w.language)
      from editorial.articles w
      where w.id = p_article
    )
  ) end;
$$;

-- Books the highest possible cost of one request for AI help within the month's budget, or says why
-- not: refused (not an editor) or budget (commons FR4.4, NFR4). The budget is locked as for drafts, so
-- that a draft and a request cannot both take the last of it.
create function public.image_help_start(p_editor uuid, p_kind text, p_model text, p_max_cost numeric)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_budget numeric;
  v_id uuid;
begin
  if editorial.is_editor_now(p_editor) is not true then
    return jsonb_build_object('outcome', 'refused');
  end if;
  select usd_per_month into v_budget from editorial.draft_budget for update;
  -- Without a budget there is no money to spend.
  if editorial.draft_cost() + p_max_cost > coalesce(v_budget, 0) then
    return jsonb_build_object('outcome', 'budget');
  end if;
  insert into editorial.image_help_runs (kind, requested_by, model, max_cost_usd)
  values (p_kind, p_editor, p_model, p_max_cost)
  returning id into v_id;
  return jsonb_build_object('outcome', 'started', 'id', v_id);
end;
$$;

-- What a request cost, once it is known. Null values leave the highest cost booked.
create function public.image_help_finish(p_run uuid, p_input bigint, p_output bigint, p_cost numeric)
returns void
language sql
security definer
set search_path = ''
as $$
  update editorial.image_help_runs
  set input_tokens = p_input, output_tokens = p_output, cost_usd = p_cost
  where id = p_run and cost_usd is null;
$$;

-- Existing functions: the new field goes where lead_image_credit goes ---------------------------------

-- As before, with the Commons page of the lead image.
create or replace function editorial.content_of(p_row jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_object_agg(
    key,
    case key
      when 'sections' then (select coalesce(jsonb_agg(tag order by tag), '[]') from jsonb_array_elements_text(value) as tag)
      else value
    end
  )
  from jsonb_each(p_row)
  where key in (
    'slug', 'language', 'headline', 'standfirst', 'body', 'format', 'sections', 'coverage_area', 'topic',
    'contributor_id', 'origin', 'paired_article_id', 'lead_image_url', 'lead_image_alt', 'lead_image_credit',
    'lead_image_source_url'
  );
$$;

-- As before (20261222090000_party_attitudes.sql), with the Commons page of the lead image.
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
    'lead_image_source_url', w.lead_image_source_url,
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

-- As before (20261218090000_analysis_review.sql), with the Commons page of the lead image.
create or replace function editorial.release(p_working editorial.articles, p_published_at timestamptz)
returns void
language sql
set search_path = ''
as $$
  insert into public.articles as target (
    id, slug, language, headline, standfirst, body, format, sections, coverage_area, topic, contributor_id,
    origin, paired_article_id, lead_image_url, lead_image_alt, lead_image_credit, lead_image_source_url,
    provenance, status, published_at
  )
  values (
    p_working.id, p_working.slug, p_working.language, p_working.headline, p_working.standfirst, p_working.body,
    p_working.format, p_working.sections, p_working.coverage_area, p_working.topic, p_working.contributor_id,
    p_working.origin, p_working.paired_article_id, p_working.lead_image_url, p_working.lead_image_alt,
    p_working.lead_image_credit, p_working.lead_image_source_url, editorial.provenance(p_working), 'published',
    p_published_at
  )
  on conflict (id) do update set
    slug = excluded.slug,
    language = excluded.language,
    headline = excluded.headline,
    standfirst = excluded.standfirst,
    body = excluded.body,
    format = excluded.format,
    sections = excluded.sections,
    coverage_area = excluded.coverage_area,
    topic = excluded.topic,
    contributor_id = excluded.contributor_id,
    origin = excluded.origin,
    paired_article_id = excluded.paired_article_id,
    lead_image_url = excluded.lead_image_url,
    lead_image_alt = excluded.lead_image_alt,
    lead_image_credit = excluded.lead_image_credit,
    lead_image_source_url = excluded.lead_image_source_url,
    provenance = excluded.provenance,
    status = excluded.status,
    published_at = excluded.published_at;
$$;

-- As before (20261219090000_perspective_drafts.sql), with the Commons page of the lead image. It is
-- only ever an address on commons.wikimedia.org.
create or replace function public.editorial_save(p_id uuid, p_revision integer, p_article jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  n editorial.articles;
  v_slug text := p_article ->> 'slug';
  v_free text;
  v_number integer := 1;
  v_problems jsonb;
  v_text_changed boolean := false;
begin
  if p_id is null then
    raise exception 'An article needs an id.' using errcode = '22004';
  end if;
  -- One address is given out at a time, also between the two tables.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    if p_revision is not null then
      return jsonb_build_object('outcome', 'not_found');
    end if;
    if exists (select 1 from public.articles where id = p_id) then
      raise exception 'That article has no working version. Run editorial.import_articles().' using errcode = '22023';
    end if;
  end if;

  n.id := p_id;
  n.headline := editorial.line(p_article, 'headline');
  n.standfirst := editorial.line(p_article, 'standfirst');
  n.body := replace(replace(coalesce(p_article ->> 'body', ''), E'\r\n', E'\n'), E'\r', E'\n');
  n.language := editorial.line(p_article, 'language');
  n.format := coalesce(editorial.line(p_article, 'format'), 'editorial');
  n.sections := array(
    select distinct tag from jsonb_array_elements_text(coalesce(p_article -> 'sections', '[]')) as tag order by tag);
  n.coverage_area := editorial.line(p_article, 'coverage_area');
  n.topic := editorial.line(p_article, 'topic');
  n.contributor_id := (p_article ->> 'contributor_id')::uuid;
  n.origin := coalesce(editorial.line(p_article, 'origin'), 'editorial');
  -- The other side belongs to the format: another format has none.
  n.paired_article_id := case when n.format = 'opposing_view' then (p_article ->> 'paired_article_id')::uuid end;
  n.lead_image_url := editorial.line(p_article, 'lead_image_url');
  n.lead_image_alt := editorial.line(p_article, 'lead_image_alt');
  n.lead_image_credit := editorial.line(p_article, 'lead_image_credit');
  n.lead_image_source_url := editorial.line(p_article, 'lead_image_source_url');

  if w.analysis_id is not null then
    v_text_changed := (n.headline, n.standfirst, n.body, n.language, n.format, n.contributor_id, n.origin)
      is distinct from (
        editorial.line(to_jsonb(w), 'headline'), editorial.line(to_jsonb(w), 'standfirst'),
        replace(replace(w.body, E'\r\n', E'\n'), E'\r', E'\n'), w.language, w.format, w.contributor_id, w.origin);
    if not v_text_changed then
      n.headline := w.headline;
      n.standfirst := w.standfirst;
      n.body := w.body;
    end if;
  end if;

  -- The only thing that a draft needs is a headline (FR3.3). The limits stop mistakes such as a
  -- whole document pasted in the wrong field. The text of an analysis is not checked: it is either
  -- the one that was received, or refused below.
  select coalesce(jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', null) order by place), '[]')
  into v_problems
  from (
    select 0 as place, 'headline' as field, 'missing' as reason where n.headline is null and w.analysis_id is null
    union all
    select place, field, 'too_long'
    from (values
      (1, 'headline', n.headline, 300), (2, 'standfirst', n.standfirst, 2000), (3, 'body', n.body, 200000),
      (4, 'topic', n.topic, 200), (5, 'lead_image_url', n.lead_image_url, 2000),
      (6, 'lead_image_alt', n.lead_image_alt, 1000), (7, 'lead_image_credit', n.lead_image_credit, 300)
    ) as limits (place, field, value, longest)
    where char_length(value) > longest and (w.analysis_id is null or place > 3)
    union all
    -- Only the tool fills it in, from Commons (commons FR3.2).
    select 8, 'lead_image_source_url', 'invalid'
    where n.lead_image_source_url !~ '^https://commons\.wikimedia\.org/[^\s"<>\\]+$'
      or char_length(n.lead_image_source_url) > 2000
    union all
    select 9, 'slug', 'invalid'
    where w.first_published_at is null
      and (v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) > 200)
  ) as found;
  if v_problems <> '[]' then
    return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
  end if;

  -- Somebody else has changed the article since it was opened (FR3.8). The same editor's own last
  -- save is looked at again below: its answer may never have arrived, and it is now sent again.
  if w.id is not null and p_revision is distinct from w.revision
    and (w.saved_by = v_editor and w.revision = coalesce(p_revision, 0) + 1) is not true then
    return editorial.conflict(w);
  end if;

  -- The address (FR3.4).
  if w.first_published_at is not null then
    if v_slug is distinct from w.slug then
      return jsonb_build_object('outcome', 'slug_locked', 'slug', w.slug);
    end if;
    v_free := w.slug;
  else
    v_free := v_slug;
    while editorial.slug_taken(v_free, p_id) loop
      if (p_article ->> 'slug_proposed')::boolean is not true then
        return jsonb_build_object('outcome', 'slug_taken');
      end if;
      v_number := v_number + 1;
      v_free := rtrim(left(v_slug, 190), '-') || '-' || v_number;
    end loop;
  end if;
  n.slug := v_free;

  if w.id is not null and p_revision is distinct from w.revision then
    if editorial.content_of(to_jsonb(n)) = editorial.content_of(to_jsonb(w)) then
      return jsonb_build_object('outcome', 'saved', 'article', editorial.article_json(p_id));
    end if;
    return editorial.conflict(w);
  end if;

  -- The tool can neither set nor remove the labels for sponsored and external content (FR3.5), nor
  -- change what came from the source of an analysis (review FR4.3), nor what a piece that the job
  -- wrote is presented as.
  if v_text_changed or (n.origin is distinct from coalesce(w.origin, 'editorial')
    and (n.origin not in ('editorial', 'contributor') or w.origin in ('sponsored', 'external_analysis')))
    or ((n.format, n.origin) is distinct from (w.format, w.origin)
      and exists (select 1 from editorial.draft_runs r where r.article_id = w.id)) then
    return jsonb_build_object('outcome', 'origin_protected');
  end if;

  -- The other side must be published or scheduled when it is chosen.
  if n.paired_article_id is distinct from w.paired_article_id and n.paired_article_id is not null
    and not exists (
      select 1 from public.articles
      where id = n.paired_article_id and id <> p_id and status = 'published'
    ) then
    return jsonb_build_object('outcome', 'problems', 'problems', jsonb_build_array(
      jsonb_build_object('field', 'paired_article_id', 'reason', 'invalid', 'detail', null)));
  end if;

  begin
    if w.id is null then
      insert into editorial.articles (
        id, slug, language, headline, standfirst, body, format, sections, coverage_area, topic, contributor_id,
        origin, paired_article_id, lead_image_url, lead_image_alt, lead_image_credit, lead_image_source_url,
        created_by, saved_by
      )
      values (
        n.id, n.slug, n.language, n.headline, n.standfirst, n.body, n.format, n.sections, n.coverage_area, n.topic,
        n.contributor_id, n.origin, n.paired_article_id, n.lead_image_url, n.lead_image_alt, n.lead_image_credit,
        n.lead_image_source_url, v_editor, v_editor
      );
    else
      update editorial.articles set
        slug = n.slug,
        language = n.language,
        headline = n.headline,
        standfirst = n.standfirst,
        body = n.body,
        format = n.format,
        sections = n.sections,
        coverage_area = n.coverage_area,
        topic = n.topic,
        contributor_id = n.contributor_id,
        origin = n.origin,
        paired_article_id = n.paired_article_id,
        lead_image_url = n.lead_image_url,
        lead_image_alt = n.lead_image_alt,
        lead_image_credit = n.lead_image_credit,
        lead_image_source_url = n.lead_image_source_url,
        revision = revision + 1,
        saved_by = v_editor,
        saved_at = now()
      where id = p_id;
    end if;
  exception when check_violation then
    -- The database's own message holds the whole text of the draft, and would end up in its log.
    raise exception 'A field has a value that is not allowed.' using errcode = '22023';
  end;
  return jsonb_build_object('outcome', 'saved', 'article', editorial.article_json(p_id));
end;
$$;

-- As before (20261218090000_analysis_review.sql), with the Commons page of the lead image.
create or replace function public.editorial_discard(p_id uuid, p_revision integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  p public.articles;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;
  select * into p from public.articles where id = p_id;
  if editorial.state_of(p) = 'draft' then
    return jsonb_build_object('outcome', 'state_changed');
  end if;

  update editorial.articles set
    slug = p.slug,
    language = p.language,
    headline = p.headline,
    standfirst = p.standfirst,
    body = p.body,
    format = p.format,
    sections = p.sections,
    coverage_area = p.coverage_area,
    topic = p.topic,
    contributor_id = p.contributor_id,
    origin = p.origin,
    paired_article_id = p.paired_article_id,
    lead_image_url = p.lead_image_url,
    lead_image_alt = p.lead_image_alt,
    lead_image_credit = p.lead_image_credit,
    lead_image_source_url = p.lead_image_source_url,
    analysis_version = case when analysis_id is not null then editorial.public_analysis_version(p) end,
    revision = revision + 1,
    saved_by = v_editor,
    saved_at = now()
  where id = p_id;
  insert into editorial.article_events (article_id, action, actor) values (p_id, 'changes_discarded', v_editor);
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

comment on function public.commons_caller(uuid, uuid) is 'Function "commons-images" only: whether the person is an editor, and the article that search words are suggested for (commons NFR1, FR4.1).';
comment on function public.image_help_start(uuid, text, text, numeric) is 'Function "commons-images" only: books the highest cost of AI help with an image within the month''s budget (commons FR4.4, NFR4).';
comment on function public.image_help_finish(uuid, bigint, bigint, numeric) is 'Function "commons-images" only: records what AI help with an image cost (commons NFR4).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. Both are taken away here.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.commons_caller(uuid, uuid),
  public.image_help_start(uuid, text, text, numeric),
  public.image_help_finish(uuid, bigint, bigint, numeric)
from public, anon, authenticated;

grant execute on function
  public.commons_caller(uuid, uuid),
  public.image_help_start(uuid, text, text, numeric),
  public.image_help_finish(uuid, bigint, bigint, numeric)
to service_role;
