# Code plan: a privacy policy (US-1002)

## Summary

- Builds: the page `/integritetspolicy` in Swedish and English, the links to it, and an error log without search words
- Touches: a new page and its text, the footer, the menu, `/skribenter`, the share preview, `supabase/functions/_shared/articleHandler.ts`, and the site checks in `ci.yml` and `monitor.yml`
- Tests: about 8 new unit tests, existing tests updated, and 1 new browser test file

No new packages and no change to the database. Order: test-after. Existing tests stay green.

## Design

- **The text stands in one place,** `src/domain/privacyPolicy.ts`, with `version`, `appliesFrom` and both languages, in the same form as the editorial line (title, introduction, sections with an optional text and points). It is copied word for word from "Wording" in `requirements.md`. A comment there says that a change which makes a statement untrue must change the text, raise the version and set a new date (NFR1).
- **One component shows both texts.** The part of `EditorialLinePage.tsx` that shows title, introduction and sections moves to `src/components/TextPage.tsx`, and both pages use it. The editorial line looks and works as before.
- **Links in the text:** `TextPage` makes the contact address and `imy.se` into links wherever they stand in the text. Only those two exact strings, no general link detection. The address in the text comes from `CONTACT_EMAIL`.
- **Short texts** are in `src/i18n/dictionaries.ts`: `privacy.title`, `privacy.description`, `privacy.invitationLink`. The title is also the label of the links in the footer and the menu.
- **Date:** `appliesFrom` is `2026-12-29`, shown in the way the site already writes dates. If the deployment is on another day, it is changed before the merge.
- **The error log:** for a request with search words (`q`), and for `saved` as today, only the error's code is logged. Other requests keep the whole error.

## Steps

- [x] **Step 1: Check the test runner.** Run the unit commands in `unit-test-instructions.md` for the files that already exist, before the change, and note that they are green.
- [x] **Step 2: The error log** (`supabase/functions/_shared/articleHandler.ts`) [US-1002: FR3.1]
- [x] **Step 3: Test for the error log** (`supabase/functions/_shared/articleHandler.test.ts`) [FR3.1]
  - A failing `list` with search words and a failing `search_contributors` log only the code, and the search words are nowhere in what is logged. A failing `list` without search words still logs the whole error.
- [x] **Step 4: The text and the page** (`src/domain/privacyPolicy.ts`, `src/components/TextPage.tsx`, `src/pages/PrivacyPage.tsx`, `src/pages/EditorialLinePage.tsx`, `src/app/navigation.ts`, `src/app/App.tsx`, `src/i18n/dictionaries.ts`) [US-1002: FR1.1 to FR1.4, FR2.3, NFR1]
- [x] **Step 5: The links and the share preview** (`src/app/SiteFooter.tsx`, `src/app/SiteMenu.tsx`, `src/pages/ContributorsPage.tsx`, `src/preview/linkPreview.ts`) [FR2.1, FR2.2, FR2.3]
- [x] **Step 6: Tests for the page, the links and the share preview** (`src/pages/PrivacyPage.test.tsx`, `src/pages/ContributorsPage.test.tsx`, `src/app/App.test.tsx`, `src/preview/linkPreview.test.ts`; `src/pages/EditorialLinePage.test.tsx` stays as it is) [FR1, FR2]
  - The approved statements that bind the company (the controller, the retention times, the rights) are written out again in the test, so that a change to them is noticed. Both languages have the same number of sections and points.
- [x] **Step 7: Browser test** (`cypress/e2e/privacy.cy.ts`, and `cypress/e2e/shell.cy.ts` where it lists the pages) [FR1.4, FR2.1, FR2.2, NFR2]
  - The policy is reached from the footer and from the invitation, shown in both languages also when the content service fails, passes the accessibility check, and has no horizontal scroll at 320, 834 and 1920 px.
- [x] **Step 8: The checks on the live site** (`.github/workflows/ci.yml`, `.github/workflows/monitor.yml`) [NFR3]
  - `ci.yml`: the page is added to the list after a deployment, and its preview title is checked in the way the file already checks titles. `monitor.yml`: one `check_preview` line for "Integritetspolicy".
- [x] **Step 9: Documentation** (`supabase/README.md`, only where it describes what the function logs) [FR3.1]
  - The story's status and ticks are set by the conductor when the work is approved.
- [x] **Step 10: Check the whole.** Types, lint and this work's tests, run at the same time.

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
