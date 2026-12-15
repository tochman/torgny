# Deployment log: editor tool

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-15, UTC.

| Time | Event |
|---|---|
| 15:37–15:48 | The release is approved, but Supabase reports that public sign-up is still open. Nothing is merged |
| 15:50 | Sign-up is closed and confirmed. There are no accounts. Pull request 10 is merged as `1f5251c` |
| 15:52 | All four gate jobs pass on `main`; the deploy starts (run 49581207689) |
| 15:52:45 | The migration is applied |
| 15:54:03 | Function and site are deployed, and the release check passes |

## Database migration

`20261216090000_editor_tool.sql` was applied. It was the only new migration. The 9 published articles are unchanged: the same fingerprint of ids and times before and after.

## Changes in the release job

Both changes worked in their first real run: the check that sign-up is closed, and secrets given only to the steps that need them.

## Rollback

Not needed. The steps are in `operation/deployment-pipeline/rollback-runbook.md`.

## Left to do

- The product owner creates the first editor account. Until then nobody can use the tool.
- Try the tool live with that account. See `smoke-test-results.md`.
- The article page is close to its speed limit: 2,479 ms of 2,500 in the last measurement before the release.
- There is no privacy policy. It is needed before anyone outside the founding team gets an account.
