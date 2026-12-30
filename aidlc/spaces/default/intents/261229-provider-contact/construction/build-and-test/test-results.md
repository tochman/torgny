# Test results: who runs Torgny, and how to get in touch (US-1007)

Run 2026-12-29 on this computer (macOS) and in CI on pull request #42 (run 52627906331, commit d07cfd8). Every check in CI passed.

## Build

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | nothing to report |
| `npm run typecheck` | 0 | no errors |
| `npm run build` with the placeholders | 0 | built |

## CI run 52627906331

| Check | Result |
|---|---|
| Lint, types, unit tests and build | passed |
| Cypress on Linux | 177 of 177 passed |
| pgTAP | 586 tests in 17 files passed |
| Lighthouse | passed |
| Deployment | skipped: only a push to `main` deploys |

## Tests on this computer

| Check | Ran in | Result |
|---|---|---|
| `npm run test:unit`, the full suite | jsdom and Node | 1,278 of 1,278 passed, exit code 0 |
| `npm run test:coverage`, the full suite | jsdom and Node | exit code 0 |
| Cypress, all twelve files in three parts | Electron, a real browser engine | 174 of 177 passed |
| `about.cy.ts`, this work | Electron | 14 of 14 passed |
| `analyses.cy.ts` again, by itself | Electron | 14 of 14 passed, exit code 0 |
| Database tests (pgTAP) | not run here: no Docker | passed in CI |

Coverage: lines 96.37 %, statements 95.07 %, branches 91.48 %, functions 95.34 %. The floor is 80 % of lines.

The unit tests in the instructions for this work are part of the full suite.

## Failures

- **Two older keyboard tests:** "writes, formats, adds an image, previews and publishes by keyboard alone" in `editor.cy.ts` and "is reached from the menu, and changed and saved by keyboard alone" in `attitudes.cy.ts`. The same two failed on macOS in earlier work and passed in CI on Linux. This work does not touch those pages.
- **When the parts ran at the same time:** "leads from the menu to a list and on to the text" in `analyses.cy.ts` opened the wrong row, as it did once in US-1002. By itself, the file passed.
- **First attempt:** all three parts were started at once and no browser connected in time, so no test ran. The second attempt, with the starts spread out, is the one reported above.

## Not tried

- No screen reader, and neither Safari nor Firefox.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest, Cypress and pgTAP all pass | CI run 52627906331 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass | `AboutPage.test.tsx` in jsdom, `about.cy.ts` in Electron | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.37 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | the company's details in one place, the policy's text unchanged | met | `PrivacyPage.test.tsx`, unchanged, passes | build-and-test | Met |
| NFR2 | requirements.md | accessible, no horizontal scroll | met in both languages | `about.cy.ts` in Electron | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not required for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |
