-- Connecting an article with its translation (US-0103). Ids such as "translations FR1.1" are those of
-- this work's requirements.
--
-- How it fits together:
--   * The link stands beside the text, in editorial.article_translations, and not in the article. Saving,
--     publishing, archiving and earlier versions therefore leave it alone (translations FR5.1), and a
--     change to it reaches readers at once (translations FR1.5).
--   * One of the two is always the original. The mark says how the translation was made. An editor
--     vouches for it, also for the author's approval (translations FR2.1, FR2.2).
--   * The two always have different languages: the language of a linked article is locked by a trigger
--     (translations FR1.6).
--   * When a linked article is deleted permanently, the link goes with it, through its keys. So
--     editorial_delete needs no change (translations FR5.2).
--
-- How it is kept safe (translations NFR1): as before. The table is in the closed schema `editorial`, with
-- row security and no policies, and the new public.editorial_* first check that the caller is an editor.
-- Readers get public.article_translations, which runs with the owner's rights and therefore checks by
-- itself that every article it mentions is public right now.
--
-- No row is changed, and search_articles keeps its signature, so the site, the tool and the functions
-- that are live before the release keep working (translations NFR4).

-- Table --------------------------------------------------------------------------------

create table editorial.article_translations (
  -- An article is in one link at most: the keys stop it from being two translations or two originals,
  -- and editorial_set_translation from being one of each.
  translation_id uuid primary key references editorial.articles (id) on delete cascade,
  original_id uuid not null unique references editorial.articles (id) on delete cascade,
  mark text not null
    constraint article_translations_mark_check check (mark in ('machine', 'reviewed', 'author_approved')),
  marked_by uuid not null references editorial.editors (user_id),
  marked_at timestamptz not null default now(),
  -- Fingerprints of the two texts when the mark was set. Only used to see that a text has changed since.
  translation_text text not null,
  original_text text not null,
  constraint article_translations_two_articles check (translation_id <> original_id)
);

comment on table editorial.article_translations is 'Which article is a translation of which, how the translation was made, and who said so (translations FR1.1, FR2.1, FR2.2).';

alter table editorial.article_translations enable row level security;

-- Helpers ---------------------------------------------------------------------------------

-- A fingerprint of what a translation is a translation of: headline, standfirst and body
-- (translations FR2.3).
create function editorial.text_fingerprint(p_working editorial.articles)
returns text
language sql
stable
set search_path = ''
as $$
  select md5(jsonb_build_array(p_working.headline, p_working.standfirst, p_working.body)::text);
$$;

-- The language of an article, or null when it has none yet, or when the version that is published or
-- scheduled has another one. "Discard changes" could otherwise bring that one back, and give both sides
-- of a link the same language (translations FR1.2).
create function editorial.settled_language(p_working editorial.articles, p_public public.articles)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when editorial.state_of(p_public) = 'draft' or p_public.language = p_working.language then p_working.language
  end;
$$;

-- The language of a linked article cannot be changed, whatever writes it (translations FR1.6).
create function editorial.refuse_linked_language()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from editorial.article_translations t where new.id in (t.translation_id, t.original_id)) then
    raise exception 'This article is linked to its other language version. Remove the link to change the language.'
      using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger articles_linked_language_guard
  before update on editorial.articles
  for each row
  when (new.language is distinct from old.language)
  execute function editorial.refuse_linked_language();

-- What the tool calls -----------------------------------------------------------------------------

-- The link of one article, seen from it (translations FR1.3, FR2.2, FR2.3), or the articles that it can
-- be a translation of (translations FR1.2). Outcomes:
--   done       with "translation", or null when there is no link, and then "originals"
--   not_found  there is no such article
create function public.editorial_translation(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  w editorial.articles;
  v_public public.articles;
  v_translation jsonb;
  v_originals jsonb := '[]';
begin
  perform editorial.require_editor();
  select * into w from editorial.articles where id = p_id;
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;

  select jsonb_build_object(
    'role', case when t.translation_id = p_id then 'translation' else 'original' end,
    'other', jsonb_build_object(
      'id', other.id,
      'headline', other.headline,
      'language', other.language,
      'state', editorial.state_of(other_public),
      'archived', other.archived_at is not null
    ),
    'mark', t.mark,
    'marked_by', e.name,
    'marked_at', t.marked_at,
    'translation_changed', editorial.text_fingerprint(translation) <> t.translation_text,
    'original_changed', editorial.text_fingerprint(original) <> t.original_text
  )
  into v_translation
  from editorial.article_translations t
  join editorial.articles translation on translation.id = t.translation_id
  join editorial.articles original on original.id = t.original_id
  join editorial.articles other
    on other.id = case when t.translation_id = p_id then t.original_id else t.translation_id end
  left join public.articles other_public on other_public.id = other.id
  join editorial.editors e on e.user_id = t.marked_by
  where p_id in (t.translation_id, t.original_id);

  if v_translation is null and w.archived_at is null and w.origin <> 'external_analysis' then
    select * into v_public from public.articles where id = p_id;
    select coalesce(
      jsonb_agg(
        jsonb_build_object('id', o.id, 'headline', o.headline, 'state', editorial.state_of(o_public))
        order by o.headline, o.id
      ),
      '[]')
    into v_originals
    from editorial.articles o
    left join public.articles o_public on o_public.id = o.id
    where editorial.settled_language(o, o_public) <> editorial.settled_language(w, v_public)
      and o.archived_at is null
      and o.origin <> 'external_analysis'
      and not exists (
        select 1 from editorial.article_translations t where o.id in (t.translation_id, t.original_id)
      );
  end if;
  return jsonb_build_object('outcome', 'done', 'translation', v_translation, 'originals', v_originals);
end;
$$;

-- Says that an article is a translation of another, and how it was made, or sets the mark again on a link
-- that is there already (translations FR1.1, FR2.1). Neither article is changed. Outcomes:
--   done              with the link as editorial_translation gives it
--   not_found         one of the articles does not exist
--   archived          the article is archived, or the original of a new link is
--   origin_protected  one of them is an external analysis, which has a link of its own (languages FR1.1)
--   already_linked    one of them is in another link
--   same_language     they are not in different languages, also when only a published version says so
create function public.editorial_set_translation(p_article uuid, p_original uuid, p_mark text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_editor uuid := editorial.require_editor();
  w editorial.articles;
  o editorial.articles;
  w_public public.articles;
  o_public public.articles;
begin
  -- Always in the same order, so that two editors at once wait for each other instead of locking up.
  -- Every change of an article's language or archive mark takes the same lock.
  perform 1 from editorial.articles where id in (p_article, p_original) order by id for update;
  select * into w from editorial.articles where id = p_article;
  select * into o from editorial.articles where id = p_original;
  if w.id is null or o.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if p_mark is null or p_mark not in ('machine', 'reviewed', 'author_approved') then
    raise exception 'Say how the translation was made.' using errcode = '22023';
  end if;
  if w.archived_at is not null then
    return jsonb_build_object('outcome', 'archived');
  end if;

  if not exists (
    select 1 from editorial.article_translations where translation_id = p_article and original_id = p_original
  ) then
    if o.archived_at is not null then
      return jsonb_build_object('outcome', 'archived');
    end if;
    if 'external_analysis' in (w.origin, o.origin) then
      return jsonb_build_object('outcome', 'origin_protected');
    end if;
    if exists (
      select 1 from editorial.article_translations
      where translation_id in (p_article, p_original) or original_id in (p_article, p_original)
    ) then
      return jsonb_build_object('outcome', 'already_linked');
    end if;
    select * into w_public from public.articles where id = p_article;
    select * into o_public from public.articles where id = p_original;
    if (editorial.settled_language(w, w_public) <> editorial.settled_language(o, o_public)) is not true then
      return jsonb_build_object('outcome', 'same_language');
    end if;
  end if;

  insert into editorial.article_translations (
    translation_id, original_id, mark, marked_by, translation_text, original_text
  )
  values (
    p_article, p_original, p_mark, v_editor, editorial.text_fingerprint(w), editorial.text_fingerprint(o)
  )
  on conflict (translation_id) do update set
    mark = excluded.mark,
    marked_by = excluded.marked_by,
    marked_at = excluded.marked_at,
    translation_text = excluded.translation_text,
    original_text = excluded.original_text;
  return public.editorial_translation(p_article);
end;
$$;

-- Removes the link of an article, from either side (translations FR1.4). Neither article is changed.
-- Outcomes:
--   done       with what editorial_translation gives, also when there was no link
--   not_found  there is no such article
--   archived   this article is archived. The link can be removed from the other one.
create function public.editorial_remove_translation(p_article uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  w editorial.articles;
begin
  perform editorial.require_editor();
  select * into w from editorial.articles where id = p_article for update;
  if w.id is null then
    return jsonb_build_object('outcome', 'not_found');
  end if;
  if w.archived_at is not null then
    return jsonb_build_object('outcome', 'archived');
  end if;
  delete from editorial.article_translations where p_article in (translation_id, original_id);
  return public.editorial_translation(p_article);
end;
$$;

-- What readers get ------------------------------------------------------------------------------------

-- The links of the articles asked for, or of every article, as readers may know them (translations FR3.1
-- to FR3.3). It runs with the owner's rights, so the checks here are the only guard (translations NFR1):
-- every article it mentions is public right now. "mark" is null for the original.
--   * A translation whose original is not public gives a row with its mark and nothing about the original.
--   * An original whose translation is not public gives no row at all.
create function public.article_translations(p_ids uuid[] default null)
returns table (
  article_id uuid,
  mark text,
  other_id uuid,
  other_slug text,
  other_headline text,
  other_language text
)
language sql
stable
security definer
set search_path = ''
as $$
  select side.article_id, side.mark, other.id, other.slug, other.headline, other.language
  from editorial.article_translations t
  cross join lateral (
    values (t.translation_id, t.original_id, t.mark), (t.original_id, t.translation_id, null)
  ) as side (article_id, other_id, mark)
  join public.articles this
    on this.id = side.article_id and this.status = 'published' and this.published_at <= now()
  left join public.articles other
    on other.id = side.other_id and other.status = 'published' and other.published_at <= now()
  where (p_ids is null or side.article_id = any (p_ids))
    and (side.mark is not null or other.id is not null);
$$;

-- As before (20261218090000_analysis_review.sql), and two language versions that are both hits are one:
-- the one that matches best, or the original when they are equal (translations FR4.1). It is done before
-- the hits are counted and paged, so that the total and "show more" agree (translations FR4.4). With a
-- language filter only one of them is a hit, so nothing is taken away (translations FR4.3).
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
  scored as materialized (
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
  ),
  -- Without the hits whose other language version is a better one.
  kept as materialized (
    select scored.id, scored.published_at, scored.score
    from scored
    where not exists (
      select 1
      from public.article_translations() as link
      join scored as other on other.id = link.other_id
      where link.article_id = scored.id
        and (other.score > scored.score or (other.score = scored.score and link.mark is not null))
    )
  ),
  page as (
    select kept.id, kept.published_at, kept.score
    from kept
    order by score desc, published_at desc, id
    limit least(greatest(coalesce(p_limit, 9), 1), 24)
    offset least(greatest(coalesce(p_offset, 0), 0), 10000)
  )
  select
    coalesce((select array_agg(id order by score desc, published_at desc, id) from page), '{}'),
    (select count(*) from kept);
$$;

comment on function editorial.text_fingerprint(editorial.articles) is 'A fingerprint of an article''s headline, standfirst and body, to see whether they have changed (translations FR2.3).';
comment on function editorial.settled_language(editorial.articles, public.articles) is 'The language of an article, or null when it has none or readers have another one (translations FR1.2).';
comment on function editorial.refuse_linked_language() is 'Refuses changing the language of an article that is linked to its other language version (translations FR1.6).';
comment on function public.editorial_translation(uuid) is 'Editor tool: the link between an article and its other language version, or the articles that it can be a translation of (translations FR1.2, FR1.3).';
comment on function public.editorial_set_translation(uuid, uuid, text) is 'Editor tool: links a translation to its original with a mark, or sets the mark again (translations FR1.1, FR2.1).';
comment on function public.editorial_remove_translation(uuid) is 'Editor tool: removes the link between two language versions, from either of them (translations FR1.4).';
comment on function public.article_translations(uuid[]) is 'For readers: the other language version of published articles, and how a translation was made. Only mentions articles that are public right now (translations FR3.1 to FR3.3).';

-- Who may call what ------------------------------------------------------------------------------------------

-- Postgres lets everybody run a new function, and Supabase also grants new functions in `public` to
-- its roles by name.
revoke execute on all functions in schema editorial from public;

revoke execute on function
  public.editorial_translation(uuid),
  public.editorial_set_translation(uuid, uuid, text),
  public.editorial_remove_translation(uuid)
from public, anon;

grant execute on function
  public.editorial_translation(uuid),
  public.editorial_set_translation(uuid, uuid, text),
  public.editorial_remove_translation(uuid)
to authenticated;

-- Readers run it through the function `articles`, and through search_articles, which runs with their rights.
revoke execute on function public.article_translations(uuid[]) from public;
grant execute on function public.article_translations(uuid[]) to anon, authenticated;
