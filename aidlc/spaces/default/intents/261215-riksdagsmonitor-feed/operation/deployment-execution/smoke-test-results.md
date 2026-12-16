# Smoke test results: analyses from Riksdagsmonitor

**Verdict: passed, for everything that can be checked without a live feed, a secret and a signed-in editor.**

## Pipeline check (run 49614609005)

All site routes and all 11 requests to the `articles` function answer HTTP 200. The sign-in form is shown at `/redaktion` in a real browser. The editorial list is refused without sign-in (401), and `feed` itself refuses a notification without a signature (401).

## Checked from outside after the release

| Check | Result |
|---|---|
| `/redaktion/analyser` in headless Chrome | The sign-in form, with the right design |
| `feed` without a signature | Refused, 401 |
| `feed` with a made-up signature | Refused, 401. No secret is set, so every notification is refused |
| `feed` with a made-up key for the hourly read | Refused, 401 |
| The list of analyses with the public key | Refused, 401 |
| The functions that store analyses, with the public key | Refused, 401 |
| The database's own way to call other addresses (`net`), with the public key | Not exposed, 406 |

## The hourly read

Started by hand at 18:31. The database called the function with its key, and the answer was 200. The function asked for Riksdagsmonitor's index, got 404, and recorded the read as failed with that reason. That is right while the feed is not live.

## Not checked live

- A signed notification: no secret is set.
- Receiving, reading and linking an analysis: there is none yet. All of it is tested against a real Supabase in CI.
- The list as an editor sees it: that needs the editor's own account.
