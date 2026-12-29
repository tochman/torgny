# Build and test summary: the preview of links shared on Facebook (US-0002)

## Status

The build succeeds and every test passes in CI on pull request #40. Build-ready, test-ready and ready to deploy. What was built is described in `code-summary.md`, from `code-generation-plan.md`.

## Test types

- Unit and component tests in Vitest (jsdom and Node): 1,258 passed
- Browser tests in Cypress: 171 of 171 passed in CI on Linux, 169 of 171 on macOS, where two older editor tests are known to fail
- Database tests: passed in CI, unchanged by this work
- No separate integration, performance or security instructions: the strategy is Minimal. This work's tests are in `unit-test-instructions.md`

## Coverage

96.35 % of lines. The project's floor is 80 %.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-regression | Testing Contract, `scope_floor` | a test for this fault | passes, and fails with the old behaviour | `edge.test.ts`; `code-summary.md` | build-and-test | Met |
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest, Cypress and pgTAP all pass | CI run 52489135247 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass; FR3.2 and FR3.3 are live checks, tried against a local server | `test-results.md` | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.35 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | the page is sent when the preview fails | sent, also when a part is asked for | `edge.test.ts` in Vitest | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not required for bugfix | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |

## Known limitations

- Only the live site can show that Netlify honours the removed `Range` header. The check after the deployment tests it. If it fails, shared links are as they were before.
- What Facebook and X show is looked at by hand after the deployment.
