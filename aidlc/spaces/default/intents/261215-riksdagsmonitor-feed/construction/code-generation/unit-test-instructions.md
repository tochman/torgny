# Unit test instructions

## Framework

Vitest with Testing Library and jsdom, already set up in `vitest.config.ts` and `src/test/setup.ts`. It also runs the tests in `supabase/functions/_shared/`. Nothing needs to be installed beyond `npm ci`.

## Run this work's tests

From the project root. Before any change is made:

```bash
npx vitest run src/editorial/ArticleListPage.test.tsx src/editorial/ArticleEditPage.test.tsx src/editorial/session.test.tsx src/resources/editorialResource.test.ts src/architecture.test.ts supabase/functions/_shared/articleHandler.test.ts
```

After the build, with the new test files:

```bash
npx vitest run supabase/functions/_shared/feedFormat.test.ts supabase/functions/_shared/feedHandler.test.ts src/editorial/AnalysesPage.test.tsx src/editorial/AnalysisPage.test.tsx src/editorial/analysisText.test.ts src/editorial/AnalysisLinks.test.tsx src/editorial/ArticleListPage.test.tsx src/editorial/ArticleEditPage.test.tsx src/editorial/session.test.tsx src/resources/editorialResource.test.ts src/architecture.test.ts
```

The database rules and the whole chain need Docker, which this computer does not have. CI runs both in its "Database tests" job, after `npx supabase start`:

```bash
npx supabase test db supabase/tests/source_analyses.test.sql supabase/tests/editor_tool.test.sql
```

```bash
npx vitest run --config vitest.integration.config.ts supabase/tests/feed.integration.test.ts
```

## What to test

Minimal strategy: one test per requirement, and at least one normal case per new component. Implement each layer first, then write and run its tests. Refused notifications (FR1) and access (NFR1) are tested fully.

| Requirement | Test file |
|---|---|
| FR1.1 to FR1.5 signature, time, unknown source, repeats, wrong form | `feedHandler.test.ts` |
| FR2.1 to FR2.3, FR2.5, FR2.6 addresses, hourly read, text only, failures | `feedHandler.test.ts` |
| FR2.4 format and identity | `feedFormat.test.ts` |
| FR3.1 to FR3.5 stored once, kept, withdrawn, no article touched | `source_analyses.test.sql` |
| FR4.1 to FR4.6 list, status, filter, failed, last read | `src/editorial/AnalysesPage.test.tsx` |
| FR5.1 to FR5.4 reading page, languages, withdrawn | `src/editorial/AnalysisPage.test.tsx` |
| FR5.5 tables, HTML and unsafe links | `src/editorial/analysisText.test.ts`, `src/editorial/AnalysisPage.test.tsx` |
| FR6.1 to FR6.6 links and flags | `src/editorial/AnalysisLinks.test.tsx`, `src/editorial/ArticleListPage.test.tsx`, `source_analyses.test.sql` |
| FR7.1 a second source by configuration | `feedHandler.test.ts` |
| NFR1 who may do what | `source_analyses.test.sql`, `editor_tool.test.sql` |
| NFR2, NFR3 limits on fetching, nothing secret in the log | `feedHandler.test.ts` |
| NFR4 answered before the fetch | `feedHandler.test.ts` |
| NFR5 axe, keyboard and screen sizes | `cypress/e2e/analyses.cy.ts` |
| NFR6 public pages do not load the tool | `src/architecture.test.ts` |

FR8 is documentation. NFR7 and NFR9 are checked at release.

## Coverage

The project has an 80% line coverage floor in `vitest.config.ts`, measured in `src/`. Build and Test checks it on the full test suite. It must not be lowered. The commands above do not measure coverage.

## Stand-ins

- The handler gets its database, its fetch, its clock and its secrets as parameters. Tests pass their own. No test calls Riksdagsmonitor or another real service.
- The fake source signs with its own code in the test, written from the description in `requirements.md`, so that a fault in Torgny's check cannot hide in the test.
- Page tests replace `../resources/editorialResource` with `vi.mock`. Resource tests replace the Supabase client.
- Cypress uses the stand-in for Supabase in `cypress/support/`.

## Test data

Invented analyses in the feed's format, with an id such as `2026-12-15-testanalys`. Secrets in tests are made up at random for each run. Database tests run in one transaction that is rolled back.
