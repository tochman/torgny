# Smoke test results: editor tool

**Verdict: passed, for everything that can be checked without an editor account.**

## Pipeline check (run 49581207689)

All site routes and all 11 requests to the `articles` function answer HTTP 200. The sign-in form is shown at `/redaktion` in a real browser. The editorial list is refused without sign-in (HTTP 401). No header was missing.

## Checked from outside after the release

| Check | Result |
|---|---|
| `/redaktion` in headless Chrome | The sign-in form, with the right design |
| An article page | Looks right |
| Editorial list with the public key | Refused, 401 |
| `add_editor` with the public key | Not reachable, 404 |
| The schema with the drafts | Not exposed, 406 |
| Adding an article with the public key | Refused by the access rules, 401 |
| Headers on `/redaktion` and the pages below it | Not indexed, no referrer, cannot be framed |
| Headers on the homepage | Cannot be framed |

## Not checked live

Signing in, saving, uploading an image, previewing, publishing and scheduling. There is no account yet. All of it except the preview is tested against a real Supabase in CI, and the preview in Cypress.
