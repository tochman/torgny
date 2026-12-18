# Test Results: Commons image search (US-0614)

These results come from two places, on branch `us-0614-commons-images`:
- local runs on this machine, from the workspace root, on 2026-12-18;
- CI on pull request #29.

Since the local runs, only `supabase/tests/commons_images.test.sql` has changed (loop-back 1). The app source is the same, so the local results still hold for it.

## Build

| Command | Exit | Result |
|---|---|---|
| `npx eslint src supabase/functions` | 0 | no findings |
| `npx tsc -b` | 0 | no errors |
| `npx vite build` | 0 | built in 3.0 s |

## Tests

### Current run (after loop-back 1): CI run 50291474967, PR #29

| Check | Exit | Result |
|---|---|---|
| `supabase test db` (pgTAP, includes `commons_images.test.sql`, 17 assertions) | 0 | pass |
| Lint, type check, unit tests, build | 0 | pass |
| Cypress end-to-end tests (in a real browser) | 0 | pass |
| Lighthouse (Core Web Vitals, mobile) | 0 | pass |
| Deploy | none | skipped: CI deploys only on a push to `main` |

### Local runs, same app source

| Command | Exit | Result |
|---|---|---|
| `npx vitest run src supabase/functions/_shared` (with the zstd shim) | 0 | 64 files, 1063 tests: 1063 passed, 0 failed, 0 skipped |
| `npm run test:coverage` (with the zstd shim), full suite | 0 | lines 95.9%, statements 94.51%, branches 90.99%, functions 94.91%. The floor of 80% of lines (`vitest.config.ts`) holds. |

### Earlier attempt: CI run 50289900271

| Check | Exit | Result |
|---|---|---|
| `supabase test db` | 1 | `commons_images.test.sql`: test 16 failed (have 0, want 0.5). Fixed in loop-back 1. |

Where the tests ran:
- The editor tool and public page tests ran in Vitest under jsdom, a DOM emulator, not in a real browser.
- The Cypress run in CI used a real browser. It covers the existing journeys, not the new Commons dialog.
- The shared server logic tests ran in Vitest under Node, not in Deno.

## Failures

None in the current run.

The earlier failure was pgTAP test 16, "NFR4: while it runs, its highest cost counts as the cost of drafts". The test booked an AI help run and read `editorial.draft_cost()` in the same statement. Because `draft_cost()` is `stable`, it saw the statement's starting snapshot. The fault was in the test, not the migration.

## Loop-Back Log

### Loop-back 1 — 2026-12-18T12:02:14Z

- **Diagnosis:** pgTAP test 16 in `supabase/tests/commons_images.test.sql` books an AI help run and reads `editorial.draft_cost()` in the same statement. Because `draft_cost()` is `stable`, it reads the statement's starting snapshot and returns 0 instead of 0.5.
- **Root-cause stage:** code-generation (the generated test code).
- **Planned fix:** in `supabase/tests/commons_images.test.sql`, read `editorial.draft_cost()` in its own statement after `image_help_start` and before `image_help_finish`. No production code changes.
- **Estimated impact:** about 3 lines of effort; one more CI run on PR #29; very low risk.
- **Chosen by:** the person, with "Retry with fix".
- **Outcome:** fixed in commit 282df01. CI run 50291474967 passes.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-strategy | code-generation-plan.md, Testing Contract, `obligations.strategy_volume` | One test per requirement, at least one happy-path test per component | Every requirement has a test, as listed in unit-test-instructions.md, and all of them pass (Vitest and pgTAP) | local Vitest run; CI run 50291474967; `cross-unit-traceability.md` | build-and-test | Met |
| TC-suite-green | Testing Contract, `scope_floor` | The existing suite stays green | 1063 of 1063 Vitest tests pass; pgTAP, Cypress, lint, types and build are clean | the runs above | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` `thresholds.lines`, org Testing Posture | at least 80% of lines, full suite | 95.9% | `npm run test:coverage`, exit 0 | build-and-test | Met |
| TC-db-pgtap | unit-test-instructions.md, project rule (database tests run in CI on a pull request) | `commons_images.test.sql` and the existing pgTAP suite pass | all pass | CI run 50291474967, job `Database tests (pgTAP)` | build-and-test (via CI on a pull request) | Met |
| TC-ci-before-merge | Testing Contract | not present for the express scope; the plan runs no CI Pipeline | the plan runs no CI Pipeline | aidlc-state.md: ci-pipeline SKIP | N/A | N/A |
