# Test results

Run on 2026-12-15 on the development machine with Node 22.23.5, on the finished and uncommitted code. Nothing was deployed.

## Build

Success, with placeholder values.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node | - | Pass | - | - |
| Unit tests | jsdom | 278 in 21 files | 278 | 0 | 0 |
| Cypress | a real browser engine | 80 in 7 files | 80 | 0 | 0 |
| Database tests | PGlite, a stand-in for Supabase | 70 in 4 files | 70 | 0 | 0 |
| Lighthouse | Chrome, mobile | 9 runs on 3 pages | Pass | 0 | 0 |

- The unit test run covers every file named in `unit-test-instructions.md`, so that command was not run separately.
- The database tests ran with a hand-written replacement for pgTAP and for Supabase's roles. They have not run on Supabase.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines.

| Lines | Statements | Branches | Functions |
|---|---|---|---|
| 98.8% | 97.5% | 95.57% | 98.05% |

## Page speed

Median run per page. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,723 ms | 0.000 |
| An article | 2,405 ms | 0.000 |
| `/eu` | 754 ms | 0.000 |

The new pages are not in `lighthouserc.json`. During Code Generation they were measured with a temporary setup: `/sok?q=energi` at 754 ms and `/om-torgny` at 753 ms, with a layout shift of at most 0.010.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| Database tests on Supabase | Needs Docker | CI, on a pull request or a push to `main` |
| The function against a real database | Needs a deployed function | The release check in Deployment Execution |
| Search time on the live site | Needs the release | The release check in Deployment Execution |

## Target verification

The matrix is in `build-and-test-summary.md`.
