# Component Inventory

## Application shell

- **Location**: `src/main.tsx`, `src/app/`
- **Does**: routes, skip link, header with sections, menu with focus handling, footer, language switch. Header and menu hold the coming-soon controls for search, subscribe and account; the footer and menu show About as text, and the footer also Contact.
- **Uses**: Pages, Interface language, Shared components

## Pages

- **Location**: `src/pages/`
- **Does**: one component per address. Each handles loading, error, not found, empty and ready, and sets its metadata.
- **Uses**: Resource layer, Shared components, Document metadata hook, Interface language

## Shared components

- **Location**: `src/components/`, `src/components/home/`
- **Does**:
  - Reading: `ArticleView`, `ArticleMeta`, `ArticleLabels`
  - Lists: `ArticleCard`, `ArticleFeedList`, `FormatFilter`, `SelectFilter`, `LoadMore`
  - Homepage: `LeadStory`, `BigQuestionCard`, `OpposingViewsCard`, `NewsCard`, `ContributorCard`, `AdCard`
  - Feedback: `Skeleton`, `StatusMessage`, `EmptyState`
  - Basics: `ContentLabel`, `ComingSoonControl`, `TreatedImage`
- **Uses**: Domain module, Interface language, Image treatment and motion helpers

## Domain module

- **Location**: `src/domain/`
- **Does**: content types, allowed values, validating mappers, reading time, article body parser. The body supports subheadings, pull quotes and figures.
- **Uses**: nothing

## Resource layer

- **Location**: `src/resources/`
- **Does**: calls the function, maps answers and errors. Hooks: `useArticle`, `useHome`, `useContributor`, `useContributors`, `useFilterOptions`, and `useArticleFeed` with pages of nine.
- **Uses**: Domain module, Articles edge function over HTTP

## Interface language

- **Location**: `src/i18n/`
- **Does**: Swedish and English texts, the current choice, dates in Swedish time, and an announcement for screen readers when the language changes. Stores `torgny.interfaceLanguage` on the device; Swedish is the default.
- **Uses**: nothing

## Image treatment and motion helpers

- **Location**: `src/lib/`
- **Does**: detects images already in Torgny's style, draws the treatment for the rest, and provides motion classes that respect reduced motion
- **Uses**: nothing

## Document metadata hook

- **Location**: `src/hooks/useDocumentMeta.ts`
- **Does**: sets title, description, canonical link and Open Graph tags, and restores them when the page is left
- **Uses**: nothing

## Articles edge function

- **Location**: `supabase/functions/articles/`
- **Does**: HTTP, CORS, and the Supabase implementation of the repository
- **Uses**: Article request handler, Database schema

## Article request handler

- **Location**: `supabase/functions/_shared/articleHandler.ts`
- **Does**: validates requests and builds every answer, including filter options, homepage slots and opposing pairs
- **Uses**: nothing; storage is passed in

## Database schema

- **Location**: `supabase/migrations/`
- **Does**: tables `articles`, `contributors` and `ads`, their rules, indexes, read policies and `updated_at` triggers, and the function `article_filter_options`. Articles are indexed by date, section, format, contributor and pair; there is no text-search index.
- **Uses**: nothing

## Sample and seed content

- **Location**: `supabase/migrations/20261215090100_sample_content.sql`, `supabase/seed.sql`, `public/images/sample/`
- **Does**: fictional sample content that also runs in production, only adding what is missing; separate rows for local database tests
- **Uses**: Database schema

## Test suites and stubs

- **Location**: `src/test/`, `*.test.ts(x)`, `supabase/tests/`, `cypress/`, `scripts/`
- **Does**: unit, component, browser and database tests, and the stand-in backends
- **Uses**: Article request handler

## Continuous integration and deployment

- **Location**: `.github/workflows/ci.yml`, `netlify.toml`, `lighthouserc.json`
- **Does**: four check jobs, then the production deploy from `main` and a smoke test
- **Uses**: Test suites and stubs

## Uptime monitor

- **Location**: `.github/workflows/monitor.yml`
- **Does**: probes five live pages and the function actions `home`, `list`, `filters` and `contributor` every 15 minutes, checks that the homepage renders a heading, and opens or closes a GitHub issue
- **Uses**: the live site and function

## Product and design documentation

- **Location**: `docs/`, `assets/design/`
- **Does**: epics and stories, open questions, design guidelines, legal findings about the responsible publisher
- **Uses**: nothing
