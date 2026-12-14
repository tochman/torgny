-- US-0101 Read editorial articles: articles table (FR2.1), read access limited
-- to published rows for anonymous visitors (FR2.3).

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    constraint articles_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  language text not null
    constraint articles_language_check check (language in ('sv', 'en')),
  origin text not null default 'editorial'
    constraint articles_origin_check
      check (origin in ('editorial', 'contributor', 'external_analysis', 'sponsored')),
  status text not null default 'draft'
    constraint articles_status_check check (status in ('draft', 'published')),
  headline text not null,
  standfirst text,
  body text not null,
  author_name text not null,
  topic text,
  lead_image_url text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint articles_published_requires_date
    check (status <> 'published' or published_at is not null)
);

comment on table public.articles is 'Magazine articles. Only published rows are readable by anon/authenticated (RLS).';
comment on column public.articles.slug is 'Stable public URL segment: /articles/<slug>. Never changes on edit.';
comment on column public.articles.origin is 'Content origin label (FR1.3): editorial, contributor, external_analysis or sponsored.';

create index articles_published_at_idx on public.articles (published_at desc)
  where status = 'published';

-- Keep updated_at current on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger articles_set_updated_at
  before update on public.articles
  for each row
  execute function public.set_updated_at();

-- Row-level security: anonymous and signed-in readers see published rows only.
-- There are no insert/update/delete policies, so only the service role can write.
alter table public.articles enable row level security;

create policy articles_public_read
  on public.articles
  for select
  to anon, authenticated
  using (status = 'published');

grant select on public.articles to anon, authenticated;
