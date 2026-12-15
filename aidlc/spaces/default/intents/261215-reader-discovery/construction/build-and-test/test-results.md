# Test results

Run on 2026-12-15, locally with Node 22.23.5 and in CI run 49523945261 on draft pull request 8, commit a47a5aa. Nothing was deployed.

**Outcome: one failure.** The article page is slower than its limit in CI.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom, locally and in CI | 278 in 21 files | 278 | 0 | 0 |
| Cypress | a real browser engine, locally and in CI | 80 in 7 files | 80 | 0 | 0 |
| Database tests (pgTAP) | Supabase in CI, and PGlite locally | 70 in 4 files | 70 | 0 | 0 |
| Lighthouse | Chrome, mobile, in CI | 3 pages | 2 pages | 1 page | 0 |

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
| `/` | 1,723 ms | 1,732 ms | 0.000 |
| An article | 2,405 ms | **2,778 ms** | 0.000 |
| `/eu` | 754 ms | 755 ms | 0.000 |

The new pages are not in `lighthouserc.json`. During Code Generation they were measured with a temporary setup: `/sok?q=energi` at 754 ms and `/om-torgny` at 753 ms, with a layout shift of at most 0.010.

## Failure: the article page paints its main image too late

- **Check:** Lighthouse in CI, largest contentful paint on an article page.
- **Assertion:** expected at most 2,500 ms, found 2,778. The three runs measured 2,780, 2,778 and 2,404 ms.
- **Not noise:** in eight CI runs on `main` the same page measured 2,328 to 2,406 ms in all 24 samples.
- **Cause:** the related content asks for its data as soon as the article appears, while the main image is loading. It then loads a 200 kB photo for a card further down the page. Both compete with the main image on the simulated phone connection.
- **Root cause stage:** Code Generation, `src/components/RelatedContent.tsx`.
- **Candidate fix:** load the related content only when the reader comes near the end of the article.
- **Decision 2026-12-15:** the product owner accepted the failure. The fix was not made and the limit was not changed.
- **Consequence:** the deploy job needs the speed check to pass, so this failure blocks a release as long as it remains.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| The function against a real database | Needs a deployed function | The release check in Deployment Execution |
| Search time on the live site | Needs the release | The release check in Deployment Execution |

## Target verification

The matrix is in `build-and-test-summary.md`.
