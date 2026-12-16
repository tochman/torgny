# Smoke test results: editorial review and sources

**Verdict: passed, for everything that can be checked without a signed-in editor.**

## Pipeline check (run 49701805512)

All site routes and all 11 requests to the `articles` function answer HTTP 200. The sign-in form is shown at `/redaktion` in a real browser. The editorial list is refused without sign-in (401), and `feed` refuses a notification without a signature (401).

## Checked from outside after the release

| Check | Result |
|---|---|
| All articles, the homepage and a search | Correct, with the new field for the source. This was the riskiest part of the release |
| An article from before | Loads with its contributor and without sources, as it should |
| The homepage, an article and `/redaktion/analyser` in headless Chrome | Shown. The last one asks for sign-in |
| Deciding, marking a reference and preparing an article, with the public key | Refused, 401 |

## Not checked live

- The decision, the references and publishing, as an editor sees them. All of it is tested against a real Supabase in CI, and both real analyses were tried in a local database.
- A published external analysis: there is none.
