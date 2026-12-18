# Test Results: editor tool redesign (US-0613)

## Run on this machine (2026-12-18)

| Command | Exit | Result |
|---|---|---|
| `npx tsc -b` | 0 | No errors |
| `npx eslint src` | 0 | No problems |
| `npm run test:coverage` (full Vitest suite) | 0 | 60 files, **991 tests passed**, 0 failed |
| `npx vite build` | 0 | Built |

## Coverage

Statements 95.61%, branches 92.03%, functions 96.13%, **lines 96.86% (2871/2964)**. That is above the 80% line floor in `vitest.config.ts`.

## CI on pull request #28 (run 50275456650)

| Job | Result |
|---|---|
| Lint, type check, unit tests, build | pass |
| End-to-end tests (Cypress) | pass, including the updated `cypress/e2e/analyses.cy.ts` |
| Database tests (pgTAP) | pass. Nothing in the database changed. |
| Core Web Vitals (Lighthouse, mobile) | pass |
| Deploy | skipped: pull requests never deploy |

## Where the checks ran

The editor pages were tested in Vitest with jsdom, and in Cypress in a real browser in CI. Nobody has looked at the redesign by hand in a browser yet.

## Failures

None.
