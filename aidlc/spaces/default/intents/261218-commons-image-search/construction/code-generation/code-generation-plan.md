# Code Generation Plan: find an image on Wikimedia Commons (US-0614)

Branch: `us-0614-commons-images`. No new npm dependency. Database and function tests run in CI on a pull request: there is no Docker on this machine.

## Steps

1. ✅ **Database** (`supabase/migrations/20261224090000_commons_images.sql`) [FR3.2, NFR4]
   - Add `lead_image_source_url` (text, null, must start with `https://commons.wikimedia.org/`) to the article and its working and published versions, wherever `lead_image_credit` lives today.
   - Carry it through the editor save, get and publish functions and the public article read, the same way as `lead_image_credit`.
   - Let image-help AI costs count in the month's AI cost: either a small `editorial.image_help_runs` table, which `editorial.draft_cost()` adds to, or rows in the existing run record if it fits without breaking it.
   - Add a function the server function calls to check the budget and record a cost.
   - pgTAP tests go in `supabase/tests/commons_images.test.sql`.
2. ✅ **Commons and AI logic** (`supabase/functions/_shared/commons.ts`, `supabase/functions/_shared/imageHelp.ts`) [FR1.2–FR1.5, FR3.1, FR4.1–FR4.4, FR5.1, NFR2, NFR3]
   - Build the Commons search request:
     - namespace 6 (files only), up to 12 results with an offset to fetch more
     - `prop=imageinfo` with `url`, `size`, `mime` and `extmetadata`, and a thumbnail at 1600 px
   - Read each result's licence and author:
     - The free set is public domain, CC0, CC BY and CC BY-SA, in any version.
     - Markup is stripped from the author.
     - A result is unavailable when its licence or author cannot be read.
   - Build the credit text and the Commons page link.
   - Fetch a picked file only from `https://upload.wikimedia.org/`, without following redirects to other hosts, accepting only JPEG, PNG or WebP up to 15 MB.
   - Retry once when Commons answers "too busy" or 5xx.
   - AI prompts for search words (from headline and lead) and alt text (from title, description and a small thumbnail). Commons text is passed as data.
   - Use the small model `claude-haiku-5-5`, check the budget and record the cost.
   - Unit tests in Deno: `commons.test.ts` and `imageHelp.test.ts`.
3. ✅ **Server function** (`supabase/functions/commons-images/index.ts`, `deno.json`) [FR2.1, NFR1, NFR2]
   - Same caller check, CORS and error shape as `write-draft`.
   - Actions:
     - `search`: words and offset
     - `pick`: one file, which is copied into the `images` bucket as WebP or JPEG; the answer is its address, credit, Commons link and AI alt text
     - `suggest`: article id, answers search words
   - Sends `User-Agent: Torgny/1.0 (https://torgnymagasin.se)`.
   - Add it to the CI deploy step and to `supabase/config.toml` like `write-draft`.
4. ✅ **Editor tool** (`src/editorial/CommonsSearch.tsx`, `ArticleFields.tsx`, `BodyField.tsx`, `formatting.ts`, `model.ts`, `texts.ts`, `src/resources/editorialResource.ts`) [FR1.1, FR2.2–FR2.4, FR3.4, FR4.4, FR5.2, NFR5, NFR6]
   - A search dialog using the existing `Dialog`, with:
     - suggested words as buttons
     - results as a list of radio-like buttons, each labelled with title, author and licence
     - "Fler resultat"
     - errors with a try-again button
   - The lead image fields get the new Commons link field, shown read-only with a remove action.
   - In the body image format, the credit can carry the link. Existing text parses the same.
   - Swedish and English texts.
5. ✅ **Public page** (`src/domain/article.ts`, `src/components/ArticleView.tsx`, body image rendering, `supabase/functions/articles`) [FR3.3, FR3.4, NFR7]
   - When there is a source link, the credit is a link to it, with `rel="noopener"` and opening in the same tab.
   - Without one, it looks exactly as today.
6. ✅ **Tests and docs** [NFR7]
   - One Vitest test for each new behaviour in the editor tool and on the public page.
   - Deno tests for the shared logic.
   - pgTAP for the database.
   - The existing suites stay green.
   - Update `supabase/README.md` with the new function.

7. ✅ **Fix pgTAP test 16** (`supabase/tests/commons_images.test.sql`) [NFR4], loop-back 1 from Build and Test
   - Read `editorial.draft_cost()` in its own statement, after `image_help_start` and before `image_help_finish`.
   - Today it is read in the same statement that books the run, so the `stable` function sees the statement's starting snapshot and returns 0.
   - No production code changes.

## Not done

Other image sources. AI picking an image. Images attached automatically to AI drafts.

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
