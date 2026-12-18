# Test Results: Commons image search (US-0614)

Run on 2026-12-18 on this machine, from the workspace root, on branch `us-0614-commons-images`. Nothing was committed yet.

## Build

| Command | Exit | Result |
|---|---|---|
| `npx eslint src supabase/functions` | 0 | no findings |
| `npx tsc -b` | 0 | no errors |
| `npx vite build` | 0 | built in 3.0 s |

## Tests

| Command | Exit | Result |
|---|---|---|
| `npx vitest run src supabase/functions/_shared` (with the zstd shim) | 0 | 64 files, 1063 tests: 1063 passed, 0 failed, 0 skipped |
| `npm run test:coverage` (with the zstd shim), full suite | 0 | lines 95.9%, statements 94.51%, branches 90.99%, functions 94.91%. The floor of 80% of lines (`vitest.config.ts`) holds. |
| `supabase test db` (pgTAP) in CI, PR #29, run 50289900271, job `Database tests (pgTAP)` | 1 | `commons_images.test.sql`: 16 of 17 pass, test 16 fails. The other pgTAP files pass. |
| CI on PR #29: lint, type check, unit tests and build | 0 | pass |
| CI on PR #29: Cypress end-to-end tests (in a real browser) | 0 | pass |
| CI on PR #29: Lighthouse | 0 | pass |

Where the tests ran:
- The editor tool and public page tests ran in Vitest under jsdom, a DOM emulator, not in a real browser.
- The shared server logic tests ran in Vitest under Node, not in Deno.

## Failures

- **Test:** `supabase/tests/commons_images.test.sql`, test 16, "NFR4: while it runs, its highest cost counts as the cost of drafts".
- **Result:** have 0, want 0.5.
- **Diagnosis:** the fault is in the test, not the migration. The test starts the AI help run and reads `editorial.draft_cost()` in the same `select`, inside `create temporary table started as select image_help_start(...), editorial.draft_cost()`. `draft_cost()` is declared `stable`, so it reads the snapshot taken when that statement started, and that snapshot does not yet hold the row `image_help_start` inserts.
- **Production is not affected:** the server function books and reads in separate calls, and test 17 (the cost after the run finishes) passes.
- **Root-cause stage:** code-generation (the generated test code).
- **Candidate fix:** read `editorial.draft_cost()` in its own statement, after `image_help_start` and before `image_help_finish`. This changes only the test file, in about 3 lines.

## Loop-Back Log

### Loop-back 1 — 2026-12-18T12:02:14Z

- **Diagnosis:** pgTAP test 16 in `supabase/tests/commons_images.test.sql` books an AI help run and reads `editorial.draft_cost()` in the same statement. Because `draft_cost()` is `stable`, it reads the statement's starting snapshot and returns 0 instead of 0.5.
- **Root-cause stage:** code-generation (the generated test code).
- **Planned fix:** in `supabase/tests/commons_images.test.sql`, read `editorial.draft_cost()` in its own statement after `image_help_start` and before `image_help_finish`. No production code changes.
- **Estimated impact:** about 3 lines of effort; one more CI run on PR #29; very low risk.
- **Chosen by:** the person, with "Retry with fix".

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-strategy | code-generation-plan.md, Testing Contract, `obligations.strategy_volume` | One test per requirement, at least one happy-path test per component | Every requirement has a test, as listed in unit-test-instructions.md. All the Vitest ones pass. The tests for FR3.2 and NFR4 in the database are pgTAP and not run yet. | Vitest run above; `cross-unit-traceability.md` | build-and-test | Unverified |
| TC-suite-green | Testing Contract, `scope_floor` | The existing suite stays green | 1063 of 1063 pass; lint, types and build are clean | the commands above | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` `thresholds.lines`, org Testing Posture | at least 80% of lines, full suite | 95.9% | `npm run test:coverage`, exit 0 | build-and-test | Met |
| TC-db-pgtap | unit-test-instructions.md, project rule (database tests run in CI on a pull request) | `supabase/tests/commons_images.test.sql` and the existing pgTAP suite pass | `commons_images.test.sql`: 16 of 17 pass; test 16 fails (have 0, want 0.5) | CI run 50289900271, job `Database tests (pgTAP)` | build-and-test (via CI on a pull request) | Not Met |
| TC-ci-before-merge | Testing Contract | not present for the express scope; the plan runs no CI Pipeline | the plan runs no CI Pipeline | aidlc-state.md: ci-pipeline SKIP | N/A | N/A |
