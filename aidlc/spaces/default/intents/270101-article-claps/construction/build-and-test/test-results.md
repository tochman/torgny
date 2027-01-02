# Test Results: clapping for an article (US-0311)

Run on 2027-01-02.

## Results in CI

Run 53269700323, commit `8f88148`, draft pull request #48. Everything passed:

| Job | Result |
|---|---|
| Lint, type check, unit tests, build | Passed, 2124 of 2124 in 121 files |
| Database tests (pgTAP) | Passed, 1127 of 1127 in 26 files, including `article_claps.test.sql` |
| The tests of the whole chain | Passed, 89 of 89 |
| Browser tests (Cypress, Electron) | Passed, 247 of 247 in 20 files, including 8 for claps and the older keyboard tests |
| Loading (Lighthouse, mobile) | Passed, all four pages within the limits |
| Deploy | Skipped, as for every pull request |

## Results on this computer

| Check | Result |
|---|---|
| `npm run test:coverage` | Passed, exit code 0. 95.79% of the lines (5872 of 6130) |
| `npm run lint`, `npm run typecheck` | Passed |
| Many claps at once, in a temporary local PostgreSQL 17 (during code generation) | 30 calls at once from one address, each with 50 claps: 20 saved, 10 refused, 1,000 claps in all |

`editor.cy.ts` failed 1 of 18 on this computer during code generation, a keyboard test that is known to fail on macOS. It passed in CI.

## Loading

| Page | Largest element, three runs | Layout shift |
|---|---|---|
| `/` | 1.89 to 2.00 s | 0 |
| The article, with claps | 2.40 to 2.41 s | 0 |
| `/eu` | 2.26 to 2.33 s | 0.001 |
| `/skribenter` | 0.76 s | at most 0.03 |

The limits are 2.5 s and 0.1. The article is the page closest to its limit.

## Not run

- The live function `claps`, and the new steps in the release and the monitor. They run for the first time at the release.
- Whether Supabase passes on the reader's address in `CF-Connecting-IP`. The release checks it before the site is changed.
- A screen reader, Safari and Firefox.
