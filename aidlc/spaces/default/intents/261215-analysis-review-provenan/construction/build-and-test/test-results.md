# Test results

Run on 2026-12-16 on this computer with Node 22. Nothing was deployed.

**Outcome so far: everything that can run here passes.** The tests against a real Supabase have not run yet.

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Build, lint, type check | Node | - | Pass | - | - |
| Unit tests | jsdom and Node | 710 in 46 files | 710 | 0 | 0 |
| Cypress | A real browser engine | 109 in 9 files | 109 | 0 | 0 |
| Database tests (pgTAP) | PGlite, Postgres 19, with stand-ins | 310 in 7 files | 310 | 0 | 0 |
| Lighthouse | Chrome, mobile | 3 pages | 3 pages | 0 | 0 |
| `npm audit` | - | - | No known vulnerabilities | - | - |

The full unit run includes the files in `unit-test-instructions.md`.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines: 96.54% of lines, 91.89% of branches.

## Page speed

Median of three runs. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,801 ms | 0 |
| An article | 2,447 ms | 0 |
| `/eu` | 753 ms | 0 |

## Not run yet

| Check | Why | Where it runs |
|---|---|---|
| Database tests on Supabase with Postgres 17 | Needs Docker | CI, on a pull request |
| `npm run test:integration` | Needs Docker | CI, on a pull request |
| The changed `articles` function, with its new list query | Needs Docker. No test called the real function, so one was added in this stage: from a decision to what readers get (`feed.integration.test.ts`) | CI, on a pull request |
| Firefox and Safari | No such tests in this project | Not planned |
