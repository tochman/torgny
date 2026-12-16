# Deployment log: language links and coverage area for analyses

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-16, UTC.

| Time | Event |
|---|---|
| Before 11:39 | The product owner approves the release. All checks pass on the last commit of pull request 24, `db81e16` (run 49787114135) |
| 11:39:54 | Pull request 24 is merged as `d48d902` |
| 11:44:45 | All four gate jobs have passed on `main`; the deploy starts (run 49788011473) |
| 11:44:57 | The migration is applied, in under a second |
| 11:45:11 | `articles` is deployed. `feed` and `write-draft` had no changes |
| 11:46:04 | The site is deployed, and the live check starts |
| 11:46:35 | The live check has passed, on the first try |
| 11:47:30 | The monitor is started by hand and passes (run 49789329990) |

## Database migration

`20261220090000_analysis_languages.sql` was applied. It was the only new migration. The live database was not read before or after, so there is no count of rows that it changed. At the last release, earlier on the same day, no analysis was published, and then there was nothing to change on existing articles.

## Rollback

Not needed. The steps are in `operation/deployment-pipeline/rollback-runbook.md`.

## Left to do

- When an analysis is published in both languages for the first time, open both and follow the link each way.
- When the next article is made from a Riksdagsmonitor analysis, see that it starts with the coverage area Sweden.
- Ask Riksdagsmonitor for the language an analysis was first written in, and the status of each translation (US-0705).
