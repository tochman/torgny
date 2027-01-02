# Code plan: measuring visits with Google Analytics (US-1014)

## Summary

- Builds: a question with no and yes, a link in the footer to change the choice, counting of pages, reading to the end and links to other sites after a yes, and a new version of the privacy policy
- Touches: three new files in `src/lib/` and `src/hooks/`, one new component in `src/app/`, the page frame and footer, the eleven public pages, the privacy policy, and the build step for the live site
- Tests: about 20 new unit tests, 1 new browser test file, and the existing tests for the policy extended

## Settled here

- **Each public page says itself when it is ready.** Titles and articles arrive after the address has changed, so counting on the address alone would give the wrong title. The pages use one hook, `usePublicPage`, which sets the title and counts. Pages that do not exist and the tool do not use it, so they cannot be counted (FR4.3, FR4.6).
- **The address that is sent is the page's own canonical address.** It never has anything after `?` or `#`, so search words cannot follow along (FR4.2).
- **One file talks to Google,** `src/lib/analytics.ts`. Its script is added to the page only after a yes, when the first page is counted (C1, FR4.1).
- **The events are `page_view`, `read_to_end` and `outbound_click`.** `click` is a name that Google reserves.
- **When a visitor withdraws or goes into the tool,** Google's own switch `ga-disable-<ID>` is set, so that its script sends nothing by itself either (FR2.3, FR4.3).
- **The cookies get the time that is left of the 12 months,** and are not renewed (FR5.5).
- **No new packages, and no change in the database or the functions** (C1, C4).

## Steps

### The browser's memory and Google

- [x] **Step 1. Check the tools.** Vitest and Cypress as they are set up today. The exact commands are in `unit-test-instructions.md`.
- [x] **Step 2. The choice** (FR2.1, FR2.4, FR2.5, C2). `src/lib/statisticsChoice.ts`, in the same way as `clapMemory.ts`: answer, date and version of the question under one key, `torgny.statistics`.
- [x] **Step 3. Google Analytics** (FR2.3, FR3, FR4, FR5.5, NFR2, NFR5). `src/lib/analytics.ts`, and the typed setting `VITE_GA_MEASUREMENT_ID` in `src/vite-env.d.ts` and `.env.example`.
- [x] **Step 4. Tests for both.** The test files beside them.

### The pages

- [x] **Step 5. Counting** (FR3.1 to FR3.3, FR4.3, FR4.6). `src/hooks/usePublicPage.ts` in the eleven public pages, the end of the text in `ArticleView.tsx` and `ArticlePage.tsx`, and links to other sites in `Layout.tsx`.
- [x] **Step 6. The question and the footer link** (FR1, FR2.2, NFR3, NFR4). `src/app/StatisticsQuestion.tsx`, `Layout.tsx`, `SiteFooter.tsx`, `app.css` and the words in `dictionaries.ts`.
- [x] **Step 7. Tests for the pages.** `StatisticsQuestion.test.tsx`, `usePublicPage.test.tsx`, and a rule in `architecture.test.ts` that every public page is counted.
- [x] **Step 8. Browser tests** (FR1.4, FR4.1 to FR4.3, NFR2 to NFR4, NFR6). `cypress/e2e/statistics.cy.ts`, with a stand-in for Google's script. Every other browser test starts with a saved no, and none can reach Google.

### The policy and the release

- [x] **Step 9. Version 5 of the privacy policy** (FR6.1, FR6.2). `privacyPolicy.ts` and `PrivacyPage.test.tsx`. It is marked as not approved, which stops a release, until the product owner has approved the text (FR6.3).
- [x] **Step 10. The build** (NFR1, NFR5). `ci.yml`: the real ID only when the live site is built, and a made-up ID for the browser tests and Lighthouse, so that both run with the question showing.
- [x] **Step 11. Google Analytics' settings** (FR5.1 to FR5.4, FR6.4). In the product owner's browser, only what FR5 names, and a look at the data processing terms.
- [x] **Step 12. Written record.** `code-summary.md`, `traceability.json`, and the story's criteria.

## Not proved by the automatic tests

- What Google's real script does, since no automatic test may contact Google (NFR6). It is tried once by hand in a local copy, with everything it tries to send caught before it leaves.
- Speed after a yes. Lighthouse in CI always arrives as a new visitor. It is measured once by hand in Build and Test.

## What the product owner does before the release

- Approves the new text in the privacy policy (FR6.3).
- Accepts Google's data processing terms, if that is not done (FR6.4).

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
