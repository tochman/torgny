# Test Results: the guidebook and the films (US-0214)

Run on 2027-01-01.

## Results in CI

Run 53132890316, commit `785b3df`, draft pull request #46. Everything passed:

| Job | Result |
|---|---|
| Lint, type check, unit tests, build | Passed, 96.4% of the lines |
| Database tests (pgTAP), and the tests of the whole chain | Passed, 1026 database tests in 24 files |
| Browser tests (Cypress, Electron) | Passed, 227 of 227 |
| Loading (Lighthouse, mobile) | Passed. Home 1.89 s, article 2.33 s, `/eu` 2.26 s, `/skribenter` 0.76 s |
| Deploy | Skipped, as for every pull request |

## Results on This Computer

macOS, Node 22.24, before the work was committed.

| Command | Exit code | Result |
|---|---|---|
| `npm run lint` | 0 | No errors |
| `npm run typecheck` | 0 | No errors |
| `npm run test:coverage` | 0 | 1969 of 1969 in 114 files. 96.4% of the lines |
| `npm run build` | 0 | Built |
| `cypress run`, all 18 files in three groups at once | 3, 0 and 2 | 222 of 227. See "Failures" |
| `npm run lighthouse` | 0 | All four pages within the limits |

This work's own unit tests and `contributor.cy.ts` are part of these runs.

## Failures

| Test | What happened | Now |
|---|---|---|
| `editor.cy.ts`, publishes by keyboard alone | A list does not change with the keyboard on macOS. Known since earlier work | Passed in CI |
| `attitudes.cy.ts`, saved by keyboard alone | The same | Passed in CI |
| `contributor.cy.ts`, plays the films | Jumping in a film took more than four seconds when three browsers ran at once | The test waits up to 15 seconds and no longer depends on when it looks at the subtitle. What it demands is the same. Six of six runs passed, three at a time |
| `contributor-writing.cy.ts`, invites somebody | Older test, disturbed by three browsers at once | Passed alone, 11 of 11 |
| `analyses.cy.ts`, leads from the menu to a list | The same | Passed alone, 14 of 14 |

## Loading

| Page | Largest element, three runs | Layout shift |
|---|---|---|
| `/` | 1.88 to 1.89 s | 0 |
| The article | 2.33 s | 0 |
| `/eu` | 2.26 s | 0.001 |
| `/skribenter` | 0.75 to 0.76 s | 0.03 |

## Not run

- Safari and Firefox.
