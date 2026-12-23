-- Reading in the language one prefers (US-0104). Ids such as "reader language FR2.1" are those of this
-- work's requirements.
--
-- Two published language versions of an article are one article to a reader: the one in the reader's
-- language. It is done here, before the articles are counted and paged, so that totals and "show more" are
-- right (reader language FR2.5).
--
-- How it is kept safe (reader language NFR2): the new functions run with the caller's rights, so row
-- security hides what is not public from them too. A version that readers cannot see never hides one that
-- they can.
--
-- No row is changed. search_articles gets one more parameter, last and with a default, so the function
-- `articles` that is live before the release keeps working (reader language NFR4).

-- Which articles are each other's language versions, both ways: a translation and its original (US-0103),
-- and the same external analysis in two languages (US-0705). Of the articles asked for, or of every one.
create function public.language_versions(p_ids uuid[] default null)
returns table (article_id uuid, other_id uuid)
language sql
stable
security invoker
set search_path = ''
as $$
  select link.article_id, link.other_id
  from public.article_translations(p_ids) as link
  where link.other_id is not null
  union all
  select this.id, other.id
  from public.articles this
  join public.articles other
    on other.provenance #>> '{analysis,id}' = this.provenance #>> '{analysis,id}'
    and other.language <> this.language
  where this.status = 'published'
    and other.status = 'published'
    and (p_ids is null or this.id = any (p_ids));
$$;

-- The published articles that match every filter given, without those that also match in the reader's
-- language. An article that only matches in the other language stays (reader language FR2.2, FR2.3).
-- The caller sorts, counts and pages them.
create function public.articles_for_reader(
  p_reader_language text,
  p_section text default null,
  p_coverage text default null,
  p_format text default null,
  p_topic text default null,
  p_contributors uuid[] default null,
  p_origin text default null,
  p_exclude_origin text default null
)
returns setof public.articles
language sql
stable
security invoker
set search_path = ''
as $$
  with matching as materialized (
    select a.id, a.language
    from public.articles a
    where a.status = 'published'
      and (p_section is null or a.sections @> array[p_section])
      and (p_coverage is null or a.coverage_area = p_coverage)
      and (p_format is null or a.format = p_format)
      and (p_topic is null or a.topic = p_topic)
      and (p_contributors is null or a.contributor_id = any (p_contributors))
      and (p_origin is null or a.origin = p_origin)
      and (p_exclude_origin is null or a.origin <> p_exclude_origin)
  )
  select a.*
  from public.articles a
  join matching on matching.id = a.id
  where not exists (
    select 1
    from public.language_versions() as version
    join matching as other on other.id = version.other_id
    where version.article_id = matching.id
      and matching.language <> p_reader_language
      and other.language = p_reader_language
  );
$$;

-- As before (20261226090000_article_translations.sql), and with a reader's language, two linked versions
-- that are both hits are the one in that language (reader language FR5.1). Without it, the better match is
-- kept, or the original when they are equal. Dropped first: with both forms, a call with the old arguments
-- would fit either of them.
drop function public.search_articles(text, text, text, text, text, text, integer, integer);

create function public.search_articles(
  p_query text,
  p_language text default null,
  p_topic text default null,
  p_format text default null,
  p_coverage text default null,
  p_section text default null,
  p_limit integer default 9,
  p_offset integer default 0,
  p_reader_language text default null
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
    select hits.id, hits.published_at, hits.language, rank.score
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
  -- Without the hits whose other language version is the one to show.
  kept as materialized (
    select scored.id, scored.published_at, scored.score
    from scored
    where not exists (
      select 1
      from public.article_translations() as link
      join scored as other on other.id = link.other_id
      where link.article_id = scored.id
        and case
          when p_reader_language is null
            then other.score > scored.score or (other.score = scored.score and link.mark is not null)
          else scored.language <> p_reader_language and other.language = p_reader_language
        end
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

comment on function public.language_versions(uuid[]) is 'For readers: which published articles are language versions of each other, both ways (reader language FR2.1). Row security applies.';
comment on function public.articles_for_reader(text, text, text, text, text, uuid[], text, text) is 'For readers: the published articles that match the filters, with two language versions as one, in the reader''s language (reader language FR2.1 to FR2.5). Row security applies.';
comment on function public.search_articles(text, text, text, text, text, text, integer, integer, text) is 'One page of article ids in rank order and the number of hits (FR2.2, FR2.6, FR2.8), with two linked language versions as one hit (reader language FR5.1). Row security applies: published articles only (FR2.11, NFR4).';

-- Postgres lets everybody run a new function.
revoke execute on function
  public.language_versions(uuid[]),
  public.articles_for_reader(text, text, text, text, text, uuid[], text, text),
  public.search_articles(text, text, text, text, text, text, integer, integer, text)
from public;

grant execute on function
  public.language_versions(uuid[]),
  public.articles_for_reader(text, text, text, text, text, uuid[], text, text),
  public.search_articles(text, text, text, text, text, text, integer, integer, text)
to anon, authenticated;
