# Smoke Test Results: editor tool redesign (US-0613)

## Pipeline smoke test (CI run 50280384016)

**Pass.** The "Smoke test the live site" step checked https://torgnymagasin.se: the pages, link previews and security headers. It also checked that the editor tool's sign-in form shows, and that editor functions refuse a caller who is not signed in.

## Manual checks after the deploy (2026-12-18)

| Check | Result |
|---|---|
| `https://torgnymagasin.se/` | 200 |
| `https://torgnymagasin.se/redaktion` | 200 |
| `https://torgny.netlify.app/eu` | 301 to `https://torgnymagasin.se/eu` |
| Live editor tool bundle (`EditorialApp-D7kSluuI.js`) | Holds the new code: it uses the remembered-section key `torgny.editor.section` |

## Not checked live

Nobody has signed in to the live tool by hand to look at the redesign. Cypress drove the tool in a real browser in CI.
