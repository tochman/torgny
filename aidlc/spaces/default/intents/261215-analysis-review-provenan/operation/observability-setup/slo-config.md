# Service levels

The targets are unchanged.

| Service level | Target | Window | Measured | Status |
|---|---|---|---|---|
| Availability | 99.5% of monitor runs succeed | 30-day rolling | The latest 100 runs succeeded, from 2026-12-14 23:35 to 2026-12-16 02:34 UTC | Met so far |
| Response time, `home` | p95 under 1,000 ms | 30-day rolling | 1,361 and 1,392 ms in the two runs since the release. 986 to 1,639 ms in the four before it | **Missed**, as before this work |

The slow response time was found earlier and needs its own piece of work. From the product owner's computer the median was 367 ms.
