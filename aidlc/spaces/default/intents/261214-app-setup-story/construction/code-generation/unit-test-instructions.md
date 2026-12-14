# Unit Test Instructions — US-0101 application setup

## Framework and configuration

- **Runner:** Vitest with the `jsdom` environment, configured in `vitest.config.ts`. Setup file `src/test/setup.ts` loads `@testing-library/jest-dom`.
- **Component tests:** `@testing-library/react` and `@testing-library/user-event`.
- **Coverage:** `@vitest/coverage-v8`, measured over `src/**/*.{ts,tsx}` (excluding `src/main.tsx`, `src/test/**`, test files and `src/vite-env.d.ts`).
- **Database tests:** pgTAP via `supabase test db` (needs Docker and a running local Supabase stack).

## Commands (run from the workspace root)

Unit tests for this work only (all application and edge-function handler tests, by explicit path):

```bash
npx vitest run src supabase/functions/_shared
```

Coverage floor check, run on its own because the threshold can fail the command even when every test passes:

```bash
npx vitest run --coverage src supabase/functions/_shared
```

Database tests (CI, or locally where Docker is available):

```bash
npx supabase start && npx supabase test db
```

## Expected coverage targets

- **80% line coverage** over `src/` (NFR1, set by the person). It is enforced by `coverage.thresholds.lines: 80` in `vitest.config.ts` and must never be lowered. Build and Test checks it on the full suite.
- Edge-function handler code (`supabase/functions/_shared/`) is unit tested but not counted toward the 80% figure in this slice.

## Planned tests (Minimal strategy: one per requirement, happy path per component)

| File | Tests | Requirements |
|---|---|---|
| `src/domain/article.test.ts` | full row maps; optional fields omitted; invalid language rejected | FR1.5, FR2.1 |
| `src/resources/articleResource.test.ts` | ok; not_found; network error logged; invalid_data | FR3.3, NFR7 |
| `src/resources/useArticle.test.tsx` | loading→ready; loading→error | FR3.3, NFR7 |
| `src/architecture.test.ts` | no Supabase import outside `src/resources/` | FR3.4 |
| `src/components/ArticleView.test.tsx` | renders fields; editorial label; omits missing fields; `lang` set | FR1.2–FR1.5 |
| `src/pages/ArticlePage.test.tsx` | ready + metadata; not found; error alert | FR1.4, FR1.6, NFR7 |
| `src/pages/HomePage.test.tsx` | lists links to `/articles/<slug>` | FR1.1 |
| `src/hooks/useDocumentMeta.test.tsx` | sets and restores title, lang, canonical | FR1.4 |
| `supabase/functions/_shared/articleHandler.test.ts` | 200; 404; 400; 500; list | FR2.3, FR1.6, NFR7 |
| `supabase/tests/articles.test.sql` (pgTAP) | published visible; draft hidden; bad language rejected; duplicate slug rejected | FR2.1, FR2.3 |

## Mocking and stubbing

- Mock the Supabase client module (`src/resources/supabaseClient.ts`) with `vi.mock` in resource tests. Never call a real Supabase project from unit tests.
- Page tests mock the hooks in `src/resources/useArticle.ts`, not the client, which keeps the resource pattern intact.
- Edge-function handler tests use an in-memory fake `ArticleRepository`.
- Silence and assert `console.error` with `vi.spyOn` where an error is expected to be logged.

## Test data

- Unit tests build articles with a small `makeArticleRow(overrides)` factory in `src/test/factories.ts`.
- Database tests and local development use `supabase/seed.sql` (one full Swedish article, one minimal English article, one draft).
- End-to-end tests use JSON fixtures in `cypress/fixtures/` served through `cy.intercept`.
