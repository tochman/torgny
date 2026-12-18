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
| `supabase test db` (pgTAP, includes `supabase/tests/commons_images.test.sql`, 17 assertions) | not run | Needs Docker, which this machine does not have. It runs in the CI job `Database tests (pgTAP)` on a pull request. |

Where the tests ran:
- The editor tool and public page tests ran in Vitest under jsdom, a DOM emulator, not in a real browser.
- The shared server logic tests ran in Vitest under Node, not in Deno.

## Failures

None in the commands run.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-strategy | code-generation-plan.md, Testing Contract, `obligations.strategy_volume` | One test per requirement, at least one happy-path test per component | Every requirement has a test, as listed in unit-test-instructions.md. All the Vitest ones pass. The tests for FR3.2 and NFR4 in the database are pgTAP and not run yet. | Vitest run above; `cross-unit-traceability.md` | build-and-test | Unverified |
| TC-suite-green | Testing Contract, `scope_floor` | The existing suite stays green | 1063 of 1063 pass; lint, types and build are clean | the commands above | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` `thresholds.lines`, org Testing Posture | at least 80% of lines, full suite | 95.9% | `npm run test:coverage`, exit 0 | build-and-test | Met |
| TC-db-pgtap | unit-test-instructions.md, project rule (database tests run in CI on a pull request) | `supabase/tests/commons_images.test.sql` and the existing pgTAP suite pass | not run | needs the CI job `Database tests (pgTAP)` on a pull request | build-and-test (via CI on a pull request) | Unverified |
| TC-ci-before-merge | Testing Contract | not present for the express scope; the plan runs no CI Pipeline | the plan runs no CI Pipeline | aidlc-state.md: ci-pipeline SKIP | N/A | N/A |
