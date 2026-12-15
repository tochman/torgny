# Test results

Run on 2026-12-15 on this computer with Node 22. Nothing was deployed.

**Outcome: everything that can run here passes. The tests against a real Supabase have not run.**

## Build

Success.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node | - | Pass | - | - |
| Unit tests | jsdom and Node | 645 in 42 files | 645 | 0 | 0 |
| The command in `unit-test-instructions.md` | jsdom and Node | 11 files | All | 0 | 0 |
| Cypress | a real browser engine | 102 in 9 files | 102 | 0 | 0 |
| Database tests (pgTAP) | PGlite, with stand-ins for the key store and the hourly job. Run in Code Generation | 235 in 6 files | 235 | 0 | 0 |
| Lighthouse | Chrome, mobile | 3 pages | 3 pages | 0 | 0 |
| `npm audit` | - | - | No known vulnerabilities | - | - |

## Riksdagsmonitor's own code against Torgny's

Run on this computer with the code of Riksdagsmonitor's pull request 8. It is not part of the test suite.

- Its feed builder made 520 files and an index. All pass Torgny's format check. Two have a text.
- Its sender's signed notifications were accepted, and both analyses were fetched and stored in a stand-in. With another secret, all were refused.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines.

| Lines | Statements | Branches | Functions |
|---|---|---|---|
| 96.39% | 94.96% | 91.23% | 95.16% |

## Page speed

Median of three runs. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,784 ms | 0 |
| An article | 2,448 ms | 0 |
| `/eu` | 755 ms | 0.001 |

## Not run

| Check | Why | Where it runs |
|---|---|---|
| Database tests on Supabase | Need Docker | CI, on a pull request |
| `feed.integration.test.ts`: the real function, from a notification to what an editor sees | Needs Docker | CI, on a pull request |
| The new release and monitoring steps | Need a deployed function | Deployment Execution |
| Firefox and Safari | No such tests in this project | Not planned |

## Target verification

The matrix is in `build-and-test-summary.md`.
