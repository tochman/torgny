# Unit test instructions

## Framework

Vitest with Testing Library and jsdom, already set up in `vitest.config.ts` and `src/test/setup.ts`. It also runs the tests in `supabase/functions/_shared/`. This work adds one development dependency, `@anthropic-ai/sdk`, which `npm ci` installs.

## Run this work's tests

From the project root. Before any change is made:

```bash
npx vitest run supabase/functions/_shared src/domain src/components src/pages src/editorial src/resources src/architecture.test.ts
```

After the build, the same command covers the new test files too, since they are in the same folders. New files in `supabase/functions/_shared/`: `editorialLine.test.ts`, `draftPrompt.test.ts`, `draftFormat.test.ts`, `claudeWriter.test.ts` and `draftHandler.test.ts`. New files in `src/`: `pages/EditorialLinePage.test.tsx`, `editorial/AnalysisDraft.test.tsx` and `editorial/DraftPanel.test.tsx`.

The database rules need Docker, which this computer does not have. CI runs them in its "Database tests" job, after `supabase start`:

```bash
npx supabase test db supabase/tests/perspective_drafts.test.sql supabase/tests/analysis_review.test.sql supabase/tests/source_analyses.test.sql supabase/tests/editor_tool.test.sql
```

Before that, the migrations and database tests are tried here with PGlite in the session's scratchpad.

## What to test

Minimal strategy: one test per requirement, and at least one normal case per new component. Implement each layer first, then write and run its tests. Access (NFR1), the budget (FR7.3) and the failures (NFR4) are tested fully.

| Requirement | Test file |
|---|---|
| FR1.1 nothing before approval | `editorialLine.test.ts`, `draftHandler.test.ts`, `EditorialLinePage.test.tsx` |
| FR1.2 to FR1.5 the line, its page and its version | `editorialLine.test.ts`, `EditorialLinePage.test.tsx`, `AboutPage.test.tsx`, `draftPrompt.test.ts` |
| FR2.1 to FR2.7 asking, states, one at a time, giving up | `perspective_drafts.test.sql`, `draftHandler.test.ts`, `AnalysisDraft.test.tsx` |
| FR3.1 to FR3.4, FR3.6 to FR3.8 material, pointers, rules and formatting | `draftPrompt.test.ts`, `draftFormat.test.ts`, `draftHandler.test.ts` |
| FR3.5 claims for the editor | `DraftPanel.test.tsx` |
| FR4.1 to FR4.6 the article, the mark and publishing | `perspective_drafts.test.sql`, `ArticleListPage.test.tsx`, `PublishPanel.test.tsx` |
| FR5.1 to FR5.3 what readers see | `ArticleView.test.tsx`, `ArticleSources.test.tsx`, `perspective_drafts.test.sql` |
| FR6.1 to FR6.4 flags | `perspective_drafts.test.sql`, `DraftPanel.test.tsx` |
| FR7.1 to FR7.4 cost and budget | `claudeWriter.test.ts`, `draftHandler.test.ts`, `perspective_drafts.test.sql`, `AnalysisDraft.test.tsx` |
| NFR1 who may do what | `perspective_drafts.test.sql`, `editor_tool.test.sql`, `draftHandler.test.ts` |
| NFR2 outside text and faulty answers | `draftPrompt.test.ts`, `draftFormat.test.ts` |
| NFR3 what is sent and logged | `draftPrompt.test.ts`, `draftHandler.test.ts`, `src/architecture.test.ts` |
| NFR4 failures of the AI service | `claudeWriter.test.ts`, `draftHandler.test.ts` |
| NFR5 axe, keyboard, screen sizes, both languages | `cypress/e2e/analyses.cy.ts`, `article.cy.ts`, `about.cy.ts` |

FR8 is documentation. NFR6 is checked by the build, the existing architecture test and Lighthouse. NFR7 is checked with the local database trial and at release. NFR8 is this table. That the draft is fair and well written (FR3.6, FR3.7) cannot be tested by code: the tests check that the instructions demand it.

## Coverage

The project has an 80% line coverage floor in `vitest.config.ts`, measured in `src/`. Build and Test checks it on the full test suite. It must not be lowered. The command above does not measure coverage.

## Stand-ins

- `claudeWriter.test.ts` uses Anthropic's real library with a fake `fetch` that streams prepared answers. No test has a key or calls the AI service.
- The handler gets sign-in, data access, writer, time and log as parameters. Tests pass their own.
- Page tests replace `../resources/editorialResource` with `vi.mock`. Resource tests replace the Supabase client.
- Tests that depend on the editorial line being approved or not pass a line of their own, so that they hold both before and after the approval.
- Cypress uses the stand-in for Supabase in `cypress/support/`.

## Test data

Invented analyses in the feed's format, with an id such as `2026-12-15-testanalys`, invented editors and `example.org` addresses. Database tests run in one transaction that is rolled back.
