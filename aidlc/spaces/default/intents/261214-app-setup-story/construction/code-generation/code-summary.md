# Code Summary — US-0101 Read editorial articles (application setup)

## Files created

- **Config and tooling:** `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `.env.example`, `index.html`, `netlify.toml`, `.github/workflows/ci.yml`, `cypress.config.ts`, `cypress/tsconfig.json`
- **Domain and resources:** `src/domain/article.ts`, `src/resources/supabaseClient.ts`, `src/resources/articleResource.ts`, `src/resources/useArticle.ts`
- **UI:** `src/app/App.tsx`, `src/app/Layout.tsx`, `src/main.tsx`, `src/vite-env.d.ts`, `src/hooks/useDocumentMeta.ts`, `src/components/OriginLabel.tsx`, `src/components/ArticleView.tsx`, `src/components/StatusMessage.tsx`, `src/pages/ArticlePage.tsx`, `src/pages/HomePage.tsx`, `src/pages/NotFoundPage.tsx`, `src/styles/tokens.css`, `src/styles/global.css`
- **Unit tests:** `src/test/setup.ts`, `src/test/factories.ts`, `src/domain/article.test.ts`, `src/resources/articleResource.test.ts`, `src/resources/useArticle.test.tsx`, `src/resources/supabaseClient.test.ts`, `src/architecture.test.ts`, `src/components/ArticleView.test.tsx`, `src/pages/ArticlePage.test.tsx`, `src/pages/HomePage.test.tsx`, `src/hooks/useDocumentMeta.test.tsx`, `src/app/App.test.tsx`
- **Supabase:** `supabase/config.jsonc`, `supabase/README.md`, `supabase/.gitignore`, `supabase/migrations/20261214130000_create_articles.sql`, `supabase/seed.sql`, `supabase/tests/articles.test.sql`, `supabase/functions/_shared/articleHandler.ts`, `supabase/functions/_shared/articleHandler.test.ts`, `supabase/functions/articles/index.ts`, `supabase/functions/articles/deno.json`
- **End-to-end:** `cypress/e2e/article.cy.ts`, `cypress/support/e2e.ts`, `cypress/support/commands.ts`, `cypress/fixtures/` (3 fixtures)

## Pre-existing files modified

- `.gitignore`: an `# Application` block appended after the AI-DLC block (plan Step 1).
- `README.md`: a "Development" section added (plan Step 13, FR4.4).

## Key implementation decisions

- Resource pattern enforced twice: an ESLint `no-restricted-imports` rule, and `src/architecture.test.ts`, which scans source through `import.meta.glob`.
- Every layer returns a typed `Result`, and errors are logged with `console.error`. Hooks expose `reload()` for retry.
- The edge-function logic is a pure handler tested by Vitest. A draft slug returns the same 404 as an unknown slug. The function filters `status = 'published'` on top of row-level security. JWT verification is left on.
- The Supabase client is created on first use and fails fast, naming the missing `VITE_*` variable.
- Added a `--color-text-meta: #595959` token, because the palette's `#777` gives 4.48:1 on white, below the WCAG AA 4.5:1 minimum.
- The CI deploy job runs in a GitHub `production` environment, so required reviewers can be configured there.

## Test coverage

- Vitest: 11 files, 44 tests passed. Line coverage 99.41%, statements 97.86%, branches 91.34%, functions 100% (floor 80%).
- Cypress: 6 end-to-end tests passed (headless Electron, backend stubbed).
- Lint, typecheck (app + Cypress) and the production build pass.

## Tests written but not executed

- `supabase/tests/articles.test.sql` (4 pgTAP tests): needs Docker for `supabase start`, which is not installed here. It runs in the CI `database` job.
- `supabase/functions/articles/index.ts` (Deno entry point): Deno is not installed here. Its logic is covered by the handler tests.
- `.github/workflows/ci.yml`: not run, because nothing has been pushed. Only the YAML syntax was checked.

## Deviations from the plan

1. Supabase CLI 3.x generates `supabase/config.jsonc` instead of `config.toml`. CI uses CLI `latest` to match.
2. Added `src/app/App.test.tsx` and `src/resources/supabaseClient.test.ts` so every component has a happy-path test (Minimal strategy floor).
3. The retry control is a `<button>`, not a link.
4. Added `cypress/support/commands.ts` and `cypress/tsconfig.json`.
5. Set `allowCypressEnv: false` in the Cypress config.
6. The `format` script is limited to app folders.
7. The seed's Swedish article uses an external Wikimedia lead image. The e2e fixture uses an inline SVG.

## Follow-ups (no change made)

- Lead images have no alt text column yet, so they render as decorative (`alt=""`).
- The labels for the non-editorial origins are provisional.
- If the hosted Supabase project uses the new publishable keys, the `articles` function may need `verify_jwt` reviewed.
- A build with no `VITE_*` values only shows the error state. Production builds receive them from secrets.
