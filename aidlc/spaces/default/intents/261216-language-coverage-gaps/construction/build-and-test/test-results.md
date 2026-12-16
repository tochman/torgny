# Test results

Run on 2026-12-16, on this computer and in CI on draft pull request 24, run 49782438936. Both tested this work together with `main`, including pull request 23. Nothing was deployed.

**Outcome: everything passes.** The page speed check failed on the first attempt and passed on the second. The cause is older than this work.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom and Node, locally and in CI | 902 in 56 files | 902 | 0 | 0 |
| Cypress | A real browser engine, in CI | 126 in 9 files | 126 | 0 | 0 |
| Database tests (pgTAP) | Supabase in CI | 386 in 9 files | 386 | 0 | 0 |
| The whole chain | Supabase in CI | 10 in 2 files | 10 | 0 | 0 |
| Lighthouse, second attempt | Chrome, mobile, in CI | 3 pages | 3 | 0 | 0 |
| `npm audit` | Locally | - | No known vulnerabilities | - | - |

The full unit run includes the files in `unit-test-instructions.md`. Locally, 124 of 126 Cypress tests passed before the merge with pull request 23. The two failures came from this computer: a busy port, and a keyboard test that fails here without this work too.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% of lines: 96.77% of lines, 91.86% of branches.

## Page speed

Largest contentful paint, median of three measurements. Limit 2,500 ms.

| Page | First attempt | Second attempt |
|---|---|---|
| `/` | 1,883 ms | 1,883 ms |
| An article | 2,478 ms | 2,480 ms |
| `/eu` | **3,380 ms** | 754 ms |

Layout shift is at most 0.001 on every page in the second attempt.

`/eu` gets one of two values: about 750 ms when the measurement counts the introduction as the largest element, and about 3,400 ms when it counts the first article's picture. Both happen with the same code. The same failure was in run 49773192251 on the branch for pull request 22, before this code existed. This work does not change that page or its pictures.

The higher value is what the picture takes on a slow phone connection, so it is a real weakness of the page and not only of the check.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| The release itself | Needs a release | Deployment Execution |
| The migration on the live data | Needs a release | Deployment Execution |
| Firefox and Safari | No such tests in this project | Not planned |

## Target verification

The matrix is in `build-and-test-summary.md`.
