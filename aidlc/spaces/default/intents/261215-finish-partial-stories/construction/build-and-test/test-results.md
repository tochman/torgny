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
| Database tests (pgTAP) | Supabase in CI | 36 in 3 files | 36 | 0 | 0 |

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

## CI run on pull request 6

Run 49500236892, commit defd497. Nothing was deployed.

| Job | Result |
|---|---|
| Lint, type check, unit tests, build | Pass |
| Database tests (pgTAP) | Pass: 36 of 36, on Supabase |
| Core Web Vitals (Lighthouse) | Pass |
| End-to-end tests (Cypress) | **Fail** |

### Failure: the page scrolls sideways on a 320 px screen with a visible scrollbar

- **Tests:** "has no horizontal scroll at 320 px" and the matching header test.
- **Assertion:** `scrollWidth at 305px`, expected at most 305, got 309.
- **Cause:** on Linux the scrollbar takes 15 px of the 320, which leaves 305. The phone header needs 309, because the logo can no longer shrink since this build. macOS hides the scrollbar, so the tests passed locally.
- **Root cause stage:** Code Generation, `src/app/SiteHeader.tsx`.
- **Candidate fix:** make the gap between the language switch and the menu button smaller on phones, from 10 to 4 px. The header then needs 303 px. Add a 305 px case to the header test, so that it also fails on macOS.

### Second failure: the article list on `/eu` at 834 px was not visible in time

- **Assertion:** the list still had `opacity: 0` after 4 seconds. The screenshot of the failure shows the page displayed correctly.
- **Likely cause:** a consequence of the first failure. After the failed 320 px test, every page that fades in took about 3 seconds in the rest of that spec, against 0.1 to 0.2 seconds in earlier runs on `main`. The article page has no fade-in and stayed fast.
- **Not confirmed.** The next CI run shows it: with the first failure fixed, this one should be gone.

## Target verification

The matrix is in `build-and-test-summary.md`.

## Loop-Back Log

### Loop-back 1 — 2026-12-15T08:47:18Z

- **Diagnosis:** the phone header needs 309 px, but a 320 px screen with a 15 px scrollbar leaves 305.
- **Root-cause stage:** code-generation
- **Planned fix:** in `src/app/SiteHeader.tsx`, a 4 px gap instead of 10 between the language switch and the menu button on phones. In `cypress/e2e/shell.cy.ts`, a 305 px case in the header test.
- **Estimated impact:** two small edits and one CI run; no cost; low risk, only the phone header changes.
