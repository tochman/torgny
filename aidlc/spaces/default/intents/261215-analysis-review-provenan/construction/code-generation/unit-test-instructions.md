# Unit test instructions

## Framework

Vitest with Testing Library and jsdom, already set up in `vitest.config.ts` and `src/test/setup.ts`. It also runs the tests in `supabase/functions/_shared/`. Nothing needs to be installed beyond `npm ci`.

## Run this work's tests

From the project root. Before any change is made:

```bash
npx vitest run supabase/functions/_shared/feedFormat.test.ts supabase/functions/_shared/feedHandler.test.ts supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/components src/pages src/editorial src/resources src/architecture.test.ts
```

After the build, the same command covers the new test files too, since they are in the same folders. New or moved files: `src/domain/analysisText.test.ts`, `src/components/ArticleSources.test.tsx`, `src/editorial/AnalysisDecision.test.tsx`, `src/editorial/AnalysisPublishing.test.tsx` and `src/editorial/AnalysisReferences.test.tsx`:

```bash
npx vitest run supabase/functions/_shared/feedFormat.test.ts supabase/functions/_shared/feedHandler.test.ts supabase/functions/_shared/articleHandler.test.ts src/domain src/components src/pages src/editorial src/resources src/architecture.test.ts
```

The database rules and the whole chain need Docker, which this computer does not have. CI runs both in its "Database tests" job, after `npx supabase start`:

```bash
npx supabase test db supabase/tests/analysis_review.test.sql supabase/tests/source_analyses.test.sql supabase/tests/editor_tool.test.sql supabase/tests/reader_discovery.test.sql
```

```bash
npx vitest run --config vitest.integration.config.ts
```

Before that, the migrations and database tests are tried here with PGlite in the session's scratchpad.

## What to test

Minimal strategy: one test per requirement, and at least one normal case per new component. Implement each layer first, then write and run its tests. Access (NFR1) and the refusals in FR4.2 are tested fully.

| Requirement | Test file |
|---|---|
| FR1.1 to FR1.7 decisions | `analysis_review.test.sql`, `AnalysisDecision.test.tsx` |
| FR2.1, FR2.4 list, filter and sentence | `AnalysesPage.test.tsx` |
| FR2.2, FR2.3 decision, quality and counts | `AnalysisPage.test.tsx`, `AnalysisReferences.test.tsx` |
| FR3.1, FR3.2, FR3.5 what is received | `feedFormat.test.ts` |
| FR3.3, FR3.4 displays and marks | `AnalysisReferences.test.tsx`, `ArticleSources.test.tsx`, `analysis_review.test.sql` |
| FR4.1 to FR4.3, FR4.6 to FR4.9 prepare, refuse, unchanged, once, take down, flag | `analysis_review.test.sql`, `AnalysisPublishing.test.tsx`, `ArticleEditPage.test.tsx`, `PublishPanel.test.tsx` |
| FR4.4 the text for readers | `src/domain/analysisText.test.ts`, `ArticleView.test.tsx` |
| FR4.5 source as author | `ArticleView.test.tsx`, `articleHandler.test.ts` |
| FR5.1 to FR5.4 statement, facts and references | `ArticleSources.test.tsx`, `analysis_review.test.sql` |
| FR5.5 label and search | `src/components/components.test.tsx`, `analysis_review.test.sql` |
| FR5.6 lead story | `articleHandler.test.ts` |
| FR6.1 to FR6.3 own articles | `ArticleSources.test.tsx`, `PublishPanel.test.tsx`, `analysis_review.test.sql` |
| NFR1 who may do what, no notes or names to readers | `analysis_review.test.sql`, `editor_tool.test.sql` |
| NFR2 malformed addresses never become links | `ArticleSources.test.tsx`, `feedHandler.test.ts` |
| NFR3 axe, keyboard, screen sizes, both languages | `cypress/e2e/analyses.cy.ts`, `cypress/e2e/article.cy.ts` |
| NFR4 no editor code on public pages | `src/architecture.test.ts` |

FR7 is documentation. NFR5 is checked with the local database trial and at release. NFR6 is this table.

## Coverage

The project has an 80% line coverage floor in `vitest.config.ts`, measured in `src/`. Build and Test checks it on the full test suite. It must not be lowered. The commands above do not measure coverage.

## Stand-ins

- Page tests replace `../resources/editorialResource` with `vi.mock`. Resource tests replace the Supabase client.
- The handlers get their data access as a parameter. Tests pass their own.
- Cypress uses the stand-in for Supabase in `cypress/support/`. No test calls Riksdagsmonitor or another real service.

## Test data

Invented analyses in the feed's format, with an id such as `2026-12-15-testanalys`, invented editors and `example.org` addresses. Database tests run in one transaction that is rolled back.
