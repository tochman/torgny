# Smoke test results: finish the partly live stories

**Verdict: passed.**

## Pipeline check (run 49504475012)

The site answers on `/`, an article route, `/eu`, `/sverige` and `/skribenter/bart-ketling`. The function answers HTTP 200 for `list`, `home`, the EU list, `filters`, a list with four filters combined, and `contributor`.

## Function, checked from outside after the release

| Request | HTTP | Time | Answer |
|---|---|---|---|
| `list` | 200 | 238 ms | Every article has an origin |
| `home` | 200 | 348 ms | All seven slots filled, the ad included |
| `filters`, EU | 200 | 109 ms | Five formats, one area, four topics, two languages |
| `filters`, Sverige | 200 | 125 ms | Two formats, two topics, one language |
| `list`, Sverige | 200 | 128 ms | 2 articles |
| `list`, unknown topic | 200 | 115 ms | Empty list, no error |
| `list`, unknown language | 400 | 60 ms | Refused, as intended |
| `contributor`, Bart Ketling | 200 | 164 ms | Language `sv` |
| `get`, unknown article | 404 | 122 ms | Not found, as intended |

## Pages, checked in a real browser on the live site

- The menu leads to the Sverige page, which lists its articles.
- The language filter changes the address, and the back button clears it.
- An unknown topic gives the empty result, and an unknown format is ignored.
- The article page shows its origin. The profile marks its text as Swedish. The ad is labelled.
- The language switch is remembered after a reload.
- No sideways scroll at 320 px on `/`, `/eu` and `/sverige`.

## Not checked live

No published article has the origin external analysis or sponsored, or one of the five new formats, so those labels are tested only in CI.
