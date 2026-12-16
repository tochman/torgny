# Deployment log: the attitudes to the parties in the editor tool

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-16, UTC.

| Time | Event |
|---|---|
| 13:06 | The product owner has approved the release. Pull request 26 is merged as `a9dd08b` |
| 13:06:32 | The tests start on `main` (run 49803643119) |
| 13:11:08 | All four test jobs have passed |
| 13:11:12 | The deploy starts. The migration is applied |
| 13:11:42 | `write-draft` is deployed. `articles` and `feed` had no changes |
| 13:13:18 | The site is deployed, and the whole live check has passed on the first try |

## Database migration

`20261222090000_party_attitudes.sql` was applied. It was the only new migration. The 11 published articles, the 13 working versions, the 2 analyses and the draft are unchanged: the same fingerprints before and after.

## Rollback

Not needed. The steps are in `operation/deployment-pipeline/rollback-runbook.md`.

## Left to do

No draft can be written until the product owner has:

1. been given the right to change the attitudes, in Supabase's SQL Editor
2. chosen and saved the attitude to all eight parties at `/redaktion/partier`

Afterwards the product owner should read the first draft before asking for more, and see that its panel names version 1.
