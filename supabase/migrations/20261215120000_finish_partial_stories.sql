-- Finish the partly live stories: five more formats (FR2.1, US-0105), a language on
-- contributors (FR4.1, US-0205), placement and period on ads (FR5, US-0901), and the
-- values the section filters can offer (FR3.4, US-0501).
-- Only adds or widens, so the live site and the live `articles` function keep working (NFR3).

-- Articles: five more formats --------------------------------------------------

-- Keep the list in step with FORMATS in src/domain/article.ts and
-- supabase/functions/_shared/articleHandler.ts (checked in src/domain/article.test.ts).
alter table public.articles
  drop constraint articles_format_check,
  add constraint articles_format_check
    check (format in (
      'analysis', 'notice', 'eu_monitor', 'big_question', 'opposing_view', 'editorial',
      'daily_briefing', 'explainer', 'interview', 'column', 'series'
    ));

-- Contributors: the language of the profile text --------------------------------

-- The default also sets every existing contributor to Swedish, the language of their text today.
alter table public.contributors
  add column language text not null default 'sv'
    constraint contributors_language_check check (language in ('sv', 'en'));

comment on column public.contributors.language is 'Language of role, bio and topics (FR4.1): sv or en.';

-- Ads: placement and active period -----------------------------------------------

alter table public.ads
  add column placement text not null default 'homepage'
    constraint ads_placement_check check (placement in ('homepage')),
  add column starts_at timestamptz not null default now(),
  add column ends_at timestamptz;

-- Ads that already run keep running: they started when they were published (FR5.5).
update public.ads set starts_at = coalesce(published_at, created_at);

alter table public.ads
  add constraint ads_period_check check (ends_at is null or ends_at > starts_at);

comment on column public.ads.placement is 'Where the ad may be shown (FR5.1). One placement today: homepage.';
comment on column public.ads.starts_at is 'The ad is public from this moment, inclusive (FR5.2).';
comment on column public.ads.ends_at is 'The ad is public until this moment, exclusive (FR5.2). Empty: until it is unpublished.';

-- The public can read an ad only during its period (FR5.3, NFR4).
alter policy ads_public_read
  on public.ads
  using (
    status = 'published'
    and starts_at <= now()
    and (ends_at is null or now() < ends_at)
  );

-- Filter options -------------------------------------------------------------------

-- Distinct values of the published articles on one page (a section or a coverage area).
-- Done in the database because reading the values through the API stops at its row limit.
create function public.article_filter_options(
  p_section text default null,
  p_coverage text default null
)
returns table (formats text[], coverage_areas text[], topics text[], languages text[])
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce(array_agg(distinct a.format), '{}'),
    coalesce(array_agg(distinct a.coverage_area) filter (where a.coverage_area is not null), '{}'),
    coalesce(array_agg(distinct a.topic) filter (where btrim(a.topic) <> ''), '{}'),
    coalesce(array_agg(distinct a.language), '{}')
  from public.articles a
  where a.status = 'published'
    and (p_section is null or a.sections @> array[p_section])
    and (p_coverage is null or a.coverage_area = p_coverage);
$$;

comment on function public.article_filter_options(text, text) is 'Values the section filters can offer (FR3.4). Row security applies: published articles only.';

revoke execute on function public.article_filter_options(text, text) from public;
grant execute on function public.article_filter_options(text, text) to anon, authenticated;
