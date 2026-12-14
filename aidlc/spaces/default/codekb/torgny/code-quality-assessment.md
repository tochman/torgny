# Code Quality Assessment: torgny

## Test Coverage

| Suite | Files | What it covers |
|---|---|---|
| Vitest unit/component (jsdom) | `src/app/App.test.tsx`, `src/components/ArticleView.test.tsx`, `src/domain/article.test.ts`, `src/hooks/useDocumentMeta.test.tsx`, `src/pages/ArticlePage.test.tsx`, `src/pages/HomePage.test.tsx`, `src/resources/{articleResource,supabaseClient,useArticle}.test.ts(x)` | routes/landmarks, rendering and optional-field omission, mappers, meta restore, loading/error/not-found states, error mapping, env fail-fast, hook lifecycle |
| Architecture guard | `src/architecture.test.ts` | no Supabase import outside `src/resources/` (raw-source regex over `import.meta.glob`) |
| Handler unit | `supabase/functions/_shared/articleHandler.test.ts` | 200/400/404/500 paths, draft hidden, no error leakage |
| E2E (Cypress, stubbed function) | `cypress/e2e/article.cy.ts` | list → article navigation, fields, origin label uppercase, `lang`, title/canonical/og, not-found, no horizontal scroll at 360/1280 px, axe serious/critical, skip-link focus |
| Database (pgTAP) | `supabase/tests/articles.test.sql` | anon sees only published, draft hidden, language check, unique slug (4 assertions) |

Coverage: v8, 80% line floor in `vitest.config.ts` (NFR1), enforced by CI; excludes `main.tsx`, `src/test/**`, tests. No coverage measured for the Deno adapter `functions/articles/index.ts` (outside `src/` include) or Cypress code. Factories in `src/test/factories.ts`.

## Linting and Formatting

ESLint flat config (`eslint.config.js`): JS + typescript-eslint recommended, react-hooks recommended, react-refresh, unused-vars with `_` ignore, `no-restricted-imports` resource rule; Deno globals for functions; node globals for configs/Cypress. Prettier (`.prettierrc`). TypeScript strict across app, configs and Cypress (`npm run typecheck`).

## CI/CD

`.github/workflows/ci.yml` (PR + push to `main`): `checks` (lint, typecheck, coverage, build with placeholder env), `e2e` (build + `vite preview` + Cypress, screenshots on failure), `database` (`supabase start` + `supabase test db`), `deploy` (main only, needs all three; `production` environment; `supabase db push`, `functions deploy articles`, build with secrets, Netlify deploy, curl smoke test of `/`, SPA fallback and `list`). `.github/workflows/monitor.yml`: every 15 min, 3 retries per check, opens/updates/closes a `monitor-alert` issue; SLO 99.5% / 30 days, p95 < 1000 ms warning.

## Documentation

`README.md` covers purpose, design references, local setup, commands and CI secrets. Code comments cite requirement IDs (FR/NFR). Design and product docs under `docs/` are marked working drafts.

## Quick Ratings

| Aspect | Rating | Note |
|---|---|---|
| Naming clarity | good | consistent, self-describing |
| Function size | good | small single-purpose functions |
| Error handling | good | typed Results, logged errors, generic server messages |
| Test presence | good | every module has tests at several levels |
| Duplication | fair | row contract repeated across SQL/function/handler/domain/fixtures |
| Dead code | good | provisional origin labels are the only unused branches |

## Technical Debt (intent-relevant)

1. Plain CSS in one `global.css`; Tailwind v4 migration will touch every component class and the tokens file.
2. Font tokens are system stacks; `docs/design/typography.md` still says no typeface approved (intent picks Archivo + Source Serif 4).
3. No i18n: interface copy is hard-coded Swedish in pages and layout; `index.html` is `lang="sv"`; per-article strings use local maps.
4. Flat content model: free-text `author_name` and `topic`; no contributors, sections, formats, coverage area, opposing-view pairs or ads.
5. Lead images have no stored alt text and are rendered decorative; no image treatment (e.g. monochrome) yet.
6. `useResource` is typed to `ArticleError` and disables `exhaustive-deps`; generalise before adding resources.
7. `list` has no pagination, limit or filter (only PostgREST `max_rows: 1000`).
8. Tests depend on Swedish strings, `data-testid`s, the single `h1` and the `origin-label` CSS; a redesign must update them deliberately, not loosen them.
9. `monitor.yml` links a runbook inside the `aidlc/` tooling folder.
