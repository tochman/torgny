# Build and Test Summary: compare and restore article versions (US-0609)

## Build status

Lint, types, the production build and all unit tests pass. The database and browser tests pass in CI on pull request #31. Two older browser tests fail on this Mac only. Prerequisites are in build-instructions.md.

## Test types and coverage

The strategy is Minimal, so there are no extra instruction files. Unit tests run in Vitest (jsdom and Node), browser tests in Cypress (Electron), and database tests in CI. Line coverage is 95.86% against a floor of 80%. There is no Unit-level target.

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

## Readiness

- **Build-ready:** yes.
- **Test-ready:** yes. Every check passes in CI.
- **Deployment-ready:** yes, once pull request #31 is merged to `main`. A merge deploys.
