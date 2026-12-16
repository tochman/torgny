# Code Generation Plan

## Summary

- Builds: a link between the Swedish and English version of a published analysis, and coverage area Sweden on articles made from Riksdagsmonitor's analyses
- Touches: one new database migration, `supabase/functions/` (articles), `src/domain/article.ts`, `src/components/`, `src/i18n/dictionaries.ts`, and their tests
- Tests: about 12 new or extended tests: database, unit, the whole chain against a real Supabase, and Cypress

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

## Steps

- [ ] **Step 1: Start from the new `main`.** Create the local branch `feature/analysis-languages`, commit this work's documents and merge `origin/main` with pull request 22 into it. Keep both sides of the stories and of the notes about the code. Nothing is pushed. (Constraints)
- [ ] **Step 2: Check the test runner.** Run the unit tests on the merged code, before any change, so that a later failure can be told from an old one. (NFR4)
- [ ] **Step 3: Database, implement.** A new migration after `20261219090000_perspective_drafts.sql`:
  - the column `coverage_area` on `editorial.sources`, empty or one of the three known areas, with `sverige` for Riksdagsmonitor (FR2.1, FR2.2; US-0706)
  - `editorial_prepare_analysis` and `draft_finish` give a new article its source's coverage area, and leave an existing article's alone (FR2.1, FR2.3; US-0706)
  - the field `id` in the `analysis` part of what `editorial.provenance` gives, so that the two languages can be recognised as the same analysis (FR1.1; US-0705)
  - the same `id` on articles that already publish an analysis, without changing when they were updated (FR1.5; US-0705)
- [ ] **Step 4: Database, tests.** pgTAP: the coverage area of both kinds of article, a source without one, an existing article moved to a new version, the id in the provenance, and that a published article is not marked as changed. They run in CI, since this machine has no Docker. (FR1.5, FR2.1 to FR2.3)
- [ ] **Step 5: The function `articles`, implement.** `get` also returns the published article with the same analysis in another language: its address, title and language, or nothing. It is looked up at each request, only among published articles, and only for an external analysis. (FR1.1, FR1.3, FR1.4, NFR1; US-0705)
- [ ] **Step 6: The function `articles`, tests.** Unit tests with both languages, with one language, with an unpublished other version, with different versions of the analysis, and with two of Torgny's own articles that build on the same analysis. (FR1.1, FR1.3, FR1.4, NFR1)
- [ ] **Step 7: The site, implement.** The article page shows the link before the text, with the other article's title, worded as the same analysis in the other language, in both interface languages. The site works as before when the answer has no such field. (FR1.1, FR1.2, NFR2, NFR3; US-0705)
- [ ] **Step 8: The site, tests.** Unit tests of the mapping and of the link with its wording. One Cypress test goes from one language to the other and checks accessibility. European coverage in Swedish is added to an existing filter test. (FR1.1, FR1.2, NFR2, NFR4; US-0706 AC4)
- [ ] **Step 9: The whole chain.** The test against a real Supabase publishes both languages of one analysis, checks the links and the coverage area, and takes one down. It runs in CI. (NFR4)
- [ ] **Step 10: Documentation.** `supabase/README.md` and the description of how to add a source say how the coverage area is set. US-0705 and US-0706 get the decisions and what Torgny needs from Riksdagsmonitor. Their criteria are ticked when the code is approved. (FR3.1 to FR3.3)

## Not changed

- `editorial.sources_changed` needs no change: the id is put on published articles in the same migration.
- No new dependency and no new setting.
