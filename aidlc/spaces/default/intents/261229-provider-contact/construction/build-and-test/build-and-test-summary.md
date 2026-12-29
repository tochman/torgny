# Build and test summary: who runs Torgny, and how to get in touch (US-1007)

## Status

The build succeeds, and every test for this work passes. The full suite is not green on this computer because of two known macOS failures, so CI has to confirm it. Build-ready and test-ready; ready to deploy when CI has passed.

## Test types

- Unit and component tests in Vitest (jsdom and Node)
- Browser tests in Cypress (Electron)
- No separate integration, performance or security instructions: the strategy is Minimal

## Coverage

96.37 % of lines. The project's floor is 80 %.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | existing tests stay green | Vitest passes. In Cypress, two known tests fail on macOS. pgTAP has not been run | the runs below; CI has not run on this work | build-and-test | Unverified |
| TC-strategy | Testing Contract, `strategy_volume` | a passing test for each requirement | all tests for this work pass | `AboutPage.test.tsx` in jsdom, `about.cy.ts` in Electron | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | at least 80 % of lines | 96.37 % | `npm run test:coverage`, exit code 0 | build-and-test | Met |
| NFR1 | requirements.md | the company's details in one place, the policy's text unchanged | met | `PrivacyPage.test.tsx`, unchanged, passes | build-and-test | Met |
| NFR2 | requirements.md | accessible, no horizontal scroll | met in both languages | `about.cy.ts` in Electron | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | not required for express | the plan runs no CI Pipeline | aidlc-state.md | N/A | N/A |

## Known limitations

- Not tried with a screen reader, or in Safari or Firefox.
- `analyses.cy.ts` has a test that sometimes fails under load. It is older than this work.
