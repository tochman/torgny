-- Implement the Torgny design: content model (FR2.1–FR2.7, FR3.2, FR9.1, NFR6).
-- Adds contributors and ads, and gives articles a format, sections, a coverage
-- area, a contributor, an optional opposing-view pair and image alt text/credit.
-- Everything stays read-only for the public: RLS select policies only.

-- Contributors -------------------------------------------------------------

create table public.contributors (
  id uuid primary key default gen_random_uuid(),
  -- Stable profile address: /skribenter/<slug> (FR2.4).
  slug text not null unique
    constraint contributors_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  role text not null,
  bio text not null,
  portrait_url text,
  portrait_alt text,
  topics text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.contributors is 'Writers and desks that articles link to (FR2.4). Public profiles: readable by everyone.';

create trigger contributors_set_updated_at
  before update on public.contributors
  for each row
  execute function public.set_updated_at();

alter table public.contributors enable row level security;

create policy contributors_public_read
  on public.contributors
  for select
  to anon, authenticated
  using (true);

grant select on public.contributors to anon, authenticated;

-- Every existing article is editorial, so it links to the editorial desk.
insert into public.contributors (slug, name, role, bio, topics)
values (
  'torgnys-redaktion',
  'Torgnys redaktion',
  'Redaktionen',
  'Torgnys redaktion skriver ledare och samlar perspektiv på politik, idéer och Europa.',
  '{}'
)
on conflict (slug) do nothing;

-- Articles: new columns ------------------------------------------------------

alter table public.articles
  add column format text not null default 'editorial'
    constraint articles_format_check
      check (format in ('analysis', 'notice', 'eu_monitor', 'big_question', 'opposing_view', 'editorial')),
  add column sections text[] not null default '{}'
    constraint articles_sections_check
      check (sections <@ array['politik', 'eu', 'analys', 'debatt', 'ideer']::text[]),
  add column coverage_area text
    constraint articles_coverage_area_check
      check (coverage_area in ('europa', 'sverige', 'varlden')),
  add column contributor_id uuid references public.contributors (id),
  add column paired_article_id uuid references public.articles (id) on delete set null,
  add column lead_image_alt text,
  add column lead_image_credit text,
  -- Word count for the reading time shown on cards (FR7.2), without sending bodies to lists.
  add column body_word_count integer
    generated always as (coalesce(array_length(regexp_split_to_array(btrim(body), '\s+'), 1), 0)) stored;

comment on column public.articles.format is 'Content format (FR2.1); drives the homepage slots and the content label.';
comment on column public.articles.sections is 'Section tags (FR2.2): politik, eu, analys, debatt, ideer. At least one when published.';
comment on column public.articles.paired_article_id is 'The other side of an opposing-view pair (FR2.5).';

-- Backfill existing rows (no author is lost: they all belonged to the editorial desk).
update public.articles
set
  contributor_id = (select id from public.contributors where slug = 'torgnys-redaktion'),
  format = 'editorial',
  sections = case when topic = 'Europa' then array['politik', 'eu'] else array['politik'] end,
  coverage_area = case when topic = 'Europa' then 'europa' else coverage_area end;

alter table public.articles
  alter column contributor_id set not null,
  add constraint articles_published_requires_section
    check (status <> 'published' or cardinality(sections) >= 1),
  add constraint articles_pair_only_for_opposing_view
    check (paired_article_id is null or (format = 'opposing_view' and paired_article_id <> id));

-- The author now comes from the linked contributor (FR2.4). Expand, then contract:
-- author_name stays (optional, no longer written) so the previous `articles` function keeps
-- working until the new one is deployed. A later migration drops it once the new function is live.
alter table public.articles alter column author_name drop not null;
comment on column public.articles.author_name is 'Deprecated: replaced by contributor_id (FR2.4). Kept until the new articles function is live; dropped by a later migration.';

-- Indexes for the function's queries (NFR4).
create index articles_sections_idx on public.articles using gin (sections);
create index articles_format_published_idx on public.articles (format, published_at desc)
  where status = 'published';
create index articles_contributor_published_idx on public.articles (contributor_id, published_at desc)
  where status = 'published';
create index articles_paired_article_idx on public.articles (paired_article_id)
  where paired_article_id is not null;

-- Ads (content only: no serving, targeting or tracking) -------------------------

create table public.ads (
  id uuid primary key default gen_random_uuid(),
  sponsor_name text not null,
  headline text not null,
  body text,
  image_url text,
  image_alt text,
  link_url text not null
    constraint ads_link_url_https check (link_url ~ '^https://'),
  status text not null default 'draft'
    constraint ads_status_check check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ads_published_requires_date
    check (status <> 'published' or published_at is not null)
);

comment on table public.ads is 'Advertisements entered as content (FR2.6). Always shown with the ANNONS label.';

create index ads_published_at_idx on public.ads (published_at desc) where status = 'published';

create trigger ads_set_updated_at
  before update on public.ads
  for each row
  execute function public.set_updated_at();

alter table public.ads enable row level security;

create policy ads_public_read
  on public.ads
  for select
  to anon, authenticated
  using (status = 'published');

grant select on public.ads to anon, authenticated;
