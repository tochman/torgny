# Smoke test results: editorials that Claude writes

**Verdict: passed on the second run, for everything that can be checked without a signed-in editor.** The first run stopped at a link preview, see `deployment-log.md`.

## Pipeline check (run 49773212051, second try)

All site routes and all 11 requests to the `articles` function answer HTTP 200. The link previews have the right headline and images. The sign-in form is shown at `/redaktion` in a real browser. The editorial list is refused without sign-in (401), and both `feed` and `write-draft` refuse a stranger in their own words (401).

## Checked from outside after the release

| Check | Result |
|---|---|
| An article from before, in headless Chrome | Loads, with no text about AI, as it should |
| `/redaktionell-linje` in headless Chrome | "Sidan hittades inte", as it should until the line is approved |
| `/om-torgny` in headless Chrome | Loads, with no link to the editorial line |
| `/redaktion/analyser` in headless Chrome | Asks for sign-in |
| `write-draft` without a sign-in | Refused, 401 |

## Not checked live

- The button for a draft, as an editor sees it. It should answer that the writer is not set up, which is tested against a real Supabase in CI.
- A real draft: the feature is off.
