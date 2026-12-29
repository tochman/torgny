# Code plan: the preview of links shared on Facebook (US-0002)

## Summary

- Builds: full share previews also when only part of a page is asked for, and a `twitter:image` in every preview
- Touches: `src/preview/edge.ts`, `src/preview/linkPreview.ts`, their tests, and the live checks in `.github/workflows/ci.yml` and `.github/workflows/monitor.yml`
- Tests: 2 new unit tests (one is the regression test for this fault), 2 existing tests extended, and the live checks

No new packages, no change to the database or the content service. Order: test-after. Existing tests stay green.

## Design

- **The `Range` header is removed before the page is fetched.** When a request has one, `context.next()` gets a copy of the request without it, so the file server answers with the whole page and status 200. Requests without the header go on exactly as today. Accepting a 206 instead would not do: the answer may be only a part of the file.
- **The logo stays out of it.** `/torgny-wordmark.svg` is the only public file that passes the function. It is added to `excludedPath`, so it can still be fetched in parts.
- **`twitter:image`** gets the same address as `og:image`, from the same value. The browser part already removes every tag that the function wrote.
- **The live checks ask as Facebook does** and require status 200 as well as the preview, `twitter:image` included. The ordinary checks stay.

## Steps

- [x] **Step 1: Check the test runner.** Run the unit command in `unit-test-instructions.md` before the change and note that it is green.
- [x] **Step 2: The function and the tags** (`src/preview/edge.ts`, `src/preview/linkPreview.ts`) [US-0002: FR1.1, FR1.2, FR1.3, FR2.1, NFR1]
  - `EdgeContext.next` takes an optional request. The comment about what X reads is corrected.
- [x] **Step 3: Tests** (`src/preview/edge.test.ts`, `src/preview/linkPreview.test.ts`) [FR1.1, FR1.2, FR1.3, FR2.1, FR3.1, NFR1]
  - Regression test: a stand-in for the file server answers 206 with a part of the page when it gets `Range`, and 200 with the whole page otherwise. An article and the front page asked for with `Range` must come back with status 200, the full preview and no `Content-Range`. Run it once against the old `edge.ts` behaviour to see it fail.
  - A page asked for with `Range` is still sent, with the general preview, when the article cannot be fetched.
  - The logo is in the list of excluded addresses, and `twitter:image` equals `og:image`.
- [x] **Step 4: The live checks** (`.github/workflows/ci.yml`, `.github/workflows/monitor.yml`) [FR3.2, FR3.3]
  - After a deployment: the front page and the newest article, asked for with `Range: bytes=0-524287`, must answer 200 with `og:title`, `og:image` and a `twitter:image` that equals it.
  - Scheduled check: `check_preview` asks with the same header and requires 200, the title and a `twitter:image`.
- [x] **Step 5: Documentation** (`docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md`) [project rule, review findings on the requirements]
  - US-0002's last criterion says which links are fetched again: the reported article and the front page. It also says that the link is checked by hand on X. Status and ticks are set when the work is approved.
- [x] **Step 6: Check the whole.** Types, lint, the build of the function and this work's tests, run at the same time.

## After the deployment

These cannot be done before the fix is live:

- The check in Step 4 shows whether Netlify honours the removed header. If it fails, the previous version is restored in Netlify.
- The reported article and the front page are fetched again in Facebook's Sharing Debugger.
- The product owner pastes the article's link into a draft post on X and looks at the preview.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "bugfix",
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
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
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
  "input_sha256": "sha256:1a2acef8d1bf61e7b2941866d3aff9e24b4426a1a0fca2de857e95e676753b6a",
  "contract_sha256": "sha256:8f12f074fd574e7586cf3515ac7ab8995a5e02dbd3d9a466e5849fab3dd56743"
}
```
