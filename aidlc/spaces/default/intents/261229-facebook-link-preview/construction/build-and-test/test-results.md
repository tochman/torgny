# Test results: the preview of links shared on Facebook (US-0002)

Run 2026-12-29 on this computer (macOS) and in CI on pull request #40 (run 52489135247, commit 60eebc1). Every check in CI passed.

## Build

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | nothing to report |
| `npm run typecheck` | 0 | no errors |
| `npm run build` with the placeholders | 0 | built, the edge function included |

## CI run 52489135247

| Check | Result |
|---|---|
| Lint, types, unit tests and build | passed, 74 test files |
| Cypress on Linux | 171 of 171 passed |
| pgTAP | 586 tests in 17 files passed |
| `npm run test:integration` | passed, 2 test files |
| Lighthouse | passed |
| Deployment | skipped: only a push to `main` deploys |

## Tests on this computer

| Check | Ran in | Result |
|---|---|---|
| This work's tests, the command in `unit-test-instructions.md` | jsdom and Node | 62 of 62 passed |
| `npm run test:coverage`, the full suite | jsdom and Node | 1,258 of 1,258 passed, exit code 0 |
| Cypress, all eleven files in three parts | Electron, a real browser engine | 169 of 171 passed |
| Database tests | not run here | passed in CI |

Coverage: lines 96.35 %, statements 95.05 %, branches 91.47 %, functions 95.32 %. The floor is 80 % of lines.

## Failures

- **Two older keyboard tests in Cypress,** in `editor.cy.ts` and `attitudes.cy.ts`, on this computer only. They have failed here in earlier work too, and both passed in CI on Linux. This work does not touch the editor tool.

## Not tried

- Netlify itself. The tests use a stand-in for its file server, so they cannot show that it honours the removed `Range` header. The check after the deployment does.
- What Facebook and X show: looked at by hand after the deployment.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-regression | Testing Contract, `scope_floor` | a test for this fault | passes, and fails with the old behaviour | `edge.test.ts`; `code-summary.md` | build-and-test | Met |
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest, Cypress and pgTAP all pass | CI run 52489135247 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass; FR3.2 and FR3.3 are live checks, tried against a local server | the runs above | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.35 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | the page is sent when the preview fails | sent, also when a part is asked for | `edge.test.ts` in Vitest | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not required for bugfix | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |
