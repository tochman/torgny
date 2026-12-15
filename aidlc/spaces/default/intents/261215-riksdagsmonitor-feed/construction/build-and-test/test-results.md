# Test results

Run on 2026-12-15, on this computer with Node 22 and in CI on draft pull request 12: run 49605355404 (commit 1c0472e) and run 49606115603 (commit 70cd2ae). Nothing was deployed.

**Outcome: everything passes.** This includes the first run against a real Supabase.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom and Node, locally and in CI | 645 in 42 files | 645 | 0 | 0 |
| The command in `unit-test-instructions.md` | jsdom and Node | 11 files | All | 0 | 0 |
| Cypress | a real browser engine, locally and in CI | 102 in 9 files | 102 | 0 | 0 |
| Database tests (pgTAP) | Supabase in CI, and PGlite locally | 235 in 6 files | 235 | 0 | 0 |
| From a notification to what an editor sees | Supabase in CI | 3 | 3 | 0 | 0 |
| The editor tool from before | Supabase in CI | 3 | 3 | 0 | 0 |
| Lighthouse | Chrome, mobile, locally and in CI | 3 pages | 3 pages | 0 | 0 |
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

Median of three runs in CI. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,885 ms | 0 |
| An article | 2,480 ms | 0 |
| `/eu` | 753 ms | 0.001 |

The article page passes with 20 ms to spare. It had 21 ms before this work.

## How fast the function answers

An unsigned call to the real function on a local Supabase in CI:

| Run | First call | Second call |
|---|---|---|
| 49605355404 | 8.7 s for the whole test | Not measured |
| 49606115603 | 634 ms | 5 ms |

The cause of the slow first call is not known. The function starts on that call, and a local Supabase may then download its packages. The test now measures both calls and fails if the second takes 5 seconds or more. If a live notification is ever answered too late, Riksdagsmonitor tries again, and the hourly read catches up.

In the test of the whole chain, the fake source reaches the function's own logic and the real database. The real function itself is only called without a signature.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| A signed notification, and the hourly call, to the function as deployed | Need a deployed function and its secret | Deployment Execution |
| The new release and monitoring steps | Need a deployed function | Deployment Execution |
| Firefox and Safari | No such tests in this project | Not planned |

## Target verification

The matrix is in `build-and-test-summary.md`.
