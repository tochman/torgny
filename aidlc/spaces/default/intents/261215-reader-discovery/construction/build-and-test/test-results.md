# Test results

Run on 2026-12-15, locally with Node 22.23.5 and in CI run 49526122345 on draft pull request 8, commit 36c2b65. Nothing was deployed.

**Outcome: everything passes.** An earlier run failed on the speed of the article page, which is now fixed.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom, locally and in CI | 279 in 21 files | 279 | 0 | 0 |
| Cypress | a real browser engine, locally and in CI | 81 in 7 files | 81 | 0 | 0 |
| Database tests (pgTAP) | Supabase in CI, and PGlite locally | 70 in 4 files | 70 | 0 | 0 |
| Lighthouse | Chrome, mobile, in CI | 3 pages | 3 pages | 0 | 0 |

The unit test run covers every file named in `unit-test-instructions.md`, so that command was not run separately.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines.

| Lines | Statements | Branches | Functions |
|---|---|---|---|
| 98.8% | 97.5% | 95.57% | 98.05% |

## Page speed

Median run per page. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Locally | In CI | Layout shift, locally |
|---|---|---|---|
| `/` | 1,733 ms | 1,734 ms | 0.000 |
| An article | 2,371 ms | 2,328 ms | 0.000 |
| `/eu` | 754 ms | 753 ms | 0.001 |

The new pages are not in `lighthouserc.json`. During Code Generation they were measured with a temporary setup: `/sok?q=energi` at 754 ms and `/om-torgny` at 753 ms, with a layout shift of at most 0.010.

## Fixed: the article page painted its main image too late

- **First run:** CI run 49523945261 (commit a47a5aa) measured 2,780, 2,778 and 2,404 ms on an article page. The limit is 2,500.
- **Not noise:** in eight CI runs on `main` the same page measured 2,328 to 2,406 ms in all 24 samples.
- **Cause:** the related content asked for its data and a 200 kB photo while the main image was loading.
- **Decisions 2026-12-15:** the product owner first accepted the failure, and then chose to fix it before the release.
- **Fix:** commit 36c2b65 loads the related content when the reader comes near the end of the article. The limit was not changed.
- **After the fix:** 2,403, 2,328 and 2,327 ms in CI run 49526122345.

## A CI job that had to be run again

In the first attempt of run 49526122345 the database job stopped before any test ran: port 54322 was already in use on the CI machine. The second attempt passed on the same commit.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| The function against a real database | Needs a deployed function | The release check in Deployment Execution |
| Search time on the live site | Needs the release | The release check in Deployment Execution |

## Target verification

The matrix is in `build-and-test-summary.md`.
