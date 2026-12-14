# Smoke Test Results — Implement the Torgny design

## Pipeline smoke checks

| Run | Commit | Result |
|---|---|---|
| CI 49373331350 (release 1) | `7376382` | passed: app shell on `/`, an article route, `/eu`, `/skribenter/bart-ketling`; function `list`, `home`, EU section list, `contributor` all HTTP 200 |
| CI 49376607953 (release 2) | `fe3a2f7` | passed, same checks |

## Checks from outside the pipeline (after release 2, about 19:55 UTC)

### Pages (https://torgny.netlify.app)

| Path | HTTP |
|---|---|
| `/` | 200 |
| `/eu` | 200 |
| `/politik` | 200 |
| `/skribenter` | 200 |
| `/skribenter/bart-ketling` | 200 |
| `/articles/europa-behover-en-gemensam-energipolitik` | 200 |
| `/images/sample/CREDITS.md` | 200 |

The live stylesheet contains the release 2 changes (desktop breakpoint `80rem`, grid columns on the news cards). The published Netlify deploy is the pipeline's (19:51), and Netlify's own builds are off.

### `articles` function

| Request | HTTP | Time |
|---|---|---|
| `list` | 200 | 0.25 s |
| `home` | 200 | 0.51 s |
| `list`, section `eu` | 200 | 0.20 s |
| `contributor` `bart-ketling` | 200 | 0.21 s |
| `contributors` | 200 | 0.31 s |
| `get` of the original article | 200 | 0.37 s (contributor "Torgnys redaktion", `author_name` kept) |
| `get` of an unknown slug | 404 | 0.16 s |

After release 1, `home` returned all seven slots filled (lead, Big Question, opposing views, notice, EU monitor, contributor, ad).

### In a real browser (Electron/Chromium, after the Netlify fix)

`/` and `/eu` loaded with no console errors and every homepage module showing (screenshots in `coverage/shots-live/`, gitignored). After release 2, the homepage was checked against production data at 1100, 1279 and 1280 px (`coverage/shots3/`, `coverage/shots4/`): no text over images, wordmark visible.

## Verdict

Passed.
