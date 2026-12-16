# Deployment log: analyses from Riksdagsmonitor

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-15, UTC.

| Time | Event |
|---|---|
| 18:25 | The product owner approves the release. Pull request 12 is merged as `5d41ba8`, with the commit in pull request 11 |
| 18:28 | All four gate jobs pass on `main`; the deploy starts (run 49614609005) |
| 18:28:19 | The migration is applied |
| 18:28:30 | Both functions are deployed |
| 18:29:31 | The database has the address of `feed`. Supabase's management API first answered 502, and the step tried again by itself |
| 18:30:53 | The site is deployed, and the release check passes |
| 18:31 | The hourly read is started once by hand, and works |

## Database migration

`20261217090000_source_analyses.sql` was applied. It was the only new migration. The 10 published articles are unchanged: the same fingerprint of ids and times before and after.

## Rollback

Not needed. The steps are in `operation/deployment-pipeline/rollback-runbook.md`.

## Left to do

- Riksdagsmonitor's feed is not live yet (404). The hourly read tries every hour and finds it by itself. Until then the list warns that the source has not been read.
- To get analyses at once, the product owner sets the shared secret. See "After the release" in `operation/deployment-pipeline/deployment-strategy.md`.
- When the first analysis arrives, look at it in the tool, and link an article to it. That has not been tried live.
