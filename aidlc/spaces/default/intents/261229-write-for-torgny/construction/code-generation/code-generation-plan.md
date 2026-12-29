# Code plan: an invitation to write for Torgny (US-0213)

## Summary

- Builds: the invitation on `/skribenter`, in place of the list of contributors
- Touches: `src/pages/ContributorsPage.tsx`, the texts in `src/i18n/dictionaries.ts`, the About link, the share preview, and the removal of the code that fetched the list
- Tests: 4 new component tests, existing tests updated, and 1 browser scenario

No new packages, no change to the database or the server functions. Order: test-after. Existing tests stay green.

## Design

- **The page keeps its address, file and component name.** The menu item is still "Skribenter", and only the content changes. The page fetches nothing, so it has no loading or error state.
- **New texts** under `invitation.*` in both languages, exactly as approved in `requirements.md`. The address line is the existing `report.address`. The About link uses `invitation.title`.
- **Unused code goes:** `useContributors`, `listContributors`, its request type, and the texts `contributors.description`, `contributors.error`, `contributors.empty` and `about.contributors`. `contributors.title` stays, because search uses it.
- **The function's `contributors` action stays.** Open tabs, and an earlier version of the site after a rollback, still call it.

## Steps

- [x] **Step 1: Check the test runner.** Run the unit commands in `unit-test-instructions.md` before the change and note that they are green.
- [x] **Step 2: Data access** (`src/resources/useArticle.ts`, `src/resources/articleResource.ts`) [US-0213: FR1.3]
  - Remove the hook, the request function and its request type.
- [x] **Step 3: Tests for data access** (`src/resources/useArticle.test.tsx`, `src/resources/articleResource.test.ts`) [FR1.3, FR3.4]
  - Remove what tested the list, and keep every other check.
- [x] **Step 4: The page, the texts and what points to it** (`src/pages/ContributorsPage.tsx`, `src/pages/AboutPage.tsx`, `src/i18n/dictionaries.ts`, `src/preview/linkPreview.ts`) [US-0213: FR1.1, FR1.2, FR2.1, FR2.2, FR3.1, FR3.2]
- [x] **Step 5: Tests for the page, the About link and the share preview** (`src/pages/ContributorsPage.test.tsx`, `src/pages/ContributorPage.test.tsx`, `src/pages/AboutPage.test.tsx`, `src/preview/linkPreview.test.ts`, `src/app/App.test.tsx`) [FR1 to FR3]
  - The approved wording is written out again in the test, so that a change to it is noticed. The list tests in `ContributorPage.test.tsx` go; its profile tests stay.
- [x] **Step 6: Browser scenario** (`cypress/e2e/contributor.cy.ts`) [acceptance scenarios, NFR1, NFR2]
  - The invitation in both languages, also when the content service fails, with the accessibility check and the three widths. The profile is opened by its own address.
- [x] **Step 7: Documentation** (`docs/epics/EPIC-02-contributor-publishing.md`) [project rule]
  - The decisions Q1 to Q3 are noted at US-0213. Status and ticks are set when the work is approved.
- [x] **Step 8: Check the whole.** Types, lint and this work's tests, run at the same time.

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
