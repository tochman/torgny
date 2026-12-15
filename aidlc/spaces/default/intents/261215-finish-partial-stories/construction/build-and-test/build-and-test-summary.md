# Build and test summary

The build succeeds and every check that can run on this machine passes. The database tests are still to be run in CI.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse and database tests. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | No serious or critical axe violations at 390 and 1440 px; filters work by keyboard | None; keyboard test passes | Cypress, `section.cy.ts` | build-and-test | Met |
| NFR2 | requirements.md | No horizontal scroll or overlap at 320, 834, 1280 and 1920 px | None, in both languages | Cypress, `shell.cy.ts` and `section.cy.ts` | build-and-test | Met |
| NFR3 | requirements.md | Database and function work with the site that is live before the release | The migration only adds or widens; the function still accepts every request the live site sends; the live site ignores new fields | Code review, not a rehearsal | build-and-test | Met |
| NFR4 | requirements.md | Drafts and ads outside their period cannot be read; database tests cover both | Passed on a stand-in only | `finish_partial_stories.test.sql`, CI job pending | build-and-test | Unverified |
| NFR5 tests | requirements.md | A test for each requirement in FR1 to FR5, and all tests pass | All but the database tests pass | `test-results.md` | build-and-test | Unverified |
| NFR5 coverage | `vitest.config.ts` | At least 80% of lines | 97.97% | `npm run test:coverage` | build-and-test | Met |
| NFR6 | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,404 ms and 0.001 | `npm run lighthouse` | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** ready, except for the database tests.
- **Release:** not ready until the `Database tests (pgTAP)` job passes. CI does not deploy unless it does.

## Known points

- **An unrelated CI failure:** run 49495932399 on `main` failed at 08:17 UTC because the CI machine had a port conflict when starting Supabase. The next run passed, with the same workflow.
- **Automatic pushes deploy:** each `chore: sync .thadeus` commit on `main` starts a full CI run and a production deploy, about every 11 minutes while work is going on.
- **Local `main` is 7 commits behind GitHub.** They change only `.thadeus` files.
- **Release rule:** give no article a new format until the new site is live.
