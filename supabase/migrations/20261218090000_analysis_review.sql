-- Editorial review of external analyses, publishing a selected one unchanged, and the sources that
-- readers see (US-0703, US-0704). Ids such as "review FR4.2" are those of this work's requirements.
--
-- How it fits together:
--   * An editor decides on one version of an analysis. A new version has no decision (review FR1.5).
--   * A published analysis is an ordinary article with the label external_analysis and a fixed link
--     to one analysis and one version. Its text is copied here, in the database, and cannot be
--     changed by the tool (review FR4.3).
--   * What readers see about sources is a copy made at publication, in public.articles.provenance.
--     It never holds a note or an editor's name (review FR5.4, NFR1).
--
-- How it is kept safe (review NFR1): as before. The new tables are in the closed schema `editorial`
-- with row security and no policies, and the new functions first check that the caller is an editor.
--
-- The site, the tool and the functions that are live before this release keep working: every answer
-- keeps its fields and gets new ones (review NFR5).

-- Decisions ----------------------------------------------------------------------------

create table editorial.analysis_decisions (
  id bigint generated always as identity primary key,
  analysis_id uuid not null,
  version text not null,
  decision text not null
    constraint analysis_decisions_decision_check
      check (decision in ('held', 'selected', 'rejected', 'needs_review')),
  note text,
  decided_by uuid not null references editorial.editors (user_id),
  decided_at timestamptz not null default now(),
  -- A decision is about the version that the editor read (review FR1.5).
  constraint analysis_decisions_version_fkey
    foreign key (analysis_id, version) references editorial.analysis_versions (analysis_id, version),
  constraint analysis_decisions_rejection_needs_note check (decision <> 'rejected' or note is not null)
);

comment on table editorial.analysis_decisions is 'What editors have decided about each version of an analysis (review FR1). Rows are only ever added: the latest one for a version applies.';

create index analysis_decisions_analysis_idx on editorial.analysis_decisions (analysis_id, id desc);

-- References that no longer work --------------------------------------------------------------

create table editorial.unavailable_references (
  id uuid primary key default gen_random_uuid(),
  analysis_id uuid not null references editorial.analyses (id),
  address text not null,
  marked_by uuid not null references editorial.editors (user_id),
  marked_at timestamptz not null default now(),
  removed_by uuid references editorial.editors (user_id),
  removed_at timestamptz,
  constraint unavailable_references_removed_check check ((removed_by is null) = (removed_at is null))
);

comment on table editorial.unavailable_references is 'Addresses that an editor has marked as unavailable (review FR3.4). A mark covers every place in the analysis where the address is used. A removed mark is kept as a record.';

-- On the hash, since a long address does not fit in an index.
create unique index unavailable_references_active_key
  on editorial.unavailable_references (analysis_id, md5(address)) where removed_at is null;

alter table editorial.analysis_decisions enable row level security;
alter table editorial.unavailable_references enable row level security;

-- Articles -----------------------------------------------------------------------------------

alter table editorial.articles
  add column analysis_id uuid,
  add column analysis_version text,
  add constraint articles_analysis_version_fkey
    foreign key (analysis_id, analysis_version) references editorial.analysis_versions (analysis_id, version),
  add constraint articles_analysis_whole check ((analysis_id is null) = (analysis_version is null)),
  add constraint articles_analysis_is_external
    check (analysis_id is null or (origin = 'external_analysis' and language is not null));

comment on column editorial.articles.analysis_id is 'The analysis that this article publishes unchanged (review FR4.3). Empty for Torgny''s own articles, which can be linked to analyses in article_analyses.';

-- At most once per language (review FR4.7).
create unique index articles_analysis_language_key
  on editorial.articles (analysis_id, language) where analysis_id is not null;

alter table public.articles
  add column provenance jsonb,
  -- The source is the author of an external analysis (review FR4.5).
  alter column contributor_id drop not null,
  add constraint articles_contributor_required
    check (contributor_id is not null or origin = 'external_analysis');

comment on column public.articles.provenance is 'The sources that readers see, as they were at publication (review FR5.4): "analysis" for an external analysis, "built_on" for an article of Torgny''s own. Null when there is nothing to show.';
comment on table editorial.article_analyses is 'Which analyses an article builds on (FR6). A removed link is kept as a record (FR6.4). Readers see a copy, made when the article is published (review FR6.1, FR6.2).';

-- Helpers: references ------------------------------------------------------------------------------

-- The only addresses that become links (review FR3.3). Keep in step with isSafeAddress in
-- src/domain/article.ts. The second line is the blank characters that JavaScript knows besides
-- those that Postgres does.
create function editorial.is_safe_address(p_address text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    p_address ~* '^https://[^\s/\\"<>][^\s\\"<>]*$'
      and p_address !~ '[   -     　﻿]',
    false);
$$;

-- What an address from a source can be used for (review FR3.3).
create function editorial.reference_state(p_analysis uuid, p_address text)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when editorial.is_blank(p_address) then 'missing'
    when not editorial.is_safe_address(p_address) then 'unusable'
    when exists (
      select 1 from editorial.unavailable_references r
      where r.analysis_id = p_analysis and md5(r.address) = md5(p_address) and r.removed_at is null
    ) then 'unavailable'
    else 'available'
  end;
$$;

-- The documents of one version, and the sources behind its findings, in the source's order. The
-- same source with the same address stands once.
create function editorial.references_of(p_content jsonb)
returns table (kind text, place bigint, name text, title text, address text)
language sql
immutable
set search_path = ''
as $$
  select 'document', d.nth, d.item ->> 'id', d.item ->> 'title', d.item ->> 'url'
  from jsonb_array_elements(p_content -> 'documents') with ordinality as d (item, nth)
  union all
  select 'finding_source', min(found.place), found.item ->> 'source', null, found.item ->> 'url'
  from (
    select e.item, row_number() over (order by s.nth, f.nth, e.nth) as place
    from jsonb_array_elements(coalesce(p_content #> '{evidence,specialists}', '[]')) with ordinality as s (item, nth)
    cross join lateral jsonb_array_elements(s.item -> 'findings') with ordinality as f (item, nth)
    cross join lateral jsonb_array_elements(f.item -> 'evidence') with ordinality as e (item, nth)
  ) as found
  group by found.item ->> 'source', found.item ->> 'url';
$$;

-- What readers would see about the sources if the article were published now, or null when there is
-- nothing to show. Nothing that the source left out is filled in (review FR3.5, FR5.2, FR5.3, FR6.1).
create function editorial.provenance(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select case
    when p_working.analysis_id is not null then (
      select jsonb_build_object('analysis', jsonb_build_object(
        'source', s.name,
        'page_url', case when editorial.is_safe_address(page.address) then page.address end,
        'published_on', v.content ->> 'publishedOn',
        'changed_on', v.content ->> 'changedOn',
        'covers', v.content -> 'covers',
        'version', v.version,
        'documents', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'id', r.name, 'title', r.title, 'url', case state.name when 'available' then r.address end, 'state', state.name)
              order by r.place),
            '[]')
          from editorial.references_of(v.content) as r
          cross join lateral (select editorial.reference_state(v.analysis_id, r.address) as name) as state
          where r.kind = 'document'
        ),
        'finding_sources', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'name', r.name, 'url', case state.name when 'available' then r.address end, 'state', state.name)
              order by r.place),
            '[]')
          from editorial.references_of(v.content) as r
          cross join lateral (select editorial.reference_state(v.analysis_id, r.address) as name) as state
          where r.kind = 'finding_source'
        )
      ))
      from editorial.analysis_versions v
      join editorial.analyses a on a.id = v.analysis_id
      join editorial.sources s on s.id = a.source_id
      cross join lateral (select v.content #>> array['languages', p_working.language, 'pageUrl'] as address) as page
      where v.analysis_id = p_working.analysis_id and v.version = p_working.analysis_version
    )
    -- Only Torgny's own articles are said to build on an analysis.
    when p_working.origin <> 'external_analysis' then (
      select jsonb_build_object('built_on', jsonb_agg(
        jsonb_build_object(
          'id', a.id,
          'title', v.content #>> array['languages', shown.language, 'title'],
          'language', shown.language,
          'source', s.name,
          'version', v.version,
          'page_url', case when editorial.is_safe_address(page.address) then page.address end
        )
        order by l.linked_at, l.id
      ))
      from editorial.article_analyses l
      join editorial.analyses a on a.id = l.analysis_id
      join editorial.sources s on s.id = a.source_id
      join editorial.analysis_versions v on v.analysis_id = a.id and v.version = a.text_version
      -- The article's language if the analysis has a title in it, and otherwise the other one.
      cross join lateral (
        select lang.code as language
        from unnest(array['sv', 'en']) as lang (code)
        where v.content #>> array['languages', lang.code, 'title'] is not null
        order by (lang.code = coalesce(p_working.language, 'sv')) desc
        limit 1
      ) as shown
      cross join lateral (select v.content #>> array['languages', shown.language, 'pageUrl'] as address) as page
      where l.article_id = p_working.id and l.removed_at is null
      having count(*) > 0
    )
  end;
$$;

-- The version of the analysis that readers see, or null when the article is not about one.
create function editorial.public_analysis_version(p_public public.articles)
returns text
language sql
immutable
set search_path = ''
as $$
  select p_public.provenance #>> '{analysis,version}';
$$;

-- Whether the sources that readers see are no longer the right ones (review FR6.2). For an article of
-- Torgny's own it is which analyses are linked that counts: a new version from a source must not
-- mark every article that builds on it as changed.
create function editorial.sources_changed(p_working editorial.articles, p_public public.articles)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case
    when editorial.state_of(p_public) = 'draft' then false
    when p_working.analysis_id is not null then
      editorial.provenance(p_working) is distinct from p_public.provenance
    when p_working.origin = 'external_analysis' then false
    else
      (
        select coalesce(jsonb_agg(l.analysis_id::text order by l.analysis_id::text), '[]')
        from editorial.article_analyses l
        where l.article_id = p_working.id and l.removed_at is null
      ) is distinct from (
        select coalesce(jsonb_agg(item ->> 'id' order by item ->> 'id'), '[]')
        from jsonb_array_elements(coalesce(p_public.provenance -> 'built_on', '[]')) as item
      )
  end;
$$;

-- Helpers: analyses ----------------------------------------------------------------------------------

-- The decision that applies to the version that editors read now, or null when there is none
-- (review FR1.5). If the source goes back to an earlier version, the decision on that one applies.
create function editorial.current_decision(p_analysis editorial.analyses)
returns text
language sql
stable
set search_path = ''
as $$
  select d.decision
  from editorial.analysis_decisions d
  where d.analysis_id = p_analysis.id and d.version = p_analysis.text_version
  order by d.id desc
  limit 1;
$$;

-- As before, and what Torgny has decided and whether readers can read it on Torgny (review FR2.1).
create or replace function editorial.analysis_json(p_analysis editorial.analyses)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_analysis.id,
    'external_id', p_analysis.external_id,
    'source_name', s.name,
    'type', v.content ->> 'type',
    'title_sv', v.content #>> '{languages,sv,title}',
    'title_en', v.content #>> '{languages,en,title}',
    'published_on', p_analysis.published_on,
    'received_at', p_analysis.received_at,
    'status', editorial.analysis_status(p_analysis),
    'withdrawn_at', p_analysis.withdrawn_at,
    'decision', editorial.current_decision(p_analysis),
    'published', exists (
      select 1
      from editorial.articles w
      join public.articles p on p.id = w.id
      where w.analysis_id = p_analysis.id and editorial.state_of(p) = 'published'
    )
  )
  from editorial.analysis_versions v
  join editorial.sources s on s.id = p_analysis.source_id
  where v.analysis_id = p_analysis.id and v.version = p_analysis.text_version;
$$;

-- One analysis as the reading page needs it, or null when there is none with that id. The text is
-- the latest one there is (FR5.4). What was corrected or withdrawn, and why, is what the source says
-- now. The decisions are in the order they were made, the latest first (review FR1.4).
create function editorial.analysis_page(p_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select editorial.analysis_json(a) || jsonb_build_object(
    'version', a.text_version,
    'content', shown.content,
    'changes', latest.content -> 'changes',
    'articles', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', w.id, 'headline', w.headline, 'state', editorial.state_of(p),
            'flagged', editorial.is_flagged(l, a.withdrawn_at),
            -- Only on an article that publishes this analysis, not on one that builds on it.
            'language', case when w.analysis_id = a.id then w.language end,
            'version', case when w.analysis_id = a.id then w.analysis_version end)
          order by l.linked_at, l.id),
        '[]')
      from editorial.article_analyses l
      join editorial.articles w on w.id = l.article_id
      left join public.articles p on p.id = w.id
      where l.analysis_id = a.id and l.removed_at is null
    ),
    'decisions', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'version', d.version, 'decision', d.decision, 'note', d.note,
            'decided_by', e.name, 'decided_at', d.decided_at)
          order by d.id desc),
        '[]')
      from editorial.analysis_decisions d
      join editorial.editors e on e.user_id = d.decided_by
      where d.analysis_id = a.id
    ),
    'marks', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('address', r.address, 'marked_by', e.name, 'marked_at', r.marked_at)
          order by r.marked_at, r.id),
        '[]')
      from editorial.unavailable_references r
      join editorial.editors e on e.user_id = r.marked_by
      where r.analysis_id = a.id and r.removed_at is null
    )
  )
  from editorial.analyses a
  join editorial.analysis_versions shown on shown.analysis_id = a.id and shown.version = a.text_version
  join editorial.analysis_versions latest on latest.analysis_id = a.id and latest.version = a.current_version
  where a.id = p_id;
$$;

create or replace function public.editorial_analysis(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform editorial.require_editor();
  return editorial.analysis_page(p_id);
end;
$$;

-- What the tool calls: decisions and marks -----------------------------------------------------------

-- Records a decision on the version that the editor has read (review FR1). Nothing in the analysis
-- itself changes (review FR1.6). The analysis is locked, as in feed_store, so that a new version
-- cannot arrive in the middle. Outcomes besides "done":
--   not_found    there is no such analysis
--   new_version  the editor has read another version than the one that applies now
--   withdrawn    a withdrawn analysis cannot be selected (review FR1.7)
--   problems     a rejection without a note, or a note that is too long
create function public.editorial_decide(p_analysis uuid, p_version text, p_decision text, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  a editorial.analyses;
  v_note text := case when not editorial.is_blank(p_note)
    then btrim(replace(replace(p_note, E'\r\n', E'\n'), E'\r', E'\n'), E' \t\n') end;
  v_problem text;
begin
  select * into a from editorial.analyses where id = p_analysis for update;
  if a.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_decision is null or p_decision not in ('held', 'selected', 'rejected', 'needs_review') then
    raise exception 'Unknown decision.' using errcode = '22023';
  end if;
  if p_version is distinct from a.text_version then
    return jsonb_build_object('outcome', 'new_version');
  end if;
  if p_decision = 'selected' and a.withdrawn_at is not null then
    return jsonb_build_object('outcome', 'withdrawn');
  end if;
  v_problem := case
    when p_decision = 'rejected' and v_note is null then 'missing'
    when char_length(v_note) > 2000 then 'too_long'
  end;
  if v_problem is not null then
    return jsonb_build_object('outcome', 'problems', 'problems', jsonb_build_array(
      jsonb_build_object('field', 'note', 'reason', v_problem, 'detail', null)));
  end if;

  -- The same decision sent again, after an answer that never arrived, is stored once.
  if not exists (
    select 1
    from (
      select * from editorial.analysis_decisions
      where analysis_id = a.id and version = a.text_version
      order by id desc
      limit 1
    ) as latest
    where latest.decision = p_decision and latest.note is not distinct from v_note and latest.decided_by = v_editor
  ) then
    insert into editorial.analysis_decisions (analysis_id, version, decision, note, decided_by)
    values (a.id, a.text_version, p_decision, v_note, v_editor);
  end if;
  return jsonb_build_object('outcome', 'done', 'analysis', editorial.analysis_page(a.id));
end;
$$;

-- Marks an address in the shown version as unavailable, or removes the mark (review FR3.4). Doing it
-- twice changes nothing more: whoever did it first stays in the record. An address that could never
-- be a link cannot be marked, since it is shown as unusable already.
create function public.editorial_mark_reference(p_analysis uuid, p_address text, p_unavailable boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  a editorial.analyses;
begin
  if p_unavailable is null then
    raise exception 'Say whether the reference is unavailable.' using errcode = '22004';
  end if;
  select * into a from editorial.analyses where id = p_analysis for update;
  if a.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_unavailable then
    if not editorial.is_safe_address(p_address) or not exists (
      select 1
      from editorial.analysis_versions v
      cross join lateral editorial.references_of(v.content) as r
      where v.analysis_id = a.id and v.version = a.text_version and r.address = p_address
    ) then
      return jsonb_build_object('outcome', 'not_found');
    end if;
    insert into editorial.unavailable_references (analysis_id, address, marked_by)
    values (a.id, p_address, v_editor)
    on conflict (analysis_id, md5(address)) where removed_at is null do nothing;
  else
    update editorial.unavailable_references set removed_by = v_editor, removed_at = now()
    where analysis_id = a.id and md5(address) = md5(p_address) and removed_at is null;
  end if;
  return jsonb_build_object('outcome', 'done', 'analysis', editorial.analysis_page(a.id));
end;
$$;

-- What the tool calls: preparing an article ------------------------------------------------------------

-- Makes the article that publishes a selected version unchanged, or moves the one that there already
-- is in that language to it (review FR4.1, FR4.3, FR4.7). Nothing becomes public. The tool chooses the
-- id of a new article and proposes its address, as in editorial_save; "-2" and so on is added to the
-- address when it is taken. The article is linked to its analysis, so that a withdrawal flags it
-- (review FR4.9).
create function public.editorial_prepare_analysis(
  p_analysis uuid, p_version text, p_language text, p_id uuid, p_slug text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  a editorial.analyses;
  w editorial.articles;
  v_text jsonb;
  v_slug text := p_slug;
  v_number integer := 1;
begin
  select * into a from editorial.analyses where id = p_analysis for update;
  if a.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_language is null or p_language not in ('sv', 'en') then
    raise exception 'Unknown language.' using errcode = '22023';
  end if;
  if p_version is distinct from a.text_version then
    return jsonb_build_object('outcome', 'new_version');
  end if;
  if a.withdrawn_at is not null then
    return jsonb_build_object('outcome', 'withdrawn');
  end if;
  if editorial.current_decision(a) is distinct from 'selected' then
    return jsonb_build_object('outcome', 'not_selected');
  end if;
  select v.content #> array['languages', p_language] into v_text
  from editorial.analysis_versions v where v.analysis_id = a.id and v.version = a.text_version;
  if editorial.is_blank(v_text ->> 'body') then
    return jsonb_build_object('outcome', 'no_text');
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('editorial.slug'));
  select * into w from editorial.articles where analysis_id = a.id and language = p_language;
  if w.id is not null then
    w := editorial.lock_article(w.id);
    if w.analysis_version <> a.text_version then
      update editorial.articles set
        analysis_version = a.text_version,
        headline = v_text ->> 'title',
        standfirst = v_text ->> 'summary',
        body = v_text ->> 'body',
        revision = revision + 1,
        saved_by = v_editor,
        saved_at = now()
      where id = w.id;
    end if;
  else
    if p_id is null then
      raise exception 'An article needs an id.' using errcode = '22004';
    end if;
    if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(p_slug) > 200 then
      raise exception 'An article needs an address.' using errcode = '22023';
    end if;
    while editorial.slug_taken(v_slug, p_id) loop
      v_number := v_number + 1;
      v_slug := rtrim(left(p_slug, 190), '-') || '-' || v_number;
    end loop;
    insert into editorial.articles (
      id, slug, language, headline, standfirst, body, format, origin, analysis_id, analysis_version, created_by, saved_by
    )
    values (
      p_id, v_slug, p_language, v_text ->> 'title', v_text ->> 'summary', v_text ->> 'body', 'analysis',
      'external_analysis', a.id, a.text_version, v_editor, v_editor
    )
    returning * into w;
  end if;
  insert into editorial.article_analyses (article_id, analysis_id, linked_by)
  values (w.id, a.id, v_editor)
  on conflict (article_id, analysis_id) where removed_at is null do nothing;
  return jsonb_build_object('outcome', 'done', 'id', w.id);
end;
$$;

-- Existing functions: articles ----------------------------------------------------------------------------

-- As before. For an article that publishes an analysis, also when it has been moved to another version.
create or replace function editorial.has_changes(p_working editorial.articles, p_public public.articles)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case editorial.state_of(p_public)
    when 'draft' then false
    when 'scheduled' then
      editorial.content_of(to_jsonb(p_working)) is distinct from editorial.content_of(to_jsonb(p_public))
    else
      editorial.content_of(to_jsonb(p_working)) - 'slug'
        is distinct from editorial.content_of(to_jsonb(p_public)) - 'slug'
      or (p_working.analysis_id is not null
        and p_working.analysis_version is distinct from editorial.public_analysis_version(p_public))
  end;
$$;

-- As before, and the analysis that the article publishes, the sources as readers would see them if it
-- were published now, and whether those differ from what readers see (review FR6.2).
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

-- As before, and for an article that publishes an analysis: its text and author come from the source,
-- so they are not checked, and a version can only become public when it is selected, is the latest one
-- and is not withdrawn (review FR4.2). A version that readers already see needs no new decision when
-- the picture or a section changes.
-- Field names, reasons and order are the same as in src/editorial/publishCheck.ts. The tool does not
-- make the check of the decision: only the database knows how it is right now.
create or replace function editorial.publish_problems(p_working editorial.articles)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with problems (place, nth, field, reason, detail) as (
    select 0, 0::bigint, 'analysis',
      case
        when a.withdrawn_at is not null then 'withdrawn'
        when p_working.analysis_version <> a.text_version then 'new_version'
        else 'not_selected'
      end,
      null::text
    from editorial.analyses a
    left join public.articles p on p.id = p_working.id
    where a.id = p_working.analysis_id
      and (editorial.state_of(p) <> 'published'
        or editorial.public_analysis_version(p) is distinct from p_working.analysis_version)
      and (a.withdrawn_at is not null
        or p_working.analysis_version <> a.text_version
        or editorial.current_decision(a) is distinct from 'selected')
    union all
    select 1, 0, 'headline', 'missing', null
    where p_working.analysis_id is null and editorial.is_blank(p_working.headline)
    union all
    select 2, 0, 'body', 'missing', null where p_working.analysis_id is null and editorial.is_blank(p_working.body)
    union all
    select 2, found.nth, 'body', found.reason, found.detail
    from editorial.body_problems(p_working.body) with ordinality as found (reason, detail, nth)
    where p_working.analysis_id is null
    union all
    select 3, 0, 'language', 'missing', null where p_working.language is null
    union all
    select 4, 0, 'contributor_id', 'missing', null
    where p_working.analysis_id is null and p_working.contributor_id is null
    union all
    select 5, 0, 'sections', 'missing', null where cardinality(p_working.sections) = 0
    union all
    -- The label was set directly in the database after the working version was made (FR3.5).
    select 6, 0, 'origin', 'protected', null
    from public.articles p
    where p.id = p_working.id and p.origin in ('sponsored', 'external_analysis') and p.origin <> p_working.origin
    union all
    select 7, 0, 'lead_image_url', 'image_invalid', left(p_working.lead_image_url, 100)
    where p_working.lead_image_url is not null and not editorial.is_image_address(p_working.lead_image_url)
    union all
    select 8, 0, 'lead_image_alt', 'missing', null
    where p_working.lead_image_url is not null and editorial.is_blank(p_working.lead_image_alt)
  )
  select coalesce(
    jsonb_agg(jsonb_build_object('field', field, 'reason', reason, 'detail', detail) order by place, nth),
    '[]')
  from problems;
$$;

-- As before, and the sources as they are now (review FR5.4).
create or replace function editorial.release(p_working editorial.articles, p_published_at timestamptz)
returns void
language sql
set search_path = ''
as $$
  insert into public.articles as target (
    id, slug, language, headline, standfirst, body, format, sections, coverage_area, topic, contributor_id,
    origin, paired_article_id, lead_image_url, lead_image_alt, lead_image_credit, provenance, status, published_at
  )
  values (
    p_working.id, p_working.slug, p_working.language, p_working.headline, p_working.standfirst, p_working.body,
    p_working.format, p_working.sections, p_working.coverage_area, p_working.topic, p_working.contributor_id,
    p_working.origin, p_working.paired_article_id, p_working.lead_image_url, p_working.lead_image_alt,
    p_working.lead_image_credit, editorial.provenance(p_working), 'published', p_published_at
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
    provenance = excluded.provenance,
    status = excluded.status,
    published_at = excluded.published_at;
$$;

-- The copy that is kept of what was published (FR9.2), with its sources when it has any.
create function editorial.published_copy(p_public public.articles)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select editorial.content_of(to_jsonb(p_public))
    || case when p_public.provenance is null then '{}' else jsonb_build_object('provenance', p_public.provenance) end;
$$;

-- As before, and the source's name stands for the contributor of an external analysis. Changed
-- sources count as changes, so that they can be found in the list (review FR6.2).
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
            where l.article_id = w.id and editorial.is_flagged(l, a.withdrawn_at)
          )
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

-- As before. In an article that publishes an analysis, what came from the source cannot be changed
-- (review FR4.3). The tool's form cleans what it sends, so the stored text is compared after the same
-- cleaning, and is then kept exactly as it was received.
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
    select 8, 'slug', 'invalid'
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
  -- change what came from the source of an analysis (review FR4.3).
  if v_text_changed or (n.origin is distinct from coalesce(w.origin, 'editorial')
    and (n.origin not in ('editorial', 'contributor') or w.origin in ('sponsored', 'external_analysis'))) then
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
        origin, paired_article_id, lead_image_url, lead_image_alt, lead_image_credit, created_by, saved_by
      )
      values (
        n.id, n.slug, n.language, n.headline, n.standfirst, n.body, n.format, n.sections, n.coverage_area, n.topic,
        n.contributor_id, n.origin, n.paired_article_id, n.lead_image_url, n.lead_image_alt, n.lead_image_credit,
        v_editor, v_editor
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

-- As before, for p_action see 20261216090000_editor_tool.sql. An article that publishes an analysis
-- cannot be scheduled: it would become public by time alone, also if the analysis was withdrawn in
-- between (review FR4.2).
create or replace function public.editorial_publish(
  p_id uuid, p_revision integer, p_action text, p_publish_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  p public.articles;
  v_state text;
  v_at timestamptz;
  v_problems jsonb;
begin
  if p_action is null or p_action not in ('publish', 'schedule', 'reschedule', 'update') then
    raise exception 'Unknown action.' using errcode = '22023';
  end if;
  -- The analysis first, as everywhere, so that no new version or withdrawal arrives in the middle.
  perform 1
  from editorial.analyses a
  join editorial.articles own on own.analysis_id = a.id
  where own.id = p_id
  for update of a;
  w := editorial.lock_article(p_id);
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_revision is distinct from w.revision then
    return editorial.conflict(w);
  end if;

  select * into p from public.articles where id = p_id;
  v_state := editorial.state_of(p);
  if not (case p_action
    when 'publish' then v_state in ('draft', 'scheduled')
    when 'schedule' then v_state = 'draft'
    when 'reschedule' then v_state = 'scheduled'
    else v_state in ('published', 'scheduled')
  end) then
    return jsonb_build_object('outcome', 'state_changed');
  end if;

  if p_action in ('schedule', 'reschedule') then
    if w.analysis_id is not null then
      return jsonb_build_object('outcome', 'problems', 'problems', jsonb_build_array(
        jsonb_build_object('field', 'analysis', 'reason', 'no_schedule', 'detail', null)));
    end if;
    -- Ten years: further away is a mistyped year.
    if p_publish_at is null or p_publish_at > now() + interval '10 years' then
      return jsonb_build_object('outcome', 'time_invalid');
    end if;
    -- Never published at once by mistake (FR7.3).
    if p_publish_at <= now() then
      return jsonb_build_object('outcome', 'time_passed');
    end if;
  end if;

  if p_action = 'reschedule' then
    update public.articles set published_at = p_publish_at where id = p_id;
    insert into editorial.article_events (article_id, action, actor, publish_at, content)
    values (p_id, 'scheduled', v_editor, p_publish_at, editorial.published_copy(p));
  else
    v_problems := editorial.publish_problems(w);
    if v_problems <> '[]' then
      return jsonb_build_object('outcome', 'problems', 'problems', v_problems);
    end if;
    v_at := case p_action when 'publish' then now() when 'schedule' then p_publish_at else p.published_at end;
    perform editorial.release(w, v_at);
    select * into p from public.articles where id = p_id;
    insert into editorial.article_events (article_id, action, actor, publish_at, content)
    values (
      p_id,
      case when p_action = 'publish' then 'published'
        when v_state = 'published' then 'changes_published'
        else 'scheduled' end,
      v_editor, v_at, editorial.published_copy(p)
    );
  end if;

  update editorial.articles set
    revision = revision + 1,
    first_published_at = case when p_action = 'publish' then coalesce(first_published_at, now()) else first_published_at end
  where id = p_id;
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

-- As before. An article that publishes an analysis also goes back to the version that is public.
-- Links are not a part of the text, so they stay as they are.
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
    analysis_version = case when analysis_id is not null then editorial.public_analysis_version(p) end,
    revision = revision + 1,
    saved_by = v_editor,
    saved_at = now()
  where id = p_id;
  insert into editorial.article_events (article_id, action, actor) values (p_id, 'changes_discarded', v_editor);
  return jsonb_build_object('outcome', 'done', 'article', editorial.article_json(p_id));
end;
$$;

-- As before. An article that publishes an analysis is about that analysis and no other, so its links
-- cannot be changed (review FR4.3).
create or replace function public.editorial_link_analysis(p_article uuid, p_analysis uuid, p_linked boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
begin
  if p_linked is null then
    raise exception 'Say whether the analysis is to be linked.' using errcode = '22004';
  end if;
  if not exists (select 1 from editorial.articles where id = p_article)
    or not exists (select 1 from editorial.analyses where id = p_analysis) then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if exists (select 1 from editorial.articles where id = p_article and analysis_id is not null) then
    return jsonb_build_object('outcome', 'origin_protected');
  end if;
  if p_linked then
    insert into editorial.article_analyses (article_id, analysis_id, linked_by)
    values (p_article, p_analysis, v_editor)
    on conflict (article_id, analysis_id) where removed_at is null do nothing;
  else
    update editorial.article_analyses set removed_by = v_editor, removed_at = now()
    where article_id = p_article and analysis_id = p_analysis and removed_at is null;
  end if;
  return jsonb_build_object('outcome', 'done', 'analyses', editorial.article_analyses_json(p_article));
end;
$$;

-- Searching ----------------------------------------------------------------------------------------------

-- As before, and an external analysis is found by the name of its source, which is its author
-- (review FR5.5).
create or replace function public.search_articles(
  p_query text,
  p_language text default null,
  p_topic text default null,
  p_format text default null,
  p_coverage text default null,
  p_section text default null,
  p_limit integer default 9,
  p_offset integer default 0
)
returns table (ids uuid[], total bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with words as materialized (
    select
      to_tsquery('pg_catalog.simple', word || ':*') as as_written,
      to_tsquery('pg_catalog.simple', word || ':*') || to_tsquery('pg_catalog.swedish', word || ':*') as swedish,
      to_tsquery('pg_catalog.simple', word || ':*') || to_tsquery('pg_catalog.english', word || ':*') as english
    from (
      select distinct lower(word) as word
      from string_to_table(public.search_words(left(p_query, 100)), ' ') as word
      where word <> ''
    ) as distinct_words
  ),
  authors as materialized (
    select id, to_tsvector('pg_catalog.simple', public.search_words(name)) as name
    from public.contributors
  ),
  hits as materialized (
    select a.id, a.published_at, a.language, a.search_vector, author.name as author
    from public.articles a
    left join authors contributor on contributor.id = a.contributor_id
    cross join lateral (
      select coalesce(
        contributor.name,
        to_tsvector('pg_catalog.simple', public.search_words(coalesce(a.provenance #>> '{analysis,source}', '')))
      ) as name
    ) as author
    where a.status = 'published'
      and (p_language is null or a.language = p_language)
      and (p_topic is null or a.topic = p_topic)
      and (p_format is null or a.format = p_format)
      and (p_coverage is null or a.coverage_area = p_coverage)
      and (p_section is null or a.sections @> array[p_section])
      -- A text without any word has no hits (FR2.10).
      and exists (select 1 from words)
      and not exists (
        select 1
        from words w
        where not (
          a.search_vector @@ case a.language when 'sv' then w.swedish else w.english end
          or author.name @@ w.as_written
        )
      )
  ),
  page as (
    select hits.id, hits.published_at, rank.score
    from hits
    cross join lateral (
      select
        ts_filter(hits.search_vector, '{a}') as headline,
        ts_filter(hits.search_vector, '{b}') as standfirst,
        ts_filter(hits.search_vector, '{c}') as topic,
        ts_filter(hits.search_vector, '{d}') as body
    ) as field
    cross join lateral (
      select
        16 * bool_or(field.headline @@ w.query)::integer
          + 8 * bool_or(field.standfirst @@ w.query)::integer
          + 4 * bool_or(field.topic @@ w.query)::integer
          + 2 * bool_or(hits.author @@ w.as_written)::integer
          + bool_or(field.body @@ w.query)::integer as score
      from (
        select as_written, case hits.language when 'sv' then swedish else english end as query
        from words
      ) as w
    ) as rank
    order by score desc, published_at desc, id
    limit least(greatest(coalesce(p_limit, 9), 1), 24)
    offset least(greatest(coalesce(p_offset, 0), 0), 10000)
  )
  select
    coalesce((select array_agg(id order by score desc, published_at desc, id) from page), '{}'),
    (select count(*) from hits);
$$;

comment on function public.editorial_analysis(uuid) is 'Editor tool: one analysis with its text, evidence, corrections, decisions, marks and articles (FR5, FR6.2, review FR2.2).';
comment on function public.editorial_decide(uuid, text, text, text) is 'Editor tool: records a decision on one version of an analysis (review FR1).';
comment on function public.editorial_mark_reference(uuid, text, boolean) is 'Editor tool: marks an address in an analysis as unavailable, or removes the mark (review FR3.4).';
comment on function public.editorial_prepare_analysis(uuid, text, text, uuid, text) is 'Editor tool: makes the article that publishes a selected analysis unchanged (review FR4). Nothing becomes public.';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name. is_editor keeps its own grant to signed-in users.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.editorial_decide(uuid, text, text, text),
  public.editorial_mark_reference(uuid, text, boolean),
  public.editorial_prepare_analysis(uuid, text, text, uuid, text)
from public, anon;

grant execute on function
  public.editorial_decide(uuid, text, text, text),
  public.editorial_mark_reference(uuid, text, boolean),
  public.editorial_prepare_analysis(uuid, text, text, uuid, text)
to authenticated;
