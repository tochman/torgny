# Smoke test results: the attitudes to the parties in the editor tool

**Verdict: passed, for everything that can be checked without a signed-in editor.**

## Pipeline check (run 49803643119)

All site routes and all 11 requests to the `articles` function answer HTTP 200. The link previews have the right headline and images. The sign-in form is shown at `/redaktion` in a real browser. The editorial list is refused without sign-in (401), and both `feed` and `write-draft` refuse a stranger in their own words (401).

## Checked from outside after the release

| Check | Result |
|---|---|
| `/redaktion/partier` in headless Chrome | Asks for sign-in, and shows nothing about the parties |
| `editorial_attitudes` with the key that everybody can read in the site | Refused, 401 |
| `editorial_save_attitudes` with the same key | Refused, 401 |
| The site's public code file | Has neither the scale nor the new functions |
| An article that Claude wrote, in headless Chrome | Loads, with the text about AI and nothing about attitudes |

## Not checked live

- The page as a signed-in editor sees it. It needs the editor's own account. It is tested in a browser with a stand-in, and the database part on a real Supabase in CI.
- A draft with the saved attitudes. None are saved yet.
