# Build and test summary

The build succeeds, every test passes in CI and every target is met. A layout fault on narrow phones was found and fixed on the way.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse and database tests. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | No serious or critical axe violations at 390 and 1440 px; filters work by keyboard | None; keyboard test passes | Cypress, `section.cy.ts` | build-and-test | Met |
| NFR2 | requirements.md | No horizontal scroll or overlap at 320, 834, 1280 and 1920 px | None, in both languages, also when the scrollbar takes up space | CI run 49502316018 | build-and-test | Met |
| NFR3 | requirements.md | Database and function work with the site that is live before the release | The migration only adds or widens; the function still accepts every request the live site sends; the live site ignores new fields | Code review, not a rehearsal | build-and-test | Met |
| NFR4 | requirements.md | Drafts and ads outside their period cannot be read; database tests cover both | 36 of 36 pass on Supabase | CI run 49502316018 | build-and-test | Met |
| NFR5 tests | requirements.md | A test for each requirement in FR1 to FR5, and all tests pass | 218 unit, 57 browser and 36 database tests pass | CI run 49502316018 | build-and-test | Met |
| NFR5 coverage | `vitest.config.ts` | At least 80% of lines | 97.97% | `npm run test:coverage` | build-and-test | Met |
| NFR6 | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,328 ms and 0.001 in CI | CI run 49502316018 | build-and-test | Met |

## Readiness

- **Build:** ready.
- **Tests:** ready.
- **Release:** ready for your decision. Merging pull request 6 deploys to production.

## Known points

- **An unrelated CI failure:** run 49495932399 on `main` failed at 08:17 UTC because the CI machine had a port conflict when starting Supabase. The next run passed, with the same workflow.
- **Automatic pushes deploy:** each `chore: sync .thadeus` commit on `main` starts a full CI run and a production deploy, about every 11 minutes while work is going on.
- **The feature branch contains `main` as of 09:54 on 2026-12-15.** A later change to `main` can create a new conflict, and CI does not run on a pull request with a conflict.
- **Release rule:** give no article a new format until the new site is live.
