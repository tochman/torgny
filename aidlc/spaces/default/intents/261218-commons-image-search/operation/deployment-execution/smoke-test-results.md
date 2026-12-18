# Smoke Test Results: Commons image search (US-0614)

## Pipeline smoke test (CI run 50295313968)

**Pass.** The "Smoke test the live site" step checked https://torgnymagasin.se:
- the pages, link previews and security headers;
- that the editor tool's sign-in form shows;
- that the editor functions refuse a caller who is not signed in.

## Manual checks after the deploy (2026-12-18)

| Check | Result |
|---|---|
| `https://torgnymagasin.se/` | 200 |
| `https://torgnymagasin.se/redaktion` | 200 |
| `commons-images` called without a sign-in | 401: refused, as for `write-draft` (NFR1) |
| The live editor tool bundle (`EditorialApp-BwEElbRQ.js`) | Holds the new code, which calls `commons-images` |

## Not checked live

- Nobody has signed in to the live tool by hand to search Commons, pick an image, or get an AI alt text.
- No live call from the server to Wikimedia Commons or to the AI model has been made yet. The first editor search will be the first one.
