# Developer Code Scan: torgny

Repo: `torgny` (workspace root). Breadth: full scan (NO_STORE). Snapshot paths: `./`. Commit: `652c59d18a6e48cefebc5e2d2664d23d0d09bdbf`. Depth: Minimal. Read only; no tests, builds or programs were run.

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `./` root configs: `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `index.html`, `netlify.toml`, `cypress.config.ts`, `.env.example`, the project's own part of `.gitignore`, `README.md`
  - `src/` (every file: `app/`, `components/`, `domain/`, `hooks/`, `pages/`, `resources/`, `styles/`, `test/`, `main.tsx`, `architecture.test.ts`, `vite-env.d.ts`)
  - `supabase/` (`config.jsonc`, `migrations/`, `seed.sql`, `tests/`, `functions/articles/`, `functions/_shared/`, `.gitignore`, `README.md`)
  - `cypress/` (`e2e/`, `support/`, `fixtures/`, `tsconfig.json`)
  - `.github/workflows/` (`ci.yml`, `monitor.yml`)
  - `docs/design/typography.md`, `docs/design/color-palette.md`, `docs/design/content-components.md` (business/design context)
- **Skimmed only**:
  - `docs/design/` remaining files (`visual-identity.md`, `interface-design-guidelines.md`, `interaction-and-motion.md`): noted, not read in detail
  - `docs/epics/` (README read in part; the epic files noted at file granularity), `docs/user-stories/`
  - `assets/design/` (binary images and the wordmark SVG; noted by name and size only)
  - `package-lock.json` (not read line by line; versions taken from `package.json`)
- **Left out**:
  - `node_modules/` (dependencies, gitignored)
  - `dist/` (build output, gitignored)
  - `coverage/` (coverage output, gitignored)
  - `supabase/.temp/` (Supabase CLI state, gitignored)
  - `.git/`
  - `.claude/`, `aidlc/`, AI-DLC's marked block of `.gitignore` (AI-DLC's own install, per brief)
  - `.thadeus/` (another tool's sync data, per brief)

### Packages Found
- `torgny` (root `package.json`) — single-page web app — TypeScript/React — the magazine frontend
- `supabase/functions/articles` — Supabase Edge Function — TypeScript/Deno — read-only article API (`get`, `list`)
- `supabase/functions/_shared` — shared module — TypeScript (framework-free) — pure request handler, unit tested by Vitest
- `supabase/migrations` + `seed.sql` + `tests` — database — PostgreSQL 17 / pgTAP — `public.articles` schema, RLS, seed data and tests
- `cypress/` — end-to-end test package — TypeScript — Cypress + cypress-axe specs with a stubbed edge function

### Build System
- **Type**: npm (Node 22) + Vite 8 + TypeScript 6 project references (`tsc -b`); Supabase CLI 3.6.0 for DB and functions; Deno 2 runtime for the edge function
- **Config Files**: `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `cypress.config.ts`, `cypress/tsconfig.json`, `supabase/config.jsonc`, `supabase/functions/articles/deno.json`, `netlify.toml`
- **Build Dependencies**: `src/resources` → `src/domain`; `src/pages` → `src/resources`, `src/components`, `src/hooks`; `src/app` → `src/pages`; `supabase/functions/articles/index.ts` → `supabase/functions/_shared/articleHandler.ts`; `tsconfig.app.json` includes both `src` and `supabase/functions/_shared`

### APIs Discovered
- Supabase Edge Function (HTTP POST JSON RPC) — `supabase/functions/articles/index.ts` — 1 endpoint (`POST /functions/v1/articles`), 2 actions (`get` by slug, `list`), plus `OPTIONS` (CORS) and 405 for other methods
- PostgREST table access (internal, via supabase-js in the function) — `public.articles` — select only; RLS `articles_public_read` (anon/authenticated see `status = 'published'`)
- Frontend client routes (React Router) — `src/app/App.tsx` — 3 routes: `/`, `/articles/:slug`, `*`
- Internal frontend data API — `src/resources/useArticle.ts` — hooks `useArticle(slug)`, `useArticleList()`; `src/resources/articleResource.ts` — `getArticleBySlug`, `listArticles`

### Frameworks & Libraries
- react / react-dom — ^19.3.1 — UI
- react-router-dom — ^7.18.7 — client routing
- @supabase/supabase-js — ^2.120.0 (frontend), `npm:@supabase/supabase-js@2` (Deno) — Supabase client
- vite — ^8.4.3, @vitejs/plugin-react ^6.3.1 — dev server and bundler
- typescript — ^6.0.3 (strict, `noUncheckedIndexedAccess`) — language
- vitest — ^5.1.2, @vitest/coverage-v8 ^5.1.2, jsdom ^31.3.0 — unit tests and coverage
- @testing-library/react ^16.3.3, user-event ^14.6.15, jest-dom ^8.0.0 — component tests
- cypress ^15.21.2, cypress-axe ^1.7.0, axe-core ^4.14.1, start-server-and-test ^3.0.13 — e2e and accessibility
- eslint ^10.17.0, typescript-eslint ^8.75.0, eslint-plugin-react-hooks ^7.1.1, eslint-plugin-react-refresh ^0.5.8 — linting
- prettier ^3.10.3 — formatting
- Styling: plain CSS with custom-property tokens (`src/styles/tokens.css`, `src/styles/global.css`); NO Tailwind, NO web fonts loaded (system stacks)

### Test Coverage
- **Test Directories**: co-located `src/**/*.test.ts(x)` (8 files), `supabase/functions/_shared/articleHandler.test.ts`, `cypress/e2e/article.cy.ts` (+ `cypress/fixtures`, `cypress/support`), `supabase/tests/articles.test.sql`
- **Test Frameworks**: Vitest + Testing Library (jsdom), Cypress + cypress-axe, pgTAP
- **Coverage Config**: present — `vitest.config.ts` v8 provider, `lines: 80` threshold (NFR1), excludes `main.tsx`, `src/test/**`, tests; enforced in CI by `npm run test:coverage`

### Code Quality Indicators
- **Linting**: ESLint flat config `eslint.config.js` (recommended + typescript-eslint + react-hooks; `no-restricted-imports` blocks `@supabase/*` and `supabaseClient` outside `src/resources/**`); Prettier `.prettierrc` (single quotes, width 100)
- **CI/CD**: `.github/workflows/ci.yml` (checks, e2e, database pgTAP, deploy to Supabase + Netlify on `main` with smoke test, `production` environment); `.github/workflows/monitor.yml` (15-minute synthetic probe, GitHub issue alerting); `netlify.toml` (SPA fallback)
- **Documentation**: thorough `README.md` (setup, commands, CI secrets); requirement IDs (FR/NFR) cited in code comments; design docs under `docs/design/`

### Technical Debt Signals
- Styling is hand-written BEM-style CSS in one `global.css`; the intent's Tailwind v4 is absent, so a styling migration touches every component (`src/styles/global.css`, all `className` usages)
- `src/styles/tokens.css:3-4` and `docs/design/typography.md` say no typeface is approved; font tokens are system stacks
- All UI strings are hard-coded Swedish in pages/layout (`src/pages/HomePage.tsx`, `ArticlePage.tsx`, `NotFoundPage.tsx`, `src/app/Layout.tsx`); no i18n layer exists for the SV/EN interface switch. Article-language strings are per-component maps (`ArticleView.tsx` `LOCALES`/`BYLINE_PREFIX`, `OriginLabel.tsx` `LABELS`)
- Content model is one flat table: `author_name` and `topic` are free text, no contributors/sections/formats/coverage-area tables (`supabase/migrations/20261214130000_create_articles.sql`)
- Lead images have no alt text (`ArticleView.tsx:55`, rendered decorative); seed lead image is a Wikimedia SVG URL
- Edge function contract types are duplicated: `ArticleRow` in `_shared/articleHandler.ts` vs. mappers in `src/domain/article.ts` vs. column string lists in `functions/articles/index.ts`; any new column must change all three plus Cypress fixtures
- `useResource` (in `src/resources/useArticle.ts`) suppresses `react-hooks/exhaustive-deps`; its error type is fixed to `ArticleError`, so new resources will need generalising
- `list` action has no pagination/limit or filtering (only `max_rows: 1000` in `supabase/config.jsonc`)
- CORS `Access-Control-Allow-Origin: *` on the function (acceptable for public read, but note if write actions are added)
- `OriginLabel` labels for `contributor`, `external_analysis`, `sponsored` are marked provisional in-code
- `monitor.yml` references a runbook inside `aidlc/` (tooling-coupled path)

## Handoff Summary
- **Intent-relevant finding**: The current UI is a minimal 3-route SPA (`src/app/App.tsx:7-16`) with a header containing only the wordmark (`src/app/Layout.tsx:11-15`), no footer, no navigation and no language switch; styling is plain CSS tokens (`src/styles/tokens.css`, `src/styles/global.css`) without Tailwind or the Archivo/Source Serif 4 fonts. The data model is a single `public.articles` table (`supabase/migrations/20261214130000_create_articles.sql:4-26`) served only through the `articles` edge function's `get`/`list` actions (`supabase/functions/_shared/articleHandler.ts:37`, `54-69`), so new pages (sections, contributor profile, homepage modules) and content entities (formats, topics/sections, coverage area, contributors, opposing-view pairs, labelled ads) need new migrations + RLS + pgTAP tests, new handler actions, new domain mappers and new resource hooks.
- **Risks / follow-up**: (1) The resource pattern is enforced twice (ESLint `no-restricted-imports` in `eslint.config.js:7-25` and `src/architecture.test.ts`): every new data access must live in `src/resources/`. (2) Existing tests key on `data-testid`s, `h1` counts, the `Senaste artiklarna` heading, Swedish strings and the uppercase `origin-label` CSS (`cypress/e2e/article.cy.ts:39-42`, `src/app/App.test.tsx:31-35`); a restyle/i18n will break them unless updated deliberately. (3) The 80% line-coverage floor (`vitest.config.ts:17-19`) must not be lowered. (4) Cypress stubs the function by `action`; new actions need new stub branches and fixtures (`cypress/support/commands.ts`). (5) The `articles_origin_check` constraint and `CONTENT_ORIGINS` must stay in sync with any new "format"/label model. (6) The deploy job runs `supabase db push` on `main`; migrations must be additive and safe on the live table. (7) `index.html` sets `lang="sv"` and `useDocumentMeta` restores it; the interface-language switch must coexist with per-article `lang`.
