# Smoke Test Results: compare and restore article versions (US-0609)

## Pipeline smoke test (CI run 51002823167, attempt 2)

**Pass:** pages, link previews, security headers, the sign-in form, and refusal of callers who are not signed in.

## Checks after the deploy (2026-12-22)

| Check | Result |
|---|---|
| `https://torgnymagasin.se/` and `/redaktion` | 200 |
| The live editor tool (`EditorialApp-CC2om26E.js`) | holds the new code, which calls `editorial_versions` |
| `editorial_versions` called as a visitor | 401, permission denied (NFR1) |
| Rights in the live database | visitors may not run it; signed-in accounts may call it, and it then checks that they are editors |

## Not checked live

Nobody has signed in to the live tool to compare or restore a version. The live database holds 23 kept versions to try it on.
