# Code plan: changing a published text (US-0211)

## Summary

- Builds: a page where a writer changes their published text and submits the change, a page where an editor compares, adjusts and publishes it or sends it back, the e-mails about it, and the corrected guidebook and film 4
- Touches: one new migration, the e-mails about texts, `src/resources/`, the writers' and editors' parts of the tool, `docs/guide/` and `public/guide/`
- Tests: 1 new database test file, about 30 new unit tests, 1 new browser test file, and the existing tests for e-mails, pictures, leaving and the guidebook extended

## Settled here

- **A change is stored in a table of its own, one row for each text.** Today's states are not reused: that would close the article for editors, overwrite what they have saved, and look like a text that has been taken down.
- **The history of changes is a table of its own too.** The newest record of a text decides much in the tool today, and a tool that is already open refuses words it does not know.
- **A published change goes the same way as an editor's own:** the same checks, the same kept copy, and the same "Uppdaterad". The correction is saved in the same step, so both happen or neither.
- **No new packages, no new secrets and no new company.**

## New in the database

| What | Why |
|---|---|
| Table `editorial.text_changes`: `text_id`, `state` (draft, waiting, returned), `headline`, `standfirst`, `body`, `lead_image_url`, `lead_image_alt`, `lead_image_credit` | FR1.1 to FR1.4 |
| Its `explanation` | FR2.1 |
| Its `based_on`, a fingerprint of the published text that the change was started from | FR4.2 |
| Its `revision` and `saved_at` | FR4.2, FR5.5 |
| Table `editorial.change_records`: `id`, `text_id`, `kind` (submitted, taken_back, returned, published, closed), `actor`, `at`, `headline`, `comment` | FR3.7, FR4.4, FR4.5 |
| Three kinds of e-mail in `editorial.outgoing_mail`: change_submitted, change_published, change_returned | FR5.1 |

New functions for the writer: `contributor_change`, `contributor_save_change`, `contributor_submit_change`, `contributor_take_back_change`, `contributor_delete_change`. For editors: `editorial_change`, `editorial_save_change`, `editorial_return_change`, `editorial_publish_change`.

## Steps

### Database

- [ ] **Step 1. Check the tools.** Vitest, Cypress and pgTAP as they are set up today. The exact commands are in `unit-test-instructions.md`.
- [ ] **Step 2. The tables and the writer's functions** (FR1, FR2, FR4.2, FR5.3, FR5.4). New migration `20270101090000_published_changes.sql`. Save, submit, take back and delete, only for the writer of a text that is published, with access and accepted terms. A text's answer also says whether there is a change, and when an editor last published a change of their own. A writer can add pictures to a change, with today's limits.
- [ ] **Step 3. The editor's functions** (FR3, FR4.2, FR4.3). Waiting changes come in a list of their own in the answer for Inkommet. Publishing requires an answer about the correction, refuses if the published text or the change is not the one the editor saw, and asks before an editor's unpublished changes are replaced.
- [ ] **Step 4. What happens around it** (FR4.1, FR4.4 to FR4.6, FR1.3, NFR6). Taking down, archiving and removing access take a waiting change back. The nightly cleaning deletes a change 30 days after the access was removed, and the question before a removal says so. Deleting a text or a person's data takes the changes and their history along. The nightly cleaning of pictures keeps those that a change uses. Editors can open a change's pictures only while it waits, and readers never before it is published.
- [ ] **Step 5. The queue of e-mails** (FR5.1, FR5.2). The three new kinds, within the present limits.
- [ ] **Step 6. Database tests.** `supabase/tests/published_changes.test.sql`: each function as a visitor, a signed-in person without the right, another writer and somebody whose access is removed (NFR1, FR1.6); the whole way from start to publication; that the public text, its pictures and its preview are untouched until then (NFR2); and each case in FR4. They run on GitHub with the pull request. Before that, all migrations are tried in an empty database on this computer, as far as it can stand in for Supabase.

### E-mails

- [ ] **Step 7. The words** (FR5.1). `supabase/functions/_shared/textMail.ts`, and the kinds in the files that fetch and send them. All three say that the text is published the whole time.
- [ ] **Step 8. Tests for the e-mails.** `textMail.test.ts` and the tests of the files that send them, in both languages.

### Calls to the database

- [ ] **Step 9. Model and calls.** `src/editorial/contributorModel.ts`, `src/resources/contributorResource.ts` and the editors' resource. Answers that lack the new fields are understood too (C1).
- [ ] **Step 10. Tests for them.** The test files beside each.

### The tool

- [ ] **Step 11. The writer's pages** (FR1, FR2, FR4.2, FR4.4, FR5.3 to FR5.5, NFR3 to NFR5). `MyTextsPage.tsx` and `WriteTextPage.tsx` get the labels, the button and the notices. A new page `ChangeTextPage.tsx` has the fields, the explanation, the comparison and the states waiting, sent back and taken down. The comparison in `VersionsDialog.tsx` is moved out so that both can use it. All words in `texts.ts`, in Swedish and English.
- [ ] **Step 12. Tests for the writer's pages.**
- [ ] **Step 13. The editor's pages** (FR3, FR4.2, FR4.3, NFR3, NFR5). `InboxPage.tsx` lists the changes. A new page `ReviewChangePage.tsx` shows the explanation, the differences, the fields to adjust, the question about a correction, and the buttons to publish and return. The text's history shows the changes too, and the question before an access is removed mentions them.
- [ ] **Step 14. Tests for the editor's pages.**
- [ ] **Step 15. Browser tests.** `cypress/e2e/published-changes.cy.ts`: the writer's and the editor's way by keyboard alone, axe in both languages, and no sideways scrolling from 320 to 1920 pixels (NFR3, NFR4).

### The guidebook and film 4

- [ ] **Step 16. Pictures and text** (FR6.1). The screen is photographed in the finished tool. `docs/guide/guide.html` explains how a published text is changed, and the PDF is printed again.
- [ ] **Step 17. Film 4** (FR6.1, FR6.2, C2). The approved passage of 152 characters is read once by Malin, for about 150 credits. The film, both subtitle files, the script and the length on `/skribenter` are updated. The film is checked from beginning to end.
- [ ] **Step 18. Tests for the guidebook.** `src/guide/guide.test.ts` with the new labels and limits.

### Finishing

- [ ] **Step 19. Written record.** `code-summary.md` and `traceability.json`, and the story's criteria.
- [x] **Step 20. Correct the database test** (NFR1), added after the first run on GitHub. The comparison of the two tables' names and rights says which sorting rules apply, as older tests do.

## Not proved before the release

- The database tests need GitHub, since this computer has no Docker. They run on the pull request, in Build and Test.
- That a real e-mail about a change arrives. Automatic tests send none.

## What the product owner still approves

The finished guidebook and film 4, before anything is published (FR6.2).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Build each part first, one layer at a time from the database to the page, and write and run that layer's tests before the next layer begins, with tests that need a database run in CI on the pull request.",
  "scope": "content-guide",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: chosen by the product owner on 2026-12-30. All 25 earlier code plans worked the same way.\n- **Ordering**: Build each part first, one layer at a time from the database to the page, and write and run that layer's tests before the next layer begins, with tests that need a database run in CI on the pull request.\n- At least 80% of the lines in `src/` are covered, and CI stops below that. The server functions and the database are not counted.\n- Every new database function has access tests that show who may call it and who is refused. We try it as a visitor, as a signed-in person without the right, and as somebody whose right has been removed (these three cases are inferred).\n- Unit and component tests are in Vitest, beside the code. Browser tests are in Cypress, with accessibility checks. Database tests are in pgTAP, one file for each feature.\n- The existing tests stay green. A test that describes the old behaviour is changed only when the approved requirements change that behaviour (inferred).\n- No automatic test calls an outside service such as Claude, Wikimedia or Resend (inferred).\n- Pages are tested in both languages, for accessibility and for sideways scrolling on narrow and wide screens (inferred). Lighthouse in CI holds loading at 2.5 seconds and layout shift at 0.1.\n- When a test fails on macOS but passes in CI, CI decides (inferred). On 2026-12-30 that applied to two older keyboard tests in the editor tool."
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
  "input_sha256": "sha256:a2430643ca7e8f8e08e5a87722f3d854bdf079477feb7ceb8a2e11aa1ad08808",
  "contract_sha256": "sha256:ae6f4b3d718c4aa47ce4925d7e8ca131d8f57f64067a2a65c93083e2fc7f64f9"
}
```
