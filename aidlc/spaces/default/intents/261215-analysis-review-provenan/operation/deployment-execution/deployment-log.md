# Deployment log: editorial review and sources

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-16, UTC.

| Time | Event |
|---|---|
| 02:28 | The product owner has approved the release. Pull request 14 is merged as `3722d66` |
| 02:31 | All four gate jobs pass on `main`; the deploy starts (run 49701805512) |
| 02:31:52 | The migration is applied |
| 02:32:04 | Both functions are deployed |
| 02:33:04 | The site is deployed, and the live check starts |
| 02:33:16 | The live check passes |

## Database migration

`20261218090000_analysis_review.sql` was applied. It was the only new migration. The 10 published articles are unchanged: the same fingerprint of ids and times before and after. Both received analyses are still there.

## Rollback

Not needed. The steps are in `operation/deployment-pipeline/rollback-runbook.md`.

## Left to do

- An editor looks at the two analyses in the tool. The signed-in pages have not been seen live, since they need the editor's own account.
- The product owner confirms that Riksdagsmonitor allows its texts to be published in full. No external analysis is published before that.
- The next hourly read, 03:17 UTC, is the first with the new `feed` function.
