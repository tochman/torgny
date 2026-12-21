# Code Generation Plan: compare and restore article versions (US-0609)

## Summary

- Builds: a dialog in the article's history where editors compare kept versions with the text in the form, and put one back in the form
- Touches: one new database function, `src/editorial/` (new `versions.ts` and `VersionsDialog.tsx`), `src/resources/editorialResource.ts`, docs
- Tests: about 15 unit and component tests, one pgTAP file and one browser scenario

No new npm dependency, table or column. Order of work: test-after, each layer followed by its tests. Existing suites stay green.

## Design

- **One read function.** `public.editorial_versions(p_id uuid)` returns every kept version of an article with its content, newest first. It is called when the editor presses the button, not when the page loads. Restoring needs no database code: `editorial_save` does the rest.
- **One dialog.** The section "Historik" gets a button, "Jämför med tidigare versioner". The dialog has a list to choose a version from, the comparison, and the button to restore.
- **Own word comparison.** A longest-common-subsequence over paragraphs, then over words in the paragraphs that changed. About 50 lines, so no library.

## Steps

- [ ] **Step 1: Check the test runner.** Run this work's test command from `unit-test-instructions.md` for the two test files that already exist, and record that they pass before anything changes.
- [ ] **Step 2: Database** (`supabase/migrations/20261225090000_article_versions.sql`) [US-0609: FR1.1, FR1.2, FR1.3, FR2.5, NFR1]
  - `public.editorial_versions(p_id uuid) returns jsonb`: `stable`, `security definer`, empty `search_path`, first line `perform editorial.require_editor();`.
  - Answers a list, newest first by event `id`, of the rows in `editorial.article_events` whose `content` is not null: `id`, `action`, `at`, `publish_at`, `actor` (the editor's name, or null) and `content` without `provenance`. An unknown article gives an empty list.
  - Revoke from `public` and `anon`, grant to `authenticated`, as the other functions do. Add a comment on the function.
- [ ] **Step 3: Database tests** (`supabase/tests/article_versions.test.sql`, `supabase/tests/editor_tool.test.sql`) [FR1.1, FR1.2, FR1.3, NFR1]
  - Two publications give two versions in the right order, with action, name and text. An ordinary save and an unpublication give none.
  - Somebody who is not an editor is refused, and `anon` has no right to run it. An archived article's versions can be read.
  - Raise the count of functions in `editor_tool.test.sql` from twenty-four to twenty-five. Written here, run in CI.
- [ ] **Step 4: Model and resource** (`src/editorial/model.ts`, `src/resources/editorialResource.ts`) [FR1.1, FR2.5, NFR5]
  - Move the reading of the article's fields out of `toEditorialArticle` into a shared helper. Add `ArticleVersion` and `toArticleVersions`, where a field missing from an old copy is read as empty.
  - `listArticleVersions(id)` calls `editorial_versions`.
- [ ] **Step 5: Tests for model and resource** (`src/resources/editorialResource.test.ts`, `src/test/editorialFactories.ts`) [FR2.5, NFR5]
  - Exact arguments, the mapping, an old copy without `lead_image_source_url`, a refused call, and that no text is logged.
- [ ] **Step 6: Comparison and restore rules** (`src/editorial/versions.ts`, no React) [FR2.2, FR2.4, FR3.3, FR3.4, NFR4]
  - `diffText(before, after)`: pieces marked `same`, `removed` or `added`. Equal starts and ends are skipped first. A changed part too large to compare word by word is shown as removed and added whole, with a comment that names the limit.
  - `restoredContent(version, current, options)`: what goes in the form, and what was kept or left empty.
    - Address and label (origin) always stay. The format, and with it the pair, stays on a piece written with AI.
    - A contributor or paired article that can no longer be chosen becomes empty. If the list of contributors could not be fetched, the contributor is kept as it was in the version, because nothing says that it is gone.
    - The pair is empty unless the format is `opposing_view`.
- [ ] **Step 7: Tests for the rules** (`src/editorial/versions.test.ts`) [FR2.2, FR3.3, FR3.4, NFR4]
  - Changed, added and removed words, equal texts, an empty side, each kept or emptied field, and two entirely different texts of 5,000 words within 1 second.
- [ ] **Step 8: The dialog and the page** (`src/editorial/VersionsDialog.tsx`, `src/editorial/ArticleEditPage.tsx`, `src/editorial/texts.ts`) [FR1.1, FR1.2, FR2.1–FR2.6, FR3.1–FR3.6, FR4.1, NFR2, NFR3]
  - The button is shown in "Historik" for every stored article, also an archived one. Without versions the dialog says that nothing has been published yet.
  - The dialog fetches the versions, and the article list when a pair must be named. A failure shows the existing error with a button to try again.
  - Headline, standfirst and body as marked text: `<del>` struck through and `<ins>` underlined on a highlight, each with hidden words for screen readers. Other differing fields as before and after, in words, with a removed contributor or article described as removed. When nothing differs, the dialog says so.
  - "Lägg tillbaka den här versionen" is hidden for an archived article and an external analysis, with a line saying why.
  - It asks first with `ConfirmDialog` when the form has unsaved changes, or when its text is not the same as any kept version. The second case covers saved changes that are not published, also after the article was taken down.
  - Restoring closes the dialog, puts the content in the form as unsaved changes, and shows a message saying that it is not saved yet and what was kept or left empty. The message goes away at the next save. The saved revision is not changed, so a conflict is still refused.
  - All texts in Swedish and English, with keys starting `versions.`: `restore.*` belongs to the archive. `data-testid` on every control.
- [ ] **Step 9: Tests for the dialog and the page** (`src/editorial/VersionsDialog.test.tsx`, `src/editorial/ArticleEditPage.test.tsx`, `cypress/support/editorialStub.ts`, `cypress/e2e/editor.cy.ts`) [FR1.1–FR4.1, NFR2, NFR3]
  - As listed in `unit-test-instructions.md`. The browser scenario compares, restores and saves, with axe on the open dialog. It runs in CI.
- [ ] **Step 10: Documentation** (`docs/epics/EPIC-06-editorial-operations-and-moderation.md`, `supabase/README.md`) [FR5.1]
  - EPIC-06: replace the decision "the tool does not show the copies". The story's status stays in progress, and says what is left.
  - `supabase/README.md`: "Recover a text" points to the tool first and keeps the query. Add the new migration to the list. These two files are changed because FR5.1 asks for it.
- [ ] **Step 11: Check everything.** Types, lint, format, and this work's tests, run side by side.
- [x] **Step 12: Repair two tests, after Build and Test** (`src/editorial/versions.test.ts`, `cypress/e2e/editor.cy.ts`) [NFR3, NFR4]
  - Move the check that two texts of 5,000 words take less than 1 second to a Cypress test, which runs in a browser without coverage measurement. The limit stays. Vitest keeps the check of the result, for 5,000 and 20,000 words.
  - In the test of four widths, scroll to `version-field-topic` before checking that it is visible.
  - No app code changes.

## Not done

- No record in the history that a text was restored, no comparison between two old versions, no copies of ordinary saves, no linked language versions (US-0103). See `requirements.md`, Out of scope.
- All versions are fetched at once. If an article ever gets so many that this is slow, fetch the content one version at a time.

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
