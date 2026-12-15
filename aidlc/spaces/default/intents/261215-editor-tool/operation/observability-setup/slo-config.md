# Service levels

The targets are unchanged.

| Service level | Target | Window | Measured 2026-12-14 20:18 to 2026-12-15 16:26 UTC | Status |
|---|---|---|---|---|
| Availability | 99.5% of monitor runs succeed | 30-day rolling | All 74 runs succeeded | Met so far |
| Response time, `home` | p95 under 1,000 ms | 30-day rolling | Median 1,637 ms, p95 3,021 ms. 71 of 74 runs were above 1,000 ms | **Missed** |
| Loading speed | Largest contentful paint at most 2.5 s, layout shift at most 0.1 | Every change | Article page 2,479 ms before the release | Met, with almost no margin |

A run covers seven pages, two pages rendered in a browser and eight function calls. The error budget for availability is about 14 failed runs per 30 days.

## The missed response time

- It is not caused by the editor tool. 72 of the 74 measurements are from before the release.
- The monitor runs on GitHub's machines, which may be far from the database in Stockholm. Earlier single calls from Europe took about 0.5 s, so readers in Sweden probably wait less than these figures say. That has not been measured over time.
- The first call after a pause is slow, because the function has to start.
- It was already found at the reader discovery release earlier the same day (pull request 9: 54 of 55 runs above the limit), and nothing was changed then. No message is sent, because a slow answer only leaves a warning on the run.

**Recommended next:** measure from Europe, then either make the function faster or set a target that matches how it is measured. This needs its own piece of work.

## The editor tool

It has no service level of its own. With a few editors there is too little use to measure. Set one when editors depend on it daily.
