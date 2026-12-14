# Component Inventory: torgny

This is the single inventory of components; other artifacts refer to these headings.

### App Shell
- **Location**: `src/app/App.tsx`, `src/app/Layout.tsx`, `src/main.tsx`, `index.html`
- **Responsibility**: `BrowserRouter` + `AppRoutes` (`/`, `articles/:slug`, `*`); `Layout` renders skip link (`#main`), dark `header.site-header` with the wordmark link "Torgny – till startsidan", and `main#main`. No navigation, footer or language switch.
- **Depends on**: Pages, Styles and Tokens, `assets/design/torgny-wordmark.svg`

### Pages
- **Location**: `src/pages/HomePage.tsx`, `ArticlePage.tsx`, `NotFoundPage.tsx`
- **Responsibility**: Home lists published articles ("Senaste artiklarna", empty/loading/error states); Article page renders loading, error with retry, not-found or the article and sets metadata; Not-found page (noindex, link home). All copy hard-coded Swedish.
- **Depends on**: Article Resource Layer, Presentational Components, Document Meta Hook

### Presentational Components
- **Location**: `src/components/ArticleView.tsx`, `OriginLabel.tsx`, `StatusMessage.tsx`
- **Responsibility**: `ArticleView` renders `<article lang>` with origin label, h1, optional standfirst, byline ("Av"/"By"), date (Europe/Stockholm, `sv-SE`/`en-GB`), optional topic, optional lead image (`alt=""`), body split on blank lines. `OriginLabel` maps origin × language to label text (only `editorial` confirmed). `StatusMessage` gives `role=status`/`role=alert`.
- **Depends on**: Article Domain

### Document Meta Hook
- **Location**: `src/hooks/useDocumentMeta.ts`
- **Responsibility**: Sets `document.title`, `<html lang>`, description, robots, canonical, `og:title/description/locale/url`; restores previous values on unmount.
- **Depends on**: React only

### Article Domain
- **Location**: `src/domain/article.ts`
- **Responsibility**: `LANGUAGES`, `CONTENT_ORIGINS`, `Article`, `ArticleSummary`, `ArticleError`, `Result`, validating mappers from snake_case rows.
- **Depends on**: nothing

### Article Resource Layer
- **Location**: `src/resources/supabaseClient.ts`, `articleResource.ts`, `useArticle.ts`
- **Responsibility**: Only Supabase importer. Singleton client from `VITE_*` env; invokes the `articles` function; maps errors to `ArticleError`; generic `useResource` hook with stale-key protection and `reload`.
- **Depends on**: Article Domain, `@supabase/supabase-js`, Articles Edge Function

### Styles and Tokens
- **Location**: `src/styles/tokens.css`, `src/styles/global.css`
- **Responsibility**: CSS custom properties (colours from `docs/design/color-palette.md` plus `--color-text-meta #595959` for AA contrast; system font stacks; type scale; spacing; `--measure: 68ch`; gutters at 768/1280 px) and global BEM-style rules for header, skip link, article, list, status. No Tailwind, no web fonts.
- **Depends on**: none

### Articles Edge Function
- **Location**: `supabase/functions/articles/index.ts`, `deno.json`, `supabase/functions/_shared/articleHandler.ts`
- **Responsibility**: Deno HTTP adapter (CORS, method/JSON checks, repository with anon key and `status='published'` filter) over a pure handler (`parseArticlesRequest`, `handleArticlesRequest`). Contract in `api-documentation.md`.
- **Depends on**: Articles Database Schema, `@supabase/supabase-js@2` (npm specifier)

### Articles Database Schema
- **Location**: `supabase/migrations/20261214130000_create_articles.sql`, `supabase/seed.sql`, `supabase/config.jsonc`
- **Responsibility**: `public.articles` (uuid id; unique slug with format check; language check sv/en; origin check 4 values default editorial; status draft/published default draft; headline, standfirst, body, author_name, topic, lead_image_url; published_at required when published; created_at/updated_at), partial index on `published_at desc where published`, `set_updated_at` trigger (`search_path=''`), RLS select-only policy for anon/authenticated. Seed: 2 published (sv full, en minimal) + 1 draft.
- **Depends on**: Postgres 17 (Supabase)

### Test Suites
- **Location**: `src/**/*.test.ts(x)`, `src/test/`, `src/architecture.test.ts`, `supabase/functions/_shared/articleHandler.test.ts`, `cypress/`, `supabase/tests/articles.test.sql`
- **Responsibility**: Unit/component tests (Vitest + Testing Library), architecture guard, handler tests, Cypress e2e with stubbed function and axe checks, pgTAP RLS/constraint tests. Detail in `code-quality-assessment.md`.
- **Depends on**: all of the above

### CI/CD and Monitoring
- **Location**: `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`, `netlify.toml`
- **Responsibility**: PR/push checks, e2e, database tests; deploy on `main` (migrations, function, Netlify, smoke test) in the `production` environment; 15-minute production probe with issue alerting. Detail in `code-quality-assessment.md`.
- **Depends on**: GitHub Actions secrets, Supabase CLI 3.6.0, Netlify CLI 26.2.0
