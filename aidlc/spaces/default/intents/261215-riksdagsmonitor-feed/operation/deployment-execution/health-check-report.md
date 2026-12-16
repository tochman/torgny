# Health check: analyses from Riksdagsmonitor

Checked on 2026-12-15, shortly after the deploy finished at 18:30 UTC.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site and functions | HTTP 200 | As expected | Healthy |
| Migration | `20261217090000` is the latest | As expected | Healthy |
| Published articles | 10, unchanged | 10, unchanged | Healthy |
| Hourly job | On, 17 minutes past every hour | As expected | Healthy |
| Address and key for the hourly read | Both exist | As expected | Healthy |
| Functions that store analyses | Only the service role may run them | As expected | Healthy |
| Last read of Riksdagsmonitor | Fails until its feed is live | Failed with 404 | As expected |
| `feed`, answer time | Under 5 s | 104 to 209 ms in three calls. The function was already running | Healthy |
| Response time, `home` | Under 1,000 ms | 1,140 ms, the first request after the deploy | Above target |
| Response time, the other requests | Under 1,000 ms | 201 to 871 ms, except one search at 1,130 ms | One above target |
| Monitor, run 49615266421 | Passes | Passes, with the new check of `feed` | Healthy |

The slow function for articles is known from before and has its own follow-up.
