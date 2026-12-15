# Service levels

The targets are unchanged.

| Service level | Target | Window | Measured | Status |
|---|---|---|---|---|
| Availability | 99.5% of monitor runs succeed | 30-day rolling | The latest 100 runs succeeded, from 2026-12-14 17:49 to 2026-12-15 20:23 UTC | Met so far |
| Response time, `home` | p95 under 1,000 ms | 30-day rolling | 1,268 to 2,042 ms in the nine runs since the release | **Missed**, as before this work |

`feed` now counts towards availability. The slow response time was found earlier and needs its own piece of work. See `261215-editor-tool/operation/observability-setup/slo-config.md`.

## Receiving analyses

| Signal | Kind | Limit | Now |
|---|---|---|---|
| Time since the last successful read | Health | Warning in the tool after 3 hours | Never read: the feed is not live |
| Failed fetches | Errors | Each one is shown in the tool | 0 |

There is no percentage target yet, since nothing has been received. Set one when the feed has been live for a month.
