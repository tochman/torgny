# Smoke test results: language links and coverage area for analyses

**Verdict: passed on the first run.** The two new things themselves could not be tried live, see below.

## Pipeline check (run 49788011473)

All site routes and all 11 requests to the `articles` function answer HTTP 200. The link previews have the right headline and images. The sign-in form is shown at `/redaktion` in a real browser. The editorial list is refused without sign-in (401), and `feed` and `write-draft` refuse a stranger.

## Checked from outside after the release

| Check | Result |
|---|---|
| `/`, `/sverige`, `/eu`, `/om-torgny`, `/redaktion` | HTTP 200 |
| The newest article in headless Chrome | Loads with its text, and has no language link, as it should: it is not an external analysis |
| `/sverige` and `/eu` in headless Chrome | Load with their articles |
| The texts of the new link | Are in the code that the live site sends |

## Not checked live

- **The link between two languages:** it needs an analysis that is published in both. It is tested in a real browser and against a real Supabase in CI.
- **The coverage area on a new article:** it needs a signed-in editor. It is tested against a real Supabase in CI.
