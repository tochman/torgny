# Code generation plan: change the attitudes to the parties in the editor tool

## Summary

- Builds: a page in the editor tool where the product owner changes Torgny's attitude to each party, with every version kept, and a writer that reads the newest version from the database
- Touches: one new migration, the function `write-draft` and its files in `supabase/functions/_shared/`, the tool in `src/editorial/` and `src/resources/`, and the story documents
- Tests: about 20 new unit tests, one new database test file, and one new Cypress test file

No document, test or migration in this work says what Torgny's attitude to a party is. Tests use invented ones and say so.

## Design choices

- **One row for each version, with all eight attitudes in it.** The version is a number that goes up by one. The newest row is the one that applies. *Alternative rejected:* one row for each party and change, which makes it harder to say which set of attitudes a draft was written from.
- **The attitudes are stored as steps on the scale, not as sentences.** The words in Swedish and English stand in one file that both the tool and the writer read. The writer gets lines of the same kind as today (FR3.4).
- **The attitudes get a version number of their own.** The editorial line keeps its number, which from now on covers only the text that readers see.
- **The writer gets the attitudes together with the analysis**, in the call that it makes before anything else. The number of that same version is recorded with the draft. The instructions are finished before the draft starts, so a later change cannot reach it (FR3.1, FR3.2).
- **The right to change is a column on the editor.** A person whose access is removed also loses the right, so that it does not come back by itself if they are added again (FR2.1).
- **An editor without the right gets an answer of its own**, `not_allowed`, and not the refusal that shuts people out of the tool.

### How some cases behave

- **Saving the same attitudes as the newest version** makes no new version and is answered as saved. This also covers a save that is sent twice after a lost answer (FR2.7).
- **Two saves at the same moment** wait for each other. The second is told that somebody else has changed the attitudes (FR2.8).
- **Before anything has been saved** the page says so, every choice is empty, and no draft can be started (FR3.3).
- **The order of the parties** in what the writer gets becomes the same as on the page. Today it follows the attitudes.

## Steps

### Start

- [x] **Step 1: Check the test runner.** Run the first command in `unit-test-instructions.md` on the unchanged code.

### Database

- [x] **Step 2: Add the table and the columns** in `supabase/migrations/20261222090000_party_attitudes.sql`.
  - `editorial.party_attitudes`, one row for each version (FR1.4, FR2.6), with row security on, no policies and no access for any role (NFR1):
    - `version`, the key (FR2.6, FR4.2)
    - `attitudes`, the step for each of the eight parties (FR1.1, FR2.3 to FR2.5)
    - `saved_by` and `saved_at` (FR1.2, FR1.4)
  - `editorial.editors.may_change_attitudes`, false from the start (FR2.1)
  - `editorial.draft_runs.attitudes_version`, empty for drafts from before this work (FR4.2, FR4.3)
- [x] **Step 3: Add the right** (FR2.1, FR2.2).
  - `editorial.allow_attitudes(p_email, p_allowed)`, run only in Supabase's SQL editor, gives or removes it.
  - `editorial.remove_editor` also removes it.
- [x] **Step 4: Add two functions for the tool**, protected as the existing ones.
  - `editorial_attitudes()`: whether the caller may change the attitudes, who may, and all versions with the newest first (FR1.1 to FR1.4).
  - `editorial_save_attitudes(p_version, p_attitudes)`: outcomes `saved` (with the same content as above), `not_allowed`, `problems` (a party without an attitude) and `conflict` (who and when). An unknown party or step is refused. A refused save never writes the attitudes to a log (FR2.1, FR2.4 to FR2.8, NFR2).
- [x] **Step 5: Change the functions for the writer and the article** from their latest version. Everything not named here stays as it is.
  - `draft_material`: add `attitudes` with the version and the steps, or null when there are none (FR3.1, FR3.3).
  - `draft_start`: one more parameter, `p_attitudes_version`, which may be left out, so that the function that is live during the release still works (FR4.2, NFR5).
  - `article_json`: add `attitudes` to `draft`, with the version and the time it was saved, or null (FR4.2, FR4.3).
- [x] **Step 6: Write the database tests** in `supabase/tests/party_attitudes.test.sql`: who may read and change; the right and its removal; each outcome; versions that stay; a draft that keeps its version after a change; nothing changed in articles; no version of the attitudes in what readers get (FR5.2). Change the expected answers and the number of functions (19 to 21) in `editor_tool.test.sql` and `perspective_drafts.test.sql`.
- [x] **Step 7: Try all migrations and database tests locally** with PGlite in the session's scratchpad, also on a database that already has drafts. CI runs the real tests.

### The writer

- [x] **Step 8: Change `partyAttitudes.ts`** in `supabase/functions/_shared/`: take out the attitudes, and put in the eight parties, the seven steps, their words in both languages, and the function that makes the lines for the writer (FR2.3, FR2.5, FR3.4, FR5.3).
- [x] **Step 9: Pass the attitudes along** in `draftRepository.ts`, `draftHandler.ts` and `draftPrompt.ts`. Without them the answer is `no_attitudes`, before anything is started or charged (FR3.1 to FR3.3).
- [x] **Step 10: Change and run the unit tests** for steps 8 and 9. In `editorialLine.test.ts`, the fingerprint covers the public text only, and the lists of attitudes are removed.

### The editor tool

- [x] **Step 11: Add the data layer**: `src/editorial/attitudesModel.ts`, two calls in `src/resources/editorialResource.ts`, the version on a draft in `src/editorial/model.ts`, and the answer `no_attitudes` in `analysisModel.ts`.
- [x] **Step 12: Add the page** `/redaktion/partier` in `src/editorial/AttitudesPage.tsx`, with its link in the menu: a choice for each party, or text for an editor without the right; who changed last and when; earlier versions; the notice when somebody else has saved; and the question before unsaved changes are left (FR1.1 to FR1.4, FR2.3, FR2.4, FR2.8, FR2.9).
- [x] **Step 13: Show the version** in `DraftPanel.tsx`, or that it is not recorded (FR4.2, FR4.3), and say in `AnalysisDraft.tsx` when the attitudes are missing, with a link to the page (FR3.3).
- [x] **Step 14: Add the texts** in Swedish and English in `src/editorial/texts.ts` (NFR3).
- [x] **Step 15: Write and run the unit tests** for steps 11 to 13. In `src/architecture.test.ts`, check that only the tool uses `partyAttitudes.ts`, and that no source file in the site or the functions gives a party a step on the scale (FR5.3).
- [x] **Step 16: Add the browser tests** in `cypress/e2e/attitudes.cy.ts`, with stand-ins in `cypress/support/editorialStub.ts`: change and save, read without the right, a conflict; axe, keyboard, and widths from 320 to 1920 px (NFR3).

### Documentation and full check

- [x] **Step 17: Update the documentation** (FR6.1). Adjust the criteria of US-0713 to the answers and record its two questions as decided. In `supabase/README.md`, describe the table, the functions, how to give the right and what must be in place before the first draft. The story is marked as done when the work is approved, not here.
- [x] **Step 18: Run everything**: lint, type check, all unit tests with coverage, build, Cypress, and Lighthouse if it can run here. No limit is loosened (NFR4).

## Release and rollback (NFR5)

The release runs the migration, then the functions, then the site. The functions that are live meanwhile keep working with the new database, and the migration changes no article or draft.

After the release, no draft can be written until these are done:

1. The product owner gets the right to change the attitudes, with one line in Supabase's SQL editor.
2. The product owner chooses the eight attitudes on the new page and saves.

To roll back, deploy the previous site and functions and leave the database as it is. The previous function uses the attitudes that were in the code before this work, and saved versions stay.

## Files that were here before this work

Changed because the work needs it: the files named in steps 5, 6, 8 to 13 and 15 to 17, with `EditorialApp.tsx`, `paths.ts` and `useLoaded.ts` in `src/editorial/`, `supabase/tests/feed.integration.test.ts`, and their tests and test data. Earlier migrations are not changed.

## Which step does what

| Story | Steps |
|---|---|
| US-0713 Change Torgny's attitude to the parties in the editor tool | 1 to 18 |

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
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
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
