# Test results

Run on 2026-12-15 on the uncommitted code, with Node 22.24.0.

## Build

Success. `npm run build` transformed 73 modules. The JavaScript is 333.58 kB (102.50 kB gzipped).

## Tests

| Check | Where it ran | Total | Passed | Failed | Skipped |
|---|---|---|---|---|---|
| Lint, type check | Node | - | Pass | - | - |
| Unit tests | jsdom | 218 in 18 files | 218 | 0 | 0 |
| Cypress | a real browser engine | 56 in 5 files | 56 | 0 | 0 |
| Lighthouse | Chrome, mobile | 9 runs on 3 pages | Pass | 0 | 0 |
| Database tests (pgTAP) | not run on Supabase | 36 in 3 files | - | - | - |

The unit test run covers every file named in `unit-test-instructions.md`, so that command was not run separately.

## Coverage

`npm run test:coverage`, exit code 0, floor 80% lines.

| Lines | Statements | Branches | Functions |
|---|---|---|---|
| 97.97% | 96.39% | 94.82% | 96.91% |

## Page speed

Median run per page. Limits: largest contentful paint 2,500 ms, layout shift 0.1.

| Page | Largest contentful paint | Layout shift |
|---|---|---|
| `/` | 1,703 ms | 0.000 |
| An article | 2,404 ms | 0.000 |
| `/eu` | 754 ms | 0.001 |

The article page is only 96 ms under its limit.

## Database tests

Not run on Supabase. They need Docker, which is not used on this machine. During the build, the 36 checks passed on a temporary Postgres 17 with stand-ins for pgTAP and the Supabase roles. That run was not repeated here, so the targets that depend on it are `Unverified`.

They can run in CI without a release: `ci.yml` runs every job on a pull request, and deploys only on a push to `main`.

## Target verification

The matrix is in `build-and-test-summary.md`.
