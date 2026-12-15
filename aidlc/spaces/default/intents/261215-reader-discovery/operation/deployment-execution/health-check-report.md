# Health check: reader discovery

Checked on 2026-12-15, shortly after the deploy finished at 11:22 UTC.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site | HTTP 200 on every page type | As expected | Healthy |
| Function | 200 on every action, 404 for an unknown article | As expected | Healthy |
| Production monitor | Passes | Passed at 11:22 UTC | Healthy |
| Search time, warm | Under 1,000 ms | Median 148 ms, at most 264 ms, 40 requests in turn | Healthy |
| Search time, cold | Under 1,000 ms | 1,154, 1,636 and 474 ms in the release check; 1,433 ms for the first request afterwards | Above target |
| Migration | Applied | Applied in run 49527936795 | Healthy |
| Public access to unpublished articles | None | A direct query with the public key returned nothing | Healthy |
| Contact address | The real one | `torgny-magasin@auctum.se`, and no placeholder in the live code | Healthy |

The slow requests came right after the deploy or a pause. The homepage request, which this work did not change, took 3,367 ms as the first one in the same check. So the delay most likely comes from the function starting up, not from the search itself. The site has few articles; search time should be measured again when there are many more.

## Found afterwards: the response time target is missed, and was before this release

The service level from the earlier work is p95 under 1,000 ms for the function's `home` request. In the 55 monitor runs from 2026-12-14 20:18 to 2026-12-15 11:22 UTC:

| Runs | Fastest | Median | p95 | Slowest | Over 1,000 ms |
|---|---|---|---|---|---|
| 55 | 986 ms | 1,593 ms | 3,124 ms | 3,175 ms | 54 |

Only the last of these runs came after this release, at 1,895 ms. The monitor calls the function after a pause, so it mostly measures cold starts. With few visitors, many readers probably meet the same delay. The monitor only writes a warning in the run's log when the limit is passed, so nobody was alerted. Nothing has been changed because of this.
