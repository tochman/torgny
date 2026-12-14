# Smoke Test Results — production, 2026-12-14

**Status: PASSED.**

## Pipeline smoke step (run 49318476929)

| Check | Expected | Result |
|---|---|---|
| `GET https://torgny.netlify.app/` | app shell (`id="root"`) | passed |
| `GET /articles/smoke-check-route` (SPA fallback) | app shell | passed |
| `POST {VITE_SUPABASE_URL}/functions/v1/articles` `{"action":"list"}` | HTTP 200 | HTTP 200 |

## Independent checks after deploy (run from this machine)

| Check | Expected | Result |
|---|---|---|
| `GET /` | 200 + app shell | 200, shell present |
| `GET /articles/does-not-exist` | 200 + app shell (SPA not-found page) | 200, shell present |
| function `list` | 200 | 200, `{"articles":[]}` (production is not seeded) |
| function `get` unknown slug | 404 | 404 |
| function `get` malformed slug | 400 | 400 |
| REST `GET /rest/v1/articles` as anon | only published rows | `[]` |

## Pre-deployment gates (same run)

Lint, type check, unit tests with the 80% floor, build, Cypress e2e in a real browser, and the pgTAP database tests all passed.

## Not checked

The article page with real content, because production has no articles yet. The same page is covered by the Cypress tests against fixtures.
