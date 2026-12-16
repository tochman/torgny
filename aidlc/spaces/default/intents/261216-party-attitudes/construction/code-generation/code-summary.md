# Code Summary: Torgny's attitude to the parties in the editor tool (US-0713)

## Result

The product owner can change Torgny's attitude to each party on a page in the editor tool. Every save is a new version. Claude writes the next draft from the newest version, and nothing that is already written changes. All 18 steps of the plan are done. Nothing is committed or released.

## Files

**Created**

- `supabase/migrations/20261222090000_party_attitudes.sql`: the versions, the right to change them, and the functions that read and save
- `src/editorial/AttitudesPage.tsx` and `src/editorial/attitudesModel.ts`: the page and the checks of the database's answers
- Tests: `supabase/tests/party_attitudes.test.sql`, `supabase/functions/_shared/partyAttitudes.test.ts`, `src/editorial/AttitudesPage.test.tsx`, `cypress/e2e/attitudes.cy.ts`

**Changed**

- The writer, in `supabase/functions/_shared/`: `partyAttitudes.ts` (no attitudes any more, only the parties and the scale), `draftPrompt.ts`, `draftHandler.ts`, `draftRepository.ts`, `editorialLine.ts` (comment only), `draftTestData.ts` and their tests
- The tool, in `src/editorial/`: `AnalysisDraft.tsx`, `DraftPanel.tsx`, `EditorialApp.tsx`, `analysisModel.ts`, `model.ts`, `paths.ts`, `texts.ts`, `useLoaded.ts` and tests
- `src/resources/editorialResource.ts` and its test, `src/domain/editorialLine.ts` (comment only), `src/architecture.test.ts`, `src/test/editorialFactories.ts`, `cypress/support/editorialStub.ts`
- `supabase/tests/`: `editor_tool.test.sql`, `perspective_drafts.test.sql`, `feed.integration.test.ts`
- `supabase/README.md` and the story in `docs/epics/EPIC-07-political-intelligence-and-analysis.md`

## Key decisions

- **The attitudes are only in the database.** They are removed from the source code. A test fails if a source file gives a party a step again, and it names only the file, since the logs are public. Git history and older documents are left as they are.
- **Changing takes a right of its own.** It is given with one line in Supabase's SQL editor, and goes away when an editor is removed. Other editors see the attitudes as text, and who can change them.
- **No draft without attitudes.** Until all eight are saved, the tool says so and links to the page. No money is spent.
- **A draft records its version.** The instructions to the writer are finished before the draft starts, so a later change cannot reach it. Drafts from before this work show that the version is not recorded.
- **Saving the same attitudes again makes no new version.** If somebody else has saved since the page was opened, nothing is written over.
- **The order of a release does not matter.** The `write-draft` that is live today keeps working after the database change.

## Tests

| Check | Result |
|---|---|
| Lint and type check | Passed |
| Unit tests | 947 passed in 58 files; 96.97% of lines covered |
| Database tests | 426 passed in 10 files, run locally in PGlite |
| Migration on a database that already has drafts | 9 of 9 checks passed |
| Build | Passed |
| Browser tests (Cypress) | 134 of 135 passed in the full run. The one failure was a fault in the new test, which passed (9 of 9 in its file) after it was corrected. The other nine files were not run again |
| Lighthouse | Passed on 3 pages |

The unit tests, database tests, lint and type check were run a second time after the build, with the same result.

**Written but not run in this stage**

- `supabase/tests/feed.integration.test.ts` needs Docker, which is not available here. CI runs it.

**Not covered by a test**

- Two saves at exactly the same moment. A lock on the table handles them, but the local database has only one connection.

The local database tests run on PostgreSQL 19. CI runs them on version 17, which is the live version.

## Deviations from the plan

- The story's actor is "the product owner" instead of "an editor", and one criterion is added: other editors can read but not change, and see who can.
- The test that keeps the attitudes out of the source code also covers the migrations and the seed data.
- Some plan boxes were ticked, and two SQL test files changed, with shell commands instead of the file tools.

## Before the first draft after the release

1. Give the product owner the right, in Supabase's SQL editor (see `supabase/README.md`).
2. The product owner chooses all eight attitudes at `/redaktion/partier` and saves.
