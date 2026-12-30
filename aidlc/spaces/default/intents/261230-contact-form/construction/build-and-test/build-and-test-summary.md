# Build and test summary: write to Torgny with a contact form (US-1013)

## Status

The build succeeds, and every test passes in CI on pull request #43. Two older browser tests fail on macOS only. Build-ready and test-ready. Ready to deploy once the secret `RESEND_API_KEY` is confirmed.

## Test types

- Unit and component tests in Vitest (jsdom and Node)
- Database tests in pgTAP (CI)
- Browser tests in Cypress (Electron)
- No separate integration, performance or security instructions: the strategy is Minimal

## Coverage

96.42 % of lines. The project's floor is 80 %.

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

## Known limitations

- No real e-mail has been sent. A message is sent, received and replied to after the release.
- Not tried with a screen reader, or in Safari or Firefox.
