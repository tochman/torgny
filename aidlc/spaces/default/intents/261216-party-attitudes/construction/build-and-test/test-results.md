# Test results

Run on 2026-12-16: on this computer with Node 22, and in CI on draft pull request 26, run 49802062388. Nothing was deployed.

**Outcome: everything passes**, also against a real Supabase. The AI service has not been called.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom and Node, locally and in CI | 947 in 58 files | 947 | 0 | 0 |
| Cypress | A real browser engine, locally and in CI | 135 in 10 files | 135 | 0 | 0 |
| Database tests (pgTAP) | Supabase with Postgres 17 in CI, and PGlite locally | 426 in 10 files | 426 | 0 | 0 |
| The whole chain | Supabase in CI | 10 in 2 files | 10 | 0 | 0 |
| Lighthouse | Chrome, mobile, locally and in CI | 3 pages | 3 pages | 0 | 0 |
| `npm audit` | Locally | - | No known vulnerabilities | - | - |

The full unit run includes the files in `unit-test-instructions.md`.

The whole chain includes a draft that is written with invented attitudes from the database, published by an editor and read by a reader. A stand-in takes the AI service's place.

The first push started no tests, because the branch and `main` had both changed the same usage statistics. `main` was merged into the branch, with no change to the code.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines: 96.97% of lines, 92.08% of branches.

## Page speed

Median of three runs in CI. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,739 ms | 0 |
| An article | 2,479 ms | 0 |
| `/eu` | 754 ms | 0.001 |

The article page passes with 21 ms to spare, the same as before this work.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| A draft by the real AI service with attitudes from the database | It costs money, and no automatic test may call it (NFR6) | The first real draft, after the release |
| Two saves at exactly the same moment | No test has two connections at once. A lock on the table handles it | Not planned |
| The release itself | Needs a release | Deployment Execution |
| Firefox and Safari | No such tests in this project | Not planned |

## Target verification

The matrix is in `build-and-test-summary.md`.
