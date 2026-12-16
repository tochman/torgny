# Test results

Run on 2026-12-16, on this computer with Node 22 and in CI on draft pull request 14: run 49700820530 (commit c033bb0). Nothing was deployed.

**Outcome: everything passes**, also against a real Supabase.

## Build

Success, locally and in CI.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node, locally and in CI | - | Pass | - | - |
| Unit tests | jsdom and Node, locally and in CI | 710 in 46 files | 710 | 0 | 0 |
| Cypress | A real browser engine, locally and in CI | 109 in 9 files | 109 | 0 | 0 |
| Database tests (pgTAP) | Supabase with Postgres 17 in CI, and PGlite locally | 310 in 7 files | 310 | 0 | 0 |
| The whole chain | Supabase in CI | 7 in 2 files | 7 | 0 | 0 |
| Lighthouse | Chrome, mobile, locally and in CI | 3 pages | 3 pages | 0 | 0 |
| `npm audit` | Locally | - | No known vulnerabilities | - | - |

The full unit run includes the files in `unit-test-instructions.md`.

## Added in this stage

No test called the real `articles` function, and its list query is new. `feed.integration.test.ts` now follows an analysis from a signed notification, through a decision and publication, to what that function gives a reader: the article, the list, the search and the homepage. It also shows that the note and the editor's name are not in the reader's article.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines: 96.54% of lines, 91.89% of branches.

## Page speed

Median of three runs in CI. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,741 ms | 0 |
| An article | 2,480 ms | 0 |
| `/eu` | 753 ms | 0.001 |

The article page passes with 20 ms to spare, the same as before this work. The article that is measured has no sources.

## Not run

| Check | Why | Where it runs |
|---|---|---|
| The release itself, and reading the live lists after it | Needs a release | Deployment Execution |
| A real analysis from Riksdagsmonitor | Its feed is not live yet | When it is |
| Firefox and Safari | No such tests in this project | Not planned |

## Target verification

The matrix is in `build-and-test-summary.md`.
