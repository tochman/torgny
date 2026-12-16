# Service levels

The targets are unchanged.

| Service level | Target | Window | Measured | Status |
|---|---|---|---|---|
| Availability | 99.5% of monitor runs succeed | 30-day rolling | 98 of the latest 100 runs, from 2026-12-15 09:25 to 2026-12-16 10:30 UTC | **Missed.** Both failures were link previews, before this release. The site was up |
| Response time, `home` | p95 under 1,000 ms | 30-day rolling | 1,835 ms in the run after the release | **Missed**, as before this work |

With two runs a day, about 60 in 30 days, one failed run is enough to miss 99.5%.

Both misses come from the slow `articles` function. It needs its own piece of work.

## Drafts

| Signal | Kind | Look closer when |
|---|---|---|
| `write-draft` refuses a stranger itself | Health | The alert comes |
| Failed attempts out of all, from `editorial.draft_runs` | Errors | 2 of the latest 10 have failed |
| Time from request to finished draft | Response time | It takes more than 5 minutes. An attempt is given up after 8 |
| Cost this month | Use | More than 8 of the 10 US dollars are booked |

There is no percentage target for drafts yet. No draft has been written, so nothing is known about what is normal. Decide after the first 20.
