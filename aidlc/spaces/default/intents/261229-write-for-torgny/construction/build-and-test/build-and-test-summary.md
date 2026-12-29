# Build and test summary: an invitation to write for Torgny (US-0213)

## Status

The build succeeds and every test passes in CI on pull request #40. Build-ready, test-ready and ready to deploy.

## Test types

- Unit and component tests in Vitest (jsdom and Node): 1,255 passed
- Browser tests in Cypress: 171 of 171 passed in CI on Linux, 169 of 171 on macOS, where two older editor tests are known to fail
- Database tests: passed in CI, unchanged by this work
- No separate integration, performance or security instructions: the strategy is Minimal, and the page fetches and stores nothing

## Coverage

96.35 % of lines. The project's floor is 80 %.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest, Cypress and pgTAP all pass | CI run 52484135673 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass | CI run 52484135673 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.35 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | accessible, no serious axe errors | met at 390 and 1440 px, in Swedish | `contributor.cy.ts` in Electron | build-and-test | Met |
| NFR2 | requirements.md | no horizontal scroll | met at 320, 834 and 1920 px, in both languages | `contributor.cy.ts` in Electron | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not required for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |

## Known limitations

- Not tried with a screen reader, or in Safari or Firefox.
- When Facebook shares a link to this page, the preview lacks title, description and image. That fault affects the whole site, was there before this work, and is US-0002.
