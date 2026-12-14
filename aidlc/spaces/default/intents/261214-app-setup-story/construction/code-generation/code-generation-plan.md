# Code Generation Plan — US-0101 Read editorial articles (application setup)

## Summary

- Builds: the Torgny walking skeleton, a React + Vite + TypeScript app with a Supabase backend (articles table, seed, edge function) that shows one editorial article per stable URL, plus CI and Netlify/Supabase deployment
- Touches: package.json and tool configs, `src/` (domain, resources, components, pages, styles), `supabase/` (migration, seed, edge function, DB tests), `cypress/`, `.github/workflows/ci.yml`, `netlify.toml`, `.env.example`, and additions to `README.md` and `.gitignore`
- Tests: about 26 Vitest unit tests across 7 files, 4 pgTAP database tests, and 6 Cypress end-to-end tests (including viewport and axe accessibility checks)

Source: `aidlc/spaces/default/intents/261214-app-setup-story/inception/requirements-analysis/requirements.md` (US-0101, FR1–FR4, NFR1–NFR7). Testing Contract: test-after, Minimal strategy, plus the person's 80% coverage floor (NFR1).

## Architecture in one paragraph

Components and pages never touch Supabase. They call hooks in `src/resources/` (`useArticle`, `useArticleList`). The hooks wrap `src/resources/articleResource.ts`, which is the only module that imports the Supabase client (`src/resources/supabaseClient.ts`). The resource calls the `articles` Supabase Edge Function. The function reads the `articles` table with the anon key, so row-level security limits it to published rows. It also filters on `status = 'published'` itself as a second guard. The edge function's logic lives in a pure, framework-free handler (`supabase/functions/_shared/articleHandler.ts`) so Vitest can test it without Deno. All results cross layer boundaries as typed `Result` values (`{ ok: true, data } | { ok: false, error }`), so errors are never swallowed (NFR7).

## Steps

### Step 1: Project structure and production configuration skeleton — US-0101, FR3.1, NFR6
- [x] Create `package.json` (name `torgny`, `type: module`, Node 22 engines) with scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `lint`, `typecheck`, `test:unit`, `test:coverage`, `test:e2e`, `test:e2e:ci`, `format`.
- [x] Dependencies: `react`, `react-dom`, `react-router-dom`, `@supabase/supabase-js`. Dev dependencies: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `prettier`.
- [x] `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json` with `strict: true` (NFR6). `vite.config.ts`. `index.html` with `lang="sv"` as the default and the Torgny wordmark as favicon.
- [x] `eslint.config.js` (flat config) with a `no-restricted-imports` rule that forbids `@supabase/supabase-js` and `**/supabaseClient` everywhere in `src/` except `src/resources/**` (FR3.3, FR3.4). `.prettierrc`.
- [x] Append to the existing `.gitignore` (outside the AI-DLC block): `node_modules/`, `dist/`, `coverage/`, `.env`, `.env.local`, `cypress/videos/`, `cypress/screenshots/`, `supabase/.temp/`, `supabase/.branches/`.
- [x] `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and no values (NFR5).

### Step 2: Bootstrap the test runner and record the exact command — NFR1
- [x] Dev dependencies: `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`.
- [x] `vitest.config.ts`: `jsdom` environment, setup file `src/test/setup.ts`, include `src/**/*.test.{ts,tsx}` and `supabase/functions/_shared/**/*.test.ts`. Coverage: v8 provider, `include: ['src/**/*.{ts,tsx}']`, exclude `src/main.tsx`, `src/test/**`, `**/*.test.*`, `src/vite-env.d.ts`. Thresholds `lines: 80` (NFR1, never lowered).
- [x] Add a trivial smoke run to confirm the command in `unit-test-instructions.md` executes.

### Step 3: Data model / database — implement — FR2.1, FR2.2, FR2.3, FR1.3
- [x] Run `npx supabase init` to create `supabase/config.toml`.
- [x] Migration `supabase/migrations/<timestamp>_create_articles.sql` creates table `public.articles` with these columns:
  - `id uuid primary key default gen_random_uuid()` (FR2.1)
  - `slug text not null unique`, check `slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'` (FR1.1, FR2.1)
  - `language text not null`, check `language in ('sv','en')` (FR1.4, FR2.1)
  - `origin text not null default 'editorial'`, check `origin in ('editorial','contributor','external_analysis','sponsored')` (FR1.3, FR2.1)
  - `status text not null default 'draft'`, check `status in ('draft','published')` (FR2.1, FR2.3)
  - `headline text not null`, `standfirst text`, `body text not null`, `author_name text not null`, `topic text`, `lead_image_url text` (FR1.2, FR1.5, FR2.1)
  - `published_at timestamptz` with check `(status <> 'published' or published_at is not null)` (FR1.2, FR2.1)
  - `created_at timestamptz not null default now()`, and `updated_at timestamptz not null default now()` with an `updated_at` trigger (FR2.1; `created_at` shares that reason as the row's technical creation time)
- [x] In the same migration: `alter table public.articles enable row level security`, plus policy `articles_public_read` (`for select to anon, authenticated using (status = 'published')`). No insert, update or delete policies, so only the service role can write (FR2.3).
- [x] `supabase/seed.sql`: three articles. A published Swedish editorial article with every field. A published English editorial article with no standfirst, topic or lead image (FR1.5). A draft article, to prove it is hidden (FR2.3, FR1.6). (FR2.2)

### Step 4: Data model / database — tests — FR2.1, FR2.3
- [x] `supabase/tests/articles.test.sql` (pgTAP, run with `supabase test db`). Tests: as anon, the published rows are visible; as anon, the draft row is not visible; inserting `language = 'de'` is rejected; inserting a duplicate slug is rejected.
- [x] Note: these need Docker (`supabase start`). Docker is not installed on this machine, so they run in CI (Step 12) and are recorded as not executed locally.

### Step 5: API / endpoint (edge function) — implement — FR3.2, FR2.3, FR1.6, NFR7
- [x] `supabase/functions/_shared/articleHandler.ts`: a pure `handleArticlesRequest(input, repo)` taking a `{ action: 'get', slug } | { action: 'list' }` body and an `ArticleRepository` interface (`findPublishedBySlug`, `listPublished`). It validates input (slug pattern, known action) and returns `{ status, body }`: 200 with the row(s), 400 on invalid input, 404 on unknown or unpublished slug, 500 with a generic message on repository errors (the error is logged, never sent to the client).
- [x] `supabase/functions/articles/index.ts`: the Deno entry point. It handles CORS preflight, creates a supabase-js client from `SUPABASE_URL` and `SUPABASE_ANON_KEY` (provided by the edge runtime, never hard-coded), implements `ArticleRepository` with `.eq('status','published')`, and passes the request to the handler. `list` returns `slug, language, headline, standfirst, published_at` ordered by `published_at desc`.
- [x] `supabase/functions/articles/deno.json` import map.

### Step 6: API / endpoint — tests — FR2.3, FR1.6, NFR7
- [x] `supabase/functions/_shared/articleHandler.test.ts` (Vitest, in-memory fake repository). Tests: get published → 200; unknown slug → 404; malformed slug → 400 without calling the repository; repository throws → 500 with a generic message; list → 200 with rows.

### Step 7: Repository / data access (resource layer) — implement — FR3.3, NFR7
- [x] `src/domain/article.ts`: `Article` and `ArticleSummary` types; `Language = 'sv' | 'en'`; `ContentOrigin`; `toArticle(row)` mapping snake_case rows to camelCase, turning null optional fields into `undefined` and rejecting unknown language or origin values (FR1.4, FR1.5, FR2.1); `Result<T, E>` type; `ArticleError = 'not_found' | 'invalid_data' | 'network'`.
- [x] `src/resources/supabaseClient.ts`: creates the client from `import.meta.env.VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, and fails fast with a clear message when either is missing (NFR5).
- [x] `src/resources/articleResource.ts`: `getArticleBySlug(slug): Promise<Result<Article, ArticleError>>` and `listArticles(): Promise<Result<ArticleSummary[], ArticleError>>` via `supabase.functions.invoke('articles', { body })`. It maps a 404 to `not_found`, other failures to `network`, and mapping failures to `invalid_data`, logging each error with `console.error` (NFR7).
- [x] `src/resources/useArticle.ts`: `useArticle(slug)` and `useArticleList()` hooks returning `{ state: 'loading' } | { state: 'ready', data } | { state: 'error', error }`. These are the only data API that components use (FR3.3).

### Step 8: Repository / data access — tests — FR3.3, FR3.4, NFR7, FR1.5
- [x] `src/domain/article.test.ts`: maps a full row; omits missing optional fields; rejects `language: 'de'`.
- [x] `src/resources/articleResource.test.ts` (Supabase client mocked with `vi.mock`): success returns `ok`; 404 returns `not_found`; network failure returns `network` and logs; malformed payload returns `invalid_data`.
- [x] `src/resources/useArticle.test.tsx`: loading then ready; loading then error.
- [x] `src/architecture.test.ts`: scans every `.ts`/`.tsx` file outside `src/resources/` and fails if one imports `@supabase/supabase-js` or `supabaseClient` (FR3.4, as a second check beside the ESLint rule).

### Step 9: Frontend — implement — FR1.1–FR1.6, NFR3, NFR4, NFR7
- [x] `src/styles/tokens.css`: the colour tokens from `docs/design/color-palette.md` plus semantic font tokens (`--font-heading`, `--font-body`, `--font-ui`) using system font stacks, because no typeface is approved yet. `src/styles/global.css`: reset, a readable measure (about 68ch), a visible focus ring (`--color-focus`), and responsive spacing for 360 / 768 / 1280 px (NFR3).
- [x] `src/app/App.tsx` routes: `/` → `HomePage`, `/articles/:slug` → `ArticlePage`, `*` → `NotFoundPage`. `src/app/Layout.tsx`: skip link, `header` with the wordmark linking home, and `main` (NFR4). `src/main.tsx` mounts the app.
- [x] `src/hooks/useDocumentMeta.ts`: sets `document.title`, `<html lang>`, meta description, canonical link and `og:title` / `og:description` / `og:locale` / `og:url`, and restores them on unmount (FR1.4).
- [x] `src/components/OriginLabel.tsx`: uppercase label (`LEDARE`/`EDITORIAL`, by article language) with `data-testid="origin-label"` (FR1.3).
- [x] `src/components/ArticleView.tsx`: `<article lang={language}>` with a single `h1` headline, standfirst, meta line (byline, `<time dateTime>` publication date formatted with `Intl.DateTimeFormat` in the article's locale, topic), optional lead image with empty alt only when decorative, and the body split into paragraphs. Each optional element renders only when present (FR1.2, FR1.5). `data-testid` on the headline, standfirst, byline, date, topic and body.
- [x] `src/components/StatusMessage.tsx`: accessible loading (`role="status"`) and error (`role="alert"`) messages (NFR7).
- [x] `src/pages/ArticlePage.tsx`: uses `useArticle(slug)`. Shows loading, then `ArticleView`, then `useDocumentMeta`. `not_found` renders `NotFoundPage`. Any other error shows the error message with a retry link (FR1.6, NFR7).
- [x] `src/pages/HomePage.tsx`: minimal list of published articles linking to `/articles/<slug>` (FR1.1; resolves the open question in requirements.md as proposed).
- [x] `src/pages/NotFoundPage.tsx`: "not found" heading, a link back to `/`, and `<meta name="robots" content="noindex">` (FR1.6).

### Step 10: Frontend — tests — FR1.1–FR1.6, NFR7
- [x] `src/components/ArticleView.test.tsx`: renders headline, standfirst, byline, date, topic and body (FR1.2); shows the editorial label (FR1.3); omits standfirst, topic and image when absent, with no empty elements (FR1.5); sets `lang` on the article (FR1.4).
- [x] `src/pages/ArticlePage.test.tsx` (hooks mocked): ready state renders the article and sets `document.title` and `<html lang>` (FR1.4); `not_found` renders the not-found page (FR1.6); `network` error renders `role="alert"` (NFR7).
- [x] `src/pages/HomePage.test.tsx`: lists articles with links to `/articles/<slug>` (FR1.1).
- [x] `src/hooks/useDocumentMeta.test.tsx`: sets and restores title, lang and the canonical link.
- [x] Run `npm run test:coverage` and confirm lines ≥ 80%.

### Step 11: End-to-end tests — FR1.1–FR1.6, NFR2, NFR3, NFR4
- [x] Dev dependencies: `cypress`, `cypress-axe`, `axe-core`, `start-server-and-test`. `cypress.config.ts` (baseUrl `http://localhost:4173`, the `vite preview` port). `cypress/support/e2e.ts` loads `cypress-axe`.
- [x] `cypress/fixtures/article-sv.json`, `article-en-minimal.json`, `article-list.json`. The tests stub the edge function with `cy.intercept('POST', '**/functions/v1/articles', ...)`, so e2e needs no running Supabase.
- [x] `cypress/e2e/article.cy.ts`:
  1. Home page lists articles; clicking one opens `/articles/<slug>`, and the URL is the stable slug URL (FR1.1).
  2. Article page shows headline, standfirst, byline, date, topic, body, the editorial label and `html[lang="sv"]` (FR1.2–FR1.4).
  3. The minimal English article shows no standfirst, topic or image elements (FR1.5).
  4. Unknown slug (stub returns 404) shows the not-found page with a link home (FR1.6).
  5. At viewports 360×740 and 1280×800 there is no horizontal scroll (`scrollWidth <= clientWidth`) (NFR3).
  6. `cy.injectAxe(); cy.checkA11y(null, { includedImpacts: ['serious','critical'] })` passes, and the skip link is the first tab stop and moves focus to `main` (NFR4).

### Step 12: Environment and build configuration — CI and deployment — FR4.1, FR4.2, FR4.3, NFR5
- [x] `netlify.toml`: build `npm run build`, publish `dist`, Node 22, SPA fallback `/* /index.html 200`.
- [x] `.github/workflows/ci.yml`, triggered on `pull_request` and `push` to `main`:
  - `checks` job: `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:coverage` (fails below 80%), `npm run build` (with placeholder `VITE_*` values).
  - `e2e` job: `npm ci`, build, `npm run test:e2e:ci` (Cypress against `vite preview` with stubbed backend).
  - `database` job: `supabase/setup-cli`, `supabase start`, `supabase test db` (runs the Step 4 pgTAP tests and proves the migration and seed apply).
  - `deploy` job (only on `push` to `main`, `needs: [checks, e2e, database]`): `supabase link --project-ref $SUPABASE_PROJECT_REF`, `supabase db push`, `supabase functions deploy articles`. Then build with `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` and run `npx netlify-cli deploy --prod --dir=dist`.
  - All credentials come from GitHub Actions secrets: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` (NFR5). Nothing is hard-coded.

### Step 13: Documentation and traceability — FR4.4
- [x] Add a "Development" section to the existing `README.md`, after "Product planning": prerequisites (Node 22, Supabase CLI, Docker for the local stack), `.env` setup, `supabase start` + `supabase db reset` (applies the migration and seed), `npm run dev`, every test command, and the list of GitHub secrets needed for deployment. This is the one change to a file that was already here, and requirement FR4.4 asks for it.

## Assumptions

- The "not found" page is rendered by the single-page app, so Netlify returns HTTP 200 with a not-found page and a `noindex` tag rather than a true HTTP 404 status (FR1.6). A real 404 status needs server-side rendering or an edge handler; that can come later.
- Open Graph tags are set client-side. Social-media crawlers that do not run JavaScript will not see them until server-side rendering or prerendering is added (FR1.4).
- `origin` allows all four origins now (FR1.3) so later epics do not need a column change. Only `editorial` is used in this slice.
- Docker is not available on this machine, so the pgTAP database tests and the local Supabase stack run in CI only.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:ce2f02ea46044b6608f869d46a335f95f0cb02f9f57ff69f9bb9eec3eaffe578",
  "contract_sha256": "sha256:84a5a3e61887c7d1c1b47e52b3e4f07013bf47372f8d52d0a6cb13a845efc046"
}
```
