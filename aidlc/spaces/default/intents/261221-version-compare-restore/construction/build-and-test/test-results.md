# Test Results: compare and restore article versions (US-0609)

Run on 2026-12-21, after loop-back 1: on this machine, and in CI on pull request #31 (run 50911477904, commit b12425e). CI passes every check.

## Build

| Command | Exit | Result |
|---|---|---|
| `npm run lint` | 0 | no findings |
| `npm run typecheck` | 0 | no errors |
| `npm run build` | 0 | built |

## CI run 50911477904

| Check | Result |
|---|---|
| Lint, types, unit tests, build | pass; 66 test files, 95.86% of lines |
| Cypress on Linux | 137 of 137 passed |
| pgTAP | 479 tests in 13 files passed, including `article_versions.test.sql`; the migration was applied |
| Editor tool against the local database (`npm run test:integration`) | pass |
| Lighthouse | pass |
| Deploy | skipped: only a push to `main` deploys |

## Tests on this machine

| Check | Ran in | Exit | Result |
|---|---|---|---|
| `npm run test:coverage`, full suite | jsdom and Node | 0 | 1098 of 1098 passed |
| `cypress/e2e/editor.cy.ts` | Electron 138, a real browser engine | 1 | 15 of 16 passed |
| `cypress/e2e/attitudes.cy.ts` | Electron 138 | 1 | 8 of 9 passed |
| The eight other Cypress files | Electron 138 | 0 | 112 of 112 passed |
| pgTAP, including `article_versions.test.sql` | not run here | none | passes in CI |

Coverage: lines 95.86%, statements 94.47%, branches 90.76%, functions 94.78%.

## Failures on this machine only

**Two older keyboard tests**, in `editor.cy.ts` and `attitudes.cy.ts`. Both expect an arrow key to change a closed list. The likely cause is that macOS opens the list instead. This work did not change either test or the lists, and both passed in CI on Linux on 2026-12-18 (run 50295313968). Both pass in CI on this work's code (run 50911477904).

One test in `analyses.cy.ts` also failed once, when three browser groups ran at the same time and everything took about twice as long. Run alone, the file passes 14 of 14.

Before loop-back 1, the 5,000-word test in `versions.test.ts` took 3,192 ms with coverage measurement, and the 320 px test did not scroll to a field.

## Loop-Back Log

### Loop-back 1 — 2026-12-21T21:56:59Z

- **Diagnosis:** the 5,000-word time check in `versions.test.ts` runs under coverage measurement, which slows the code to over 1 second. The 320 px test in `editor.cy.ts` expects a field to be visible without scrolling to it.
- **Root-cause stage:** code-generation (test code).
- **Planned fix:** time the comparison in a Cypress test with the same limit of 1 second, keep the check of the result in Vitest, and scroll to the field in the 320 px test. No app code changes.
- **Estimated impact:** about 15 lines in two test files; no cost; low risk.
- **Chosen by:** the person, with "Retry with fix".
- **Outcome:** both tests pass on this machine. See the current run above.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | the existing suite stays green | Vitest, Cypress and pgTAP all pass | CI run 50911477904 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | one passing test per requirement | every Vitest, Cypress and pgTAP test of this work passes | CI run 50911477904 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80% of lines | 95.86% | `npm run test:coverage`, exit 0 | build-and-test | Met |
| NFR1 | requirements.md | only editors can read versions | an account that is not an editor is refused, and visitors have no right to run it | pgTAP in CI run 50911477904 | build-and-test | Met |
| NFR2 | requirements.md | not by colour alone; axe reports nothing | passes at all four widths | Cypress in Electron | build-and-test | Met |
| NFR3 | requirements.md | both languages, no sideways scrolling, four widths | passes | Cypress in Electron | build-and-test | Met |
| NFR4 | requirements.md | 5,000 words within 1 second in the browser | the whole test takes 212 ms | Cypress in Electron | build-and-test | Met |
| NFR5 | requirements.md | no article text in logs | passes | `editorialResource.test.ts` in jsdom | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not set for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |
