# Test results: a privacy policy (US-1002)

Run 2026-12-29 on this computer (macOS) and in CI on pull request #41 (run 52525548123, commit 950370b). Every check in CI passed.

## Build

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | nothing to report |
| `npm run typecheck` | 0 | no errors |
| `npm run build` with the placeholders | 0 | built |

## CI run 52525548123

| Check | Result |
|---|---|
| Lint, types, unit tests and build | passed |
| Cypress on Linux | 176 of 176 passed |
| pgTAP | 586 tests in 17 files passed |
| Lighthouse | passed |
| Deployment | skipped: only a push to `main` deploys |

## Tests on this computer

| Check | Ran in | Result |
|---|---|---|
| `npm run test:coverage`, the full suite | jsdom and Node | 1,274 of 1,274 passed, exit code 0 |
| Cypress, all twelve files in three parts | Electron, a real browser engine | 173 of 176 passed |
| `privacy.cy.ts`, new | Electron | 5 of 5 passed |
| Database tests | not run here | passed in CI |

Coverage: lines 96.36 %, statements 95.07 %, branches 91.47 %, functions 95.33 %. The floor is 80 % of lines.

## Failures

- **Two older keyboard tests:** "writes, formats, adds an image, previews and publishes by keyboard alone" in `editor.cy.ts` and "is reached from the menu, and changed and saved by keyboard alone" in `attitudes.cy.ts`. They fail on macOS in earlier work too, and pass in CI on Linux.
- **Once, when three parts ran at the same time:** "leads from the menu to a list and on to the text" in `analyses.cy.ts` opened the wrong row. The test clicks the first row right after it clears a filter, possibly before the list has been fetched again. Run by itself, the file passed, 14 of 14. This work does not touch that page.

## Not tried

- No screen reader, and neither Safari nor Firefox.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest, Cypress and pgTAP all pass | CI run 52525548123 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass | the runs below | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.36 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | the policy says what the site does | the binding statements are tested; the text on Anthropic was corrected and approved | `PrivacyPage.test.tsx` | build-and-test | Met |
| NFR2 | requirements.md | accessible, no horizontal scroll | met at 320, 834 and 1920 px, in both languages | `privacy.cy.ts` in Electron | build-and-test | Met |
| NFR3 | requirements.md | checked after a deployment and twice a day | both checks pass on the live site | CI run 52531731563, monitor run 52533271655 | deployment-execution | Met |
| TC-ci-before-merge | Testing Contract | not required for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |
