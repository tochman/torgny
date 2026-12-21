# Build and Test Summary: compare and restore article versions (US-0609)

## Build status

Lint, types, the production build and all unit tests pass. The database tests have not run, and two older browser tests fail on this Mac. Prerequisites are in build-instructions.md.

## Test types and coverage

The strategy is Minimal, so there are no extra instruction files. Unit tests run in Vitest (jsdom and Node), browser tests in Cypress (Electron), and database tests in CI. Line coverage is 95.86% against a floor of 80%. There is no Unit-level target.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | the existing suite stays green | Vitest passes; two older Cypress tests fail on macOS; pgTAP not run | test-results.md | build-and-test | Unverified |
| TC-strategy | Testing Contract, `strategy_volume` | one passing test per requirement | every Vitest and Cypress test of this work passes; its pgTAP tests are not run | test-results.md | build-and-test | Unverified |
| TC-coverage-80 | `vitest.config.ts` | at least 80% of lines | 95.86% | `npm run test:coverage`, exit 0 | build-and-test | Met |
| NFR1 | requirements.md | only editors can read versions | not run | pgTAP in CI | build-and-test | Unverified |
| NFR2 | requirements.md | not by colour alone; axe reports nothing | passes at all four widths | Cypress in Electron | build-and-test | Met |
| NFR3 | requirements.md | both languages, no sideways scrolling, four widths | passes | Cypress in Electron | build-and-test | Met |
| NFR4 | requirements.md | 5,000 words within 1 second in the browser | the whole test takes 212 ms | Cypress in Electron | build-and-test | Met |
| NFR5 | requirements.md | no article text in logs | passes | `editorialResource.test.ts` in jsdom | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not set for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |

## Readiness

- **Build-ready:** yes.
- **Test-ready:** not yet. The database tests and the two older keyboard tests need a CI run on a pull request.
- **Deployment-ready:** no, not before that run passes. A merge to `main` deploys.
