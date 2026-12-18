# Smoke Test Results: archive, restore and permanent delete (US-0612)

## Pipeline smoke test (CI run 50263752640, final attempt)

**Pass.** The "Smoke test the live site" step in `.github/workflows/ci.yml` checked `https://torgnymagasin.se` for:

- the site pages and the `articles` function's actions
- the link preview of the home page and of an article, including its image
- the security headers
- the editor tool's sign-in form
- `editorial_list` refusing a call without sign-in
- the `feed` and `write-draft` functions refusing unsigned calls

The earlier attempt failed only on the article link preview (see `deployment-log.md`).

## Manual checks after the deploy (2026-12-18)

| Check | Result |
|---|---|
| `https://torgnymagasin.se/` | 200 |
| `https://torgnymagasin.se/eu` | 200 |
| `https://torgny.netlify.app/eu` | 301 to `https://torgnymagasin.se/eu` |
| `http://torgny.netlify.app/eu` | 301 to https (Netlify), then 301 to `https://torgnymagasin.se/eu` |
| `https://www.torgnymagasin.se/eu` | 301 to `https://torgnymagasin.se/eu` |
| Article link preview (`og:title`, `og:url`) | Headline present, `og:url` on torgnymagasin.se |

## Uptime check

The Monitor workflow, run 50266155060 against `https://torgnymagasin.se`: **success**. All pages, previews and rendered pages were OK on the first attempt. The `articles` function's home call took 1717 ms against a 1000 ms budget. That is a latency warning from the first call after the deploy, not a failure.

## Not checked live

The archive, restore and delete actions were not run against production. There is no administrator yet, and no article should be archived or deleted just to test. The database tests in CI cover them.
