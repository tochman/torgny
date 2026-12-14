# Test Results — Build and Test (2026-12-14)

All commands ran from the workspace root on Linux, Node v22.23.5.

## Build

| Command | Exit | Result |
|---|---|---|
| `npm run build` | 0 | `dist/` written: index.html 0.58 kB, CSS 3.52 kB, JS 267.62 kB (85.06 kB gzip) |
| `npm run lint` | 0 | no problems |
| `npm run typecheck` | 0 | app and Cypress TypeScript clean, `strict: true` |

## Unit tests (Vitest, jsdom)

Command: `npx vitest run --coverage src supabase/functions/_shared`. This is the one command in `unit-test-instructions.md`, and it is also the full suite with the project's coverage configuration. Exit code 0.

- Test files: 11 passed (11)
- Tests: 44 passed, 0 failed, 0 skipped

Coverage (v8, over `src/**`):

| Metric | Value | Floor |
|---|---|---|
| Lines | 99.41% (169/170) | 80% |
| Statements | 97.86% (183/187) | — |
| Branches | 91.34% (95/104) | — |
| Functions | 100% (57/57) | — |

## End-to-end tests (Cypress 15, Electron headless, a real Chromium-based browser engine)

The build used placeholder `VITE_*` values. Command: `npm run test:e2e:ci`, which runs `vite preview` with the edge function stubbed by `cy.intercept`. Exit code 0.

- Tests: 6 passed, 0 failed
  - lists articles on the home page and opens one at its stable slug URL (FR1.1)
  - shows every article field, the editorial label and the language (FR1.2–FR1.4)
  - leaves out missing optional fields entirely (FR1.5)
  - shows the not-found page with a link home for an unknown slug (FR1.6)
  - has no horizontal scroll at 360 px and 1280 px (NFR3)
  - passes axe (serious/critical) and the skip link moves focus to main (NFR4)

## Secret scan

All new, untracked files outside `aidlc/`, `.claude/` and `.thadeus/` were searched for JWT-shaped keys, `service_role`, `sk_live` and Netlify token patterns. The only hit is a comment in the CLI-generated `supabase/config.jsonc` naming the `service_role` role. No credential values were found.

## Not executed here

| Test | Reason | Where it runs |
|---|---|---|
| `supabase/tests/articles.test.sql` (4 pgTAP tests: published visible, draft hidden, invalid language rejected, duplicate slug rejected) | Docker is not installed on this machine, so `supabase start` cannot run | CI `database` job, on the first push (Deployment stages) |
| `supabase/functions/articles/index.ts` Deno entry point | Deno and the edge runtime are not installed | the hosted Supabase project after deploy; its logic is covered by the 7 handler unit tests |
| `.github/workflows/ci.yml` | nothing has been pushed yet | GitHub Actions on the first push |

## Failures

None.
