# Unit test instructions

## Framework

Vitest with Testing Library and jsdom, already set up in `vitest.config.ts` and `src/test/setup.ts`. It also runs the tests in `supabase/functions/_shared/`. This work adds no dependency.

## Run this work's tests

From the project root. Before any change is made:

```bash
npx vitest run supabase/functions/_shared src/editorial src/resources src/architecture.test.ts
```

After the build, the same command covers the new test files too, since they are in the same folders: `supabase/functions/_shared/partyAttitudes.test.ts` and `src/editorial/AttitudesPage.test.tsx`.

The database rules need Docker, which this computer does not have. CI runs them in its "Database tests" job, after `supabase start`:

```bash
npx supabase test db supabase/tests/party_attitudes.test.sql supabase/tests/perspective_drafts.test.sql supabase/tests/editor_tool.test.sql supabase/tests/analysis_languages.test.sql
```

Before that, the migrations and database tests are tried here with PGlite in the session's scratchpad.

## What to test

Minimal strategy: one test per requirement, and at least one normal case per new component. Implement each layer first, then write and run its tests. Access (NFR1) is tested fully.

| Requirement | Test file |
|---|---|
| FR1.1 to FR1.4 what the page shows | `AttitudesPage.test.tsx`, `party_attitudes.test.sql` |
| FR2.1, FR2.2 who may change | `party_attitudes.test.sql`, `AttitudesPage.test.tsx` |
| FR2.3 to FR2.5 the scale and the parties | `partyAttitudes.test.ts`, `party_attitudes.test.sql`, `AttitudesPage.test.tsx` |
| FR2.6, FR2.7 versions | `party_attitudes.test.sql` |
| FR2.8 somebody else has saved | `party_attitudes.test.sql`, `AttitudesPage.test.tsx` |
| FR2.9 unsaved changes | `attitudes.cy.ts` |
| FR3.1 to FR3.4 what the writer gets | `draftHandler.test.ts`, `draftPrompt.test.ts`, `partyAttitudes.test.ts`, `party_attitudes.test.sql` |
| FR4.1 nothing that is written changes | `party_attitudes.test.sql` |
| FR4.2, FR4.3 the version on a piece | `party_attitudes.test.sql`, `DraftPanel.test.tsx` |
| FR5.1, FR5.2 who can read | `party_attitudes.test.sql`, `editor_tool.test.sql` |
| FR5.3 not in the source code | `src/architecture.test.ts` |
| NFR1 access | `editor_tool.test.sql`, `party_attitudes.test.sql` |
| NFR3 axe, keyboard, screen sizes, both languages | `attitudes.cy.ts` |

FR5.4 and FR6 are documentation. NFR2 is checked by the review of the code: the save checks the attitudes before they are stored. NFR4 is checked by the build, the existing architecture test and Lighthouse. NFR5 is checked with the local database trial and at release. NFR6 is this table.

## Coverage

The project has an 80% line coverage floor in `vitest.config.ts`, measured in `src/`. Build and Test checks it on the full test suite. It must not be lowered. The command above does not measure coverage.

## Stand-ins

- The handler gets sign-in, data access, writer and log as parameters. Tests pass their own. No test calls the AI service.
- Page tests replace `../resources/editorialResource` with `vi.mock`. Resource tests replace the Supabase client.
- Cypress uses the stand-in for Supabase in `cypress/support/`.

## Test data

Invented attitudes, never Torgny's own, with a comment that says so. Invented editors and `example.org` addresses. Database tests run in one transaction that is rolled back.
