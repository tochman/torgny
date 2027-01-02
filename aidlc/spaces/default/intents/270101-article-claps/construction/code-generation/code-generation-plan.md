# Code plan: clapping for an article (US-0311)

## Summary

- Builds: an icon and a number at the end of every article, where readers clap up to 50 times and can undo it; an editor's switch for a single article; a new version of the privacy policy
- Touches: one new migration, one new server function `claps`, `src/pages/ArticlePage.tsx`, the editor's article page, the privacy policy, and the release and monitor scripts
- Tests: 1 new database test file, about 25 new unit tests, 1 new browser test file, and the existing tests for the policy, the editor's functions and the stand-ins extended

## Settled here

- **The browser sends how many claps the reader has given in all, not how many were added.** The same call twice therefore gives the same result (FR3.2), and nothing extra is stored about each call.
- **Everything goes through the server function.** Visitors cannot call the database functions directly (NFR1).
- **The address comes from the header `CF-Connecting-IP`,** which Cloudflare sets in front of Supabase. `X-Forwarded-For` is not used, since a caller can write it. For IPv6 only the first half of the address counts, since one household has all of the second half. Without an address or a key, no claps are accepted, and the log says why.
- **Hashed addresses are kept for each hour and deleted within 24 hours** by a job that runs every hour (FR5.4).
- **The sum is counted when it is read.** No common counter is stored, so readers who clap at once never wait for each other (NFR6).
- **No new packages and no new company.** One new secret, `CLAP_ADDRESS_KEY`.

## New in the database

| What | Why |
|---|---|
| Table `editorial.article_claps`: `article_id`, `reader_code`, `claps` (1 to 50), `updated_at` | FR1.1, FR1.2, FR5.2. Deleted with the article (FR4.4) |
| Table `editorial.clap_addresses`: `address_hash`, `hour`, `claps` | FR5.3 to FR5.5 |
| Table `editorial.claps_off`: `article_id`, `turned_off_by`, `turned_off_at` | FR4.2, and who and when in the approved mockups |
| Job `clap-addresses-delete`, every hour | FR5.4 |

Functions for the server only: `claps_get`, `claps_save`, `claps_take_back`. For editors: `editorial_claps`, `editorial_set_claps`.

## Steps

### Database

- [x] **Step 1. Check the tools.** Vitest, Cypress and pgTAP as they are set up today. The exact commands are in `unit-test-instructions.md`.
- [x] **Step 2. The tables and functions** (FR1.1, FR1.2, FR1.4, FR2.3, FR2.4, FR3.2, FR4, FR5.2, FR5.4 to FR5.6, NFR1, NFR6). New migration `20270102090000_article_claps.sql`.
- [x] **Step 3. Database tests** (NFR1 and each requirement above). `supabase/tests/article_claps.test.sql`, and the number of editor functions in `editor_tool.test.sql`. They run on GitHub with the pull request.

### The server function

- [x] **Step 4. The function `claps`** (FR1.1, FR1.2, FR1.4, FR4.1, FR5.3, FR5.5). `supabase/functions/_shared/clapsHandler.ts` and `clapsRepository.ts`, `supabase/functions/claps/`, and `supabase/config.jsonc`. It logs no address, no hash and no code.
- [x] **Step 5. Tests for it.** `clapsHandler.test.ts`.

### Calls and the browser's memory

- [x] **Step 6. Calls and memory** (FR1.5, FR1.6, FR3.1, FR3.3, FR3.4, FR5.1, FR5.6). `src/resources/clapsResource.ts` and `src/lib/clapMemory.ts`, in the same way as the reading list. The editor's two calls in `src/resources/editorialResource.ts`.
- [x] **Step 7. Tests for them.** The test files beside each.

### The pages

- [x] **Step 8. The reader's part** (FR1, FR2.1, FR2.2, FR2.5, FR3, FR4.3, NFR2 to NFR5). `src/components/ArticleClaps.tsx`, between the article and "Spara artikeln". It is fetched near the end of the article. Words in `src/i18n/dictionaries.ts`.
- [x] **Step 9. Tests for the reader's part.**
- [x] **Step 10. The editor's switch** (FR4.2, FR4.3). `src/editorial/ClapsSection.tsx` in the side column of `ArticleEditPage.tsx`, with words in `texts.ts`.
- [x] **Step 11. Tests for the editor's switch.**
- [x] **Step 12. Browser tests** (NFR2 to NFR5). `cypress/e2e/article-claps.cy.ts`: keyboard alone, axe in both languages, no sideways scrolling from 320 to 1920 pixels, and the article when the call fails or never answers. The stand-ins for Cypress and Lighthouse answer `claps` too.

### The policy and the release

- [x] **Step 13. Version 4 of the privacy policy** (FR6.1, FR6.2). `src/domain/privacyPolicy.ts` and `PrivacyPage.test.tsx`. It is marked as not approved, which stops a release, until the product owner has approved the text.
- [x] **Step 14. The release and the monitor** (C2, NFR7, A1). `ci.yml` stops before anything changes if `CLAP_ADDRESS_KEY` is missing, deploys `claps`, and asks it whether it has a key and sees an address. The monitor asks the same. Neither leaves a clap behind.
- [x] **Step 15. Written record.** `supabase/README.md`, `code-summary.md`, `traceability.json`, and the story's criteria.

## Not proved before the release

- The database tests need GitHub, since this computer has no Docker. They run on the pull request, in Build and Test.
- That Supabase passes on Cloudflare's header (A1). Its documentation does not say so. The release asks the live function, and if no address is seen, no claps are accepted and the release check fails.

## What the product owner does before the release

- Approves the new text in the privacy policy (FR6.2).
- Sets `CLAP_ADDRESS_KEY` in Supabase (C2).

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
