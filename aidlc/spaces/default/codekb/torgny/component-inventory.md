# Component Inventory

## Application shell

- **Location**: `src/main.tsx`, `src/app/`
- **Does**: routes, skip link, header with sections and search link, menu with focus handling, footer with links to About and Contact, language switch, and the contact address
- **Uses**: Pages, Interface language, Shared components

## Pages

- **Location**: `src/pages/`
- **Does**: one component per kind of page: home, article, section, search, contributor, contributors, about and not found. Each data page handles loading, error, empty and ready, and every page sets its metadata.
- **Uses**: Resource layer, Shared components, Document metadata hook, Interface language

## Shared components

- **Location**: `src/components/`, `src/components/home/`
- **Does**:
  - Reading: `ArticleView`, `ArticleMeta`, `ArticleLabels`, `RelatedContent`
  - Lists: `ArticleCard`, `ArticleFeedList`, `ArticleFilters`, `FormatFilter`, `SelectFilter`, `LoadMore`, `ContributorLink`
  - Search: `SearchForm`, the only form with a text field
  - Homepage: `LeadStory`, `BigQuestionCard`, `OpposingViewsCard`, `NewsCard`, `ContributorCard`, `AdCard`
  - Feedback: `Skeleton`, `StatusMessage`, `EmptyState`
  - Basics: `ContentLabel`, `TreatedImage`
- **Uses**: Domain module, Interface language, Image treatment and motion helpers. `RelatedContent` also uses the Resource layer.

## Domain module

- **Location**: `src/domain/`
- **Does**: content types, allowed values, validating mappers, reading time, search text cleaning, article body parser. The body supports subheadings, pull quotes and figures.
- **Uses**: nothing

## Resource layer

- **Location**: `src/resources/`
- **Does**: calls the function, maps answers and errors. Hooks: `useArticle`, `useHome`, `useRelated`, `useContributor`, `useContributors`, `useContributorSearch`, `useFilterOptions`, and `useArticleFeed` with pages of nine. All of them only read; there is no cache and no hook for saving.
- **Uses**: Domain module, Articles edge function over HTTP

## Interface language

- **Location**: `src/i18n/`
- **Does**: Swedish and English texts, the current choice, dates in Swedish time, and an announcement for screen readers when the language changes. Stores `torgny.interfaceLanguage` on the device; Swedish is the default. A test asserts that nothing else is stored.
- **Uses**: nothing

## Image treatment and motion helpers

- **Location**: `src/lib/`
- **Does**: detects images already in Torgny's style, draws the treatment for the rest, and provides motion classes that respect reduced motion
- **Uses**: nothing

## Document metadata hook

- **Location**: `src/hooks/useDocumentMeta.ts`
- **Does**: sets title, description, canonical link, Open Graph tags and `noindex`, and restores them when the page is left
- **Uses**: nothing

## Page behaviour hooks

- **Location**: `src/hooks/useArticleFilters.ts`, `src/hooks/useNearScreen.ts`, `src/hooks/useScrollToNewPage.ts`
- **Does**: keeps filters in the address, waits until a part of the page is near the screen, and decides where a new page starts and gets focus
- **Uses**: Domain module

## Articles edge function

- **Location**: `supabase/functions/articles/`
- **Does**: HTTP, CORS, and the Supabase implementation of the repository. Uses the anon key and does not identify the caller.
- **Uses**: Article request handler, Database schema

## Article request handler

- **Location**: `supabase/functions/_shared/articleHandler.ts`
- **Does**: validates requests and builds every answer, including search, related content, filter options, homepage slots and opposing pairs
- **Uses**: nothing; storage is passed in

## Database schema

- **Location**: `supabase/migrations/`
- **Does**: tables `articles`, `contributors` and `ads`, their rules, indexes, read policies and `updated_at` triggers, and functions for filter options and search. Articles are indexed by date, section, format, contributor and pair; the search column has no index. There is no table for users, roles, versions or images.
- **Uses**: nothing

## Sample and seed content

- **Location**: `supabase/migrations/20261215090100_sample_content.sql`, `supabase/seed.sql`, `public/images/sample/`
- **Does**: fictional sample content that also runs in production, only adding what is missing; separate rows for local database tests, including one draft
- **Uses**: Database schema

## Test suites and stubs

- **Location**: `src/test/`, `*.test.ts(x)`, `supabase/tests/`, `cypress/`, `scripts/`
- **Does**: unit, component, browser and database tests, and the stand-in backends. The stand-ins are read-only and cover only the `articles` function.
- **Uses**: Article request handler

## Continuous integration and deployment

- **Location**: `.github/workflows/ci.yml`, `netlify.toml`, `lighthouserc.json`
- **Does**: four check jobs, then the production deploy from `main` and a smoke test. The deploy stops on a placeholder contact address.
- **Uses**: Test suites and stubs

## Uptime monitor

- **Location**: `.github/workflows/monitor.yml`
- **Does**: probes seven live pages and the function actions `home`, `list`, `related`, `search_contributors`, `filters` and `contributor` every 15 minutes, checks that the homepage renders a heading, and opens or closes a GitHub issue
- **Uses**: the live site and function

## Product and design documentation

- **Location**: `docs/`, `assets/design/`
- **Does**: epics and stories, open questions, design guidelines, legal findings about the responsible publisher
- **Uses**: nothing
