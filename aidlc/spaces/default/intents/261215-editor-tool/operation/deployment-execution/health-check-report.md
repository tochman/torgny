# Health check: editor tool

Checked on 2026-12-15, shortly after the deploy finished at 15:54 UTC.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site and function | HTTP 200 | As expected | Healthy |
| Migration | `20261216090000` is the latest | As expected | Healthy |
| Published articles | 9, unchanged | 9, unchanged | Healthy |
| Public read rule | Published, and the time has passed | As expected | Healthy |
| Image storage | JPEG and WebP only, at most 5 MB, upload only when signed in | As expected | Healthy |
| Public sign-up | Closed | Closed | Healthy |
| Accounts and editors | None yet | 0 and 0 | Healthy |
| Response time, `home` | Under 1,000 ms | 1,665 ms, the first request after the deploy | Above target |
| Response time, the other requests | Under 1,000 ms | 280 to 942 ms | Healthy |

The slow first request is the known cold start, which was there before this release.
