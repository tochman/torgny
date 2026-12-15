# Build and test summary

The build succeeds and all unit, browser and database tests pass, also in CI. The page speed limits are met after a fix to the article page. The search time on the live site was measured after the release: the target is met, except for the first requests after a deploy or an idle period.

## Test types

Unit tests, browser tests with accessibility checks, Lighthouse and database tests. The test strategy is Minimal, so there are no extra instruction files. Line coverage must be at least 80% for the whole project.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1 | requirements.md | No serious or critical axe violations at 390 and 1440 px; search works by keyboard; the number of hits is announced | None; the keyboard test passes; the number is in a status region | Cypress in a browser: `search.cy.ts`, `about.cy.ts` | build-and-test | Met |
| NFR2 | requirements.md | No horizontal scroll or overlap at 320, 834, 1280 and 1920 px, in both languages | None | Cypress in a browser, CI run 49526122345 | build-and-test | Met |
| NFR3 page speed | `lighthouserc.json` | Largest contentful paint at most 2,500 ms, layout shift at most 0.1 | At most 2,328 ms (median, an article page) and 0.001 | CI run 49526122345 | build-and-test | Met |
| NFR3 live search | requirements.md | The live search answers within 1,000 ms | Warm: median 148 ms, at most 264 ms in 40 requests. Cold, after a deploy or an idle period: up to 1,636 ms | `operation/deployment-execution/health-check-report.md` | deployment-execution | Partly Met |
| NFR4 | requirements.md | Drafts cannot be read through search or related content, through the function or with the public key; database tests cover both | 70 of 70 database tests pass on Supabase, and the handler tests pass | CI run 49526122345, `articleHandler.test.ts` | build-and-test | Met |
| NFR5 | requirements.md | Search texts are not stored, logged or sent to a third party | No such code; the tests check that they are not logged | `useArticle.test.tsx`, code review | build-and-test | Met |
| NFR6 | requirements.md | Database and function work with the site that is live before the release | The migration only adds; the function still accepts every request the live site sends | Code review, not a rehearsal | build-and-test | Met |
| NFR7 tests | requirements.md | A test for each requirement in FR1 to FR5, and existing tests pass | 279 unit and 81 browser tests pass. FR4.3 is a deploy step, tried locally with both a placeholder and another address. FR5.3 was checked in screenshots | CI run 49526122345 and local runs | build-and-test | Met |
| NFR7 coverage | `vitest.config.ts` | At least 80% of lines | 98.8% | `npm run test:coverage` | build-and-test | Met |
| NFR7 monitoring | requirements.md | The release check and the monitor cover `/sok`, `/om-torgny` and search | Both do, and both scripts were run against local servers | `ci.yml`, `monitor.yml` | build-and-test | Met |
| CI before merge | Testing Contract | Tests run in CI before merge | Not applicable: the plan runs no CI Pipeline stage. The project's own CI does run on every pull request | - | - | N/A |

## Readiness

- **Build:** ready.
- **Tests:** all pass. The article page's speed was fixed on 2026-12-15, after the first approval of this summary.
- **Release:** ready. The contact address is set and the speed check passes.

## Known points

- **The speed check in CI sometimes fails on `/eu` without a code fault.** It measured 3,304 ms in run 49519607708 on `main`, which does not contain this work. One of three samples did the same in the run of this work. A failure there blocks a release until the job is run again.
- **Two new pages are not in the speed check in CI:** `/sok` and `/om-torgny`.
