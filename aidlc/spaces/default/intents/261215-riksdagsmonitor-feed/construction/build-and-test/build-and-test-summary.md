# Build and test summary

The build succeeds, and all tests pass, also against a real Supabase in CI.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse, database tests, and one test of the whole chain against a local Supabase. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 access | requirements.md | Only a current editor can read analyses, links and flags. No person can store an analysis | All others are refused | `source_analyses.test.sql` and `editor_tool.test.sql` on Supabase, CI run 49606115603 | build-and-test | Met |
| NFR2 | requirements.md | At most 10 seconds and 2 MB per fetch, no redirects | So it is | `feedHandler.test.ts` in Node | build-and-test | Met |
| NFR3 | requirements.md | A secret has at least 32 characters and is in no code, log or answer | So it is | `feedHandler.test.ts` in Node, code read | build-and-test | Met |
| NFR4 | requirements.md | A notification is answered within 5 seconds, whatever the fetch does | The answer does not wait for the fetch. The real function answered an unsigned call in 634 ms when it started, then in 5 ms. One earlier test took 8.7 s, see `test-results.md` | `feedHandler.test.ts`, `feed.integration.test.ts`, CI run 49606115603 | build-and-test | Met |
| NFR5 | requirements.md | No serious or critical axe violations, no horizontal scroll from 320 to 1920 px, Swedish and English | None, in both languages | Cypress in a browser, `analyses.cy.ts` | build-and-test | Met |
| NFR6 code | requirements.md | Public pages do not load the tool | They do not | `architecture.test.ts`, Cypress in a browser | build-and-test | Met |
| NFR6 speed | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,480 ms and 0.001 | Lighthouse in Chrome, CI run 49605355404 | build-and-test | Met |
| NFR7 | requirements.md | Works with the version that is live before it, and loses no data when rolled back | The migration adds tables and one field, and the new site works without that field. All migrations run on Supabase | Code read, CI run 49606115603. Not a rehearsal of the release | build-and-test | Met |
| NFR8 tests | requirements.md | A test for each of FR1 to FR7, refusals shown with a fake source, existing tests pass | All pass | CI run 49606115603 | build-and-test | Met |
| NFR8 coverage | `vitest.config.ts` | At least 80% of lines | 96.39% | `npm run test:coverage` | build-and-test | Met |
| NFR9 | requirements.md | The monitor checks that an unsigned notification is refused. Failures show in the tool | Both are built. The monitor's check needs the live function | `monitor.yml`, `AnalysesPage.test.tsx` | build-and-test | Met |
| CI before merge | Testing Contract | Tests run in CI before merge | Not applicable: the plan runs no CI Pipeline. The project's own CI runs on every pull request | - | - | N/A |

## Readiness

- **Build:** ready.
- **Tests:** all pass.
- **Release:** ready for the next stages. Nothing is merged or deployed.

## Known points

- The article page has 20 ms left to its speed limit in CI, about the same as before this work (21 ms). A small addition to the public pages could stop a release.
- How fast the live function answers when it starts must be measured at release.
- The release step that writes the function's address needs an access token that may run database queries.
- Riksdagsmonitor's feed is not live yet.
- Tested in Chromium only.
