-- Reader discovery: searching articles and contributors (US-0502, FR2, NFR4).
-- Only adds, so the live site and the live `articles` function keep working (NFR6).

-- Words ----------------------------------------------------------------------------

-- What counts as a word, in one place, so that texts and search texts are split alike:
-- a run of letters and digits. Everything else becomes a space. That keeps symbols out of
-- the search syntax (FR2.10), and makes "och/eller", "EU:s" and "COVID-19" findable by
-- their parts, which the database's own parser does not.
create function public.search_words(p_text text)
returns text
language sql
immutable
parallel safe
security invoker
set search_path = ''
as $$
  select btrim(regexp_replace(normalize(coalesce(p_text, ''), nfc), '[^[:alnum:]]+', ' ', 'g'));
$$;

comment on function public.search_words(text) is 'The letters and digits of a text, as words with one space between. articles.search_vector depends on it: a change here needs the column to be built again.';

-- The search index of an article ------------------------------------------------------

-- Each field is indexed twice: as written ("energi" finds "energipolitik") and in its base
-- form for the article's language ("elpriser" finds "elpriset") (FR2.4). The weights say
-- which field a word stands in: A headline, B standfirst, C topic, D body (FR2.2).
--
-- There is no index on the column yet: with a few hundred articles, reading them all is fast
-- enough (500 long articles took about 0.1 s for one word in a slow local test build). With
-- a few thousand, or when searches take more than 200 ms, add
--   create index articles_search_idx on public.articles using gin (search_vector);
-- and let search_articles narrow the articles down with it before it looks at author names.
alter table public.articles
  add column search_vector tsvector generated always as (
    setweight(to_tsvector('pg_catalog.simple'::regconfig, public.search_words(headline)), 'A')
    || setweight(to_tsvector(
      case language when 'sv' then 'pg_catalog.swedish'::regconfig else 'pg_catalog.english'::regconfig end,
      public.search_words(headline)), 'A')
    || setweight(to_tsvector('pg_catalog.simple'::regconfig, public.search_words(standfirst)), 'B')
    || setweight(to_tsvector(
      case language when 'sv' then 'pg_catalog.swedish'::regconfig else 'pg_catalog.english'::regconfig end,
      public.search_words(standfirst)), 'B')
    || setweight(to_tsvector('pg_catalog.simple'::regconfig, public.search_words(topic)), 'C')
    || setweight(to_tsvector(
      case language when 'sv' then 'pg_catalog.swedish'::regconfig else 'pg_catalog.english'::regconfig end,
      public.search_words(topic)), 'C')
    || setweight(to_tsvector('pg_catalog.simple'::regconfig, public.search_words(body)), 'D')
    || setweight(to_tsvector(
      case language when 'sv' then 'pg_catalog.swedish'::regconfig else 'pg_catalog.english'::regconfig end,
      public.search_words(body)), 'D')
  ) stored;

comment on column public.articles.search_vector is 'Search index (FR2.2, FR2.4), kept by the database. Weights: A headline, B standfirst, C topic, D body.';

-- Searching articles --------------------------------------------------------------------

-- One row: the ids of one page of hits in rank order, and the number of all hits.
-- Every word must match, in the article or in its author's name. A field that holds any of
-- the words gives its score once (headline 16, standfirst 8, topic 4, author 2, body 1), so
-- a more important field always outranks all the less important ones together (FR2.2).
create function public.search_articles(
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
    join authors author on author.id = a.contributor_id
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

comment on function public.search_articles(text, text, text, text, text, text, integer, integer) is 'One page of article ids in rank order and the number of hits (FR2.2, FR2.6, FR2.8). Row security applies: published articles only (FR2.11, NFR4).';

revoke execute on function public.search_articles(text, text, text, text, text, text, integer, integer) from public;
grant execute on function public.search_articles(text, text, text, text, text, text, integer, integer) to anon, authenticated;

-- Searching contributors ------------------------------------------------------------------

-- Ids of the contributors whose name, role or topics match every word: those with a word in
-- the name first, then by name (FR2.3). Role and topics also match in their base form.
create function public.search_contributors(p_query text, p_limit integer default 3)
returns uuid[]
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
  hits as (
    select c.id, c.name, matched.in_name
    from public.contributors c
    cross join lateral (
      select public.search_words(concat_ws(' ', c.role, array_to_string(c.topics, ' '))) as about
    ) as described
    cross join lateral (
      select
        to_tsvector('pg_catalog.simple', public.search_words(c.name)) as name,
        to_tsvector('pg_catalog.simple', described.about)
          || to_tsvector(
            case c.language when 'sv' then 'pg_catalog.swedish'::regconfig else 'pg_catalog.english'::regconfig end,
            described.about) as about
    ) as field
    cross join lateral (
      select
        bool_and(
          field.name @@ w.as_written
          or field.about @@ case c.language when 'sv' then w.swedish else w.english end
        ) as every_word,
        bool_or(field.name @@ w.as_written) as in_name
      from words w
    ) as matched
    where matched.every_word
    order by matched.in_name desc, c.name, c.id
    limit least(greatest(coalesce(p_limit, 3), 1), 24)
  )
  select coalesce(array_agg(id order by in_name desc, name, id), '{}') from hits;
$$;

comment on function public.search_contributors(text, integer) is 'Ids of matching contributors, name matches first (FR2.3). Reads public profiles only, never articles.';

revoke execute on function public.search_contributors(text, integer) from public;
grant execute on function public.search_contributors(text, integer) to anon, authenticated;

-- Both functions run as the caller, who then needs this one too. The service role needs it
-- to save articles.
revoke execute on function public.search_words(text) from public;
grant execute on function public.search_words(text) to anon, authenticated, service_role;
