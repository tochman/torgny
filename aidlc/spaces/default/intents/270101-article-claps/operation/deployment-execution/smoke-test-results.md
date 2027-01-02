# Smoke Test Results: clapping for an article (US-0311)

Against https://torgnymagasin.se on 2027-01-02, after the release. No check left a clap behind.

| Check | Result |
|---|---|
| The pipeline's own check of the live site | Passed |
| `claps_save`, `claps_take_back` and `editorial_set_claps` without sign-in | All refused with 401 |
| The status of `claps` | 200, ready |
| A call with a made-up `CF-Connecting-IP` | Stopped with 403 before it reaches the function, so that way past the limit is closed |
| The total for three real articles | 200, open, 0 claps |
| `article-claps.cy.ts` against the live site, in Electron (Chromium) | 8 of 8 |
| `privacy.cy.ts` against the live site, in Electron (Chromium) | 5 of 5 |

The browser tests use the live pages, but the answers from the server are made up. So they show that the pages work, not that a real clap is saved on the live site.

## Not checked

- A real clap that is saved, and taken back, on the live site.
- The editor's switch on the live site.
- A screen reader, Safari and Firefox.
