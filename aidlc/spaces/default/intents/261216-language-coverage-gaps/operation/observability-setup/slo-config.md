# Service levels

The targets are unchanged.

| Service level | Target | Window | Measured | Status |
|---|---|---|---|---|
| Availability | 99.5% of monitor runs succeed | 30-day rolling | 98 of the latest 100 runs, from 2026-12-15 09:26 to 2026-12-16 11:47 UTC | **Missed.** Both failures were link previews, before this release |
| Response time, `home` | p95 under 1,000 ms | 30-day rolling | 1,289 ms in the run after the release. One run, not a p95 | Above the target, as before this work |

Both come from the slow `articles` function. It needs its own piece of work.

For this work the health signal is that the newest article can be fetched, and the error signal is failed requests in the log of `articles`.
