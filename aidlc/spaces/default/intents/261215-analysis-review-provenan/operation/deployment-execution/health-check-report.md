# Health check: editorial review and sources

Checked on 2026-12-16, shortly after the deploy finished at 02:33 UTC.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site and functions | HTTP 200 | As expected | Healthy |
| Migration | `20261218090000` is the latest | As expected | Healthy |
| Published articles | 10, unchanged | 10, unchanged | Healthy |
| Analyses | 2, unchanged | 2, unchanged | Healthy |
| New tables | Row security on | On for both | Healthy |
| New functions | Signed-in users only | As expected. No internal function is open to visitors | Healthy |
| Hourly read | On, 17 minutes past every hour | As expected. The last read, before the release, succeeded | Healthy |
| Monitor, run 49702641298 | Passes | Passes | Healthy |

## Answer times

Target: under 1,000 ms. Twelve requests each, from the product owner's computer:

| Request | Median | Slowest |
|---|---|---|
| `home` | 367 ms | 471 ms |
| All articles | 165 ms | 188 ms |
| Search | 230 ms | 292 ms |

From GitHub's computers it is slower, as before the release. The monitor measured `home` at 1,392 ms after the release, and at 986 to 1,639 ms in its four runs before it. In the live check, three searches took about 1,030 ms each. The monitor's searches took 498 to 1,134 ms before the release and 774 ms after. Nothing suggests that the release made it slower. The slow function has its own follow-up since earlier.
