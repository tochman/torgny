# Test results: write to Torgny with a contact form (US-1013)

Run 2026-12-30 on this computer (macOS) and in CI on pull request #43 (run 52743083075, commit bb8f174). Every check in CI passed.

## Build

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | nothing to report |
| `npm run typecheck` | 0 | no errors |
| `npm run build` with the placeholders | 0 | built |

## CI run 52743083075

| Check | Result |
|---|---|
| Lint, types, unit tests and build | passed |
| Cypress on Linux | 179 of 179 passed |
| pgTAP | 617 tests in 18 files passed, 31 of them new |
| Lighthouse | passed |
| Deployment | skipped: only a push to `main` deploys |

## Tests on this computer

| Check | Ran in | Result |
|---|---|---|
| `npm run test:coverage`, the full suite | jsdom and Node | 1,354 of 1,354 passed, exit code 0 |
| Cypress, all twelve files | Electron, a real browser engine | 177 of 179 passed |
| Database tests (pgTAP) | not run here: no Docker | passed in CI |

Coverage: lines 96.42 %, statements 95.14 %, branches 91.54 %, functions 95.39 %. The floor is 80 % of lines.

The unit tests in the instructions for this work are part of the full suite.

## Failures

- **Two older keyboard tests**, in `editor.cy.ts` and `attitudes.cy.ts`, failed on macOS as in earlier work, and passed in CI on Linux. This work does not touch those pages.
- **`section.cy.ts`** was cut off when its browser closed during the run in three parts. By itself, 15 of 15 passed.

## Not tried

- The function in Deno and a real call to Resend. This is done after the release.
- The two jobs in the live database, and the monitor's new check.
- No screen reader, and neither Safari nor Firefox.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest, Cypress and pgTAP all pass | CI run 52743083075 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass | `cross-unit-traceability.md` | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.42 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | only the server reaches messages | met | `contact_messages.test.sql` in CI | build-and-test | Met |
| NFR2 | requirements.md | only codes and ids in the log | met | `contactHandler.test.ts` in Node, which holds the exact log lines | build-and-test | Met |
| NFR3 | requirements.md | accessible, no horizontal scroll, usable by keyboard | met in both languages | `about.cy.ts` in Electron | build-and-test | Met |
| NFR4 | requirements.md | an answer or an error within 15 seconds | the call is given 15 seconds | `contactResource.test.ts` in Node | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not required for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |
