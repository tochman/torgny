# Test results: an invitation to write for Torgny (US-0213)

Run 2026-12-29 on this computer (macOS) and in CI on pull request #40 (run 52484135673, commit 991845f). Every check in CI passed.

## Build

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | nothing to report |
| `npm run typecheck` | 0 | no errors |
| `npm run build` with the placeholders | 0 | built |

## CI run 52484135673

| Check | Result |
|---|---|
| Lint, types, unit tests and build | passed, 74 test files |
| Cypress on Linux | 171 of 171 passed |
| pgTAP | 586 tests in 17 files passed |
| `npm run test:integration` | passed |
| Lighthouse | passed |
| Deployment | skipped: only a push to `main` deploys |

## Tests on this computer

| Check | Ran in | Result |
|---|---|---|
| `npm run test:coverage`, the full suite | jsdom and Node | 1,255 of 1,255 passed, exit code 0 |
| Cypress, all eleven files in three parts | Electron, a real browser engine | 169 of 171 passed |
| `contributor.cy.ts`, `about.cy.ts` and `shell.cy.ts`, which open this page or link to it | Electron | 35 of 35 passed |
| Database tests | not run here | passed in CI |

Coverage: lines 96.35 %, statements 95.04 %, branches 91.46 %, functions 95.31 %. The floor is 80 % of lines.

## Failures

- **Two older keyboard tests in Cypress:** "writes, formats, adds an image, previews and publishes by keyboard alone" in `editor.cy.ts` and "is reached from the menu, and changed and saved by keyboard alone" in `attitudes.cy.ts`. They have failed on this computer in earlier work too. Both passed in CI on Linux. The first stops where an arrow key should change a drop-down. This work does not touch the editor tool.
- **Once, under load:** `versions.test.ts` passed its limit of 5 seconds when the full suite ran at the same time as lint and the build. Run by itself, the full suite passed.

## Not tried

- No screen reader, and neither Safari nor Firefox.
- The e-mail link was checked by its address and subject, not by sending an e-mail.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest, Cypress and pgTAP all pass | CI run 52484135673 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass | the runs above | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.35 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | accessible, no serious axe errors | met at 390 and 1440 px, in Swedish | `contributor.cy.ts` in Electron | build-and-test | Met |
| NFR2 | requirements.md | no horizontal scroll | met at 320, 834 and 1920 px, in both languages | `contributor.cy.ts` in Electron | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not required for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |
