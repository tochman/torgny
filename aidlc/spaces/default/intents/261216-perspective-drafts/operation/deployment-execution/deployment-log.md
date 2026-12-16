# Deployment log: editorials that Claude writes

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-16, UTC.

| Time | Event |
|---|---|
| 10:17 | The product owner has approved the release, with the feature off. Pull request 22 is merged as `67f3b82` |
| 10:22 | All four gate jobs pass on `main`; the deploy starts (run 49773212051) |
| 10:22:43 | `write-draft` is deployed for the first time. The migration was applied just before. `articles` and `feed` had no changes |
| 10:23:54 | The site is deployed, and the live check starts |
| 10:24:31 | **The live check fails:** the link preview of `/articles/kramen` has no headline in three tries |
| About 10:27 to 10:30 | The same commit is deployed again with the failed job only. Nothing had changed in the database or the functions. The whole live check passes |

## Database migration

`20261219090000_perspective_drafts.sql` was applied. It was the only new migration. The 10 published articles and both received analyses are unchanged: the same fingerprints before and after.

## The failed check

- **What happened:** the function that writes link previews waits at most 1.5 seconds for the `articles` function, and otherwise sends the general preview. `articles` answered slowly during the check, in up to 2.7 seconds.
- **Not caused by this release, as far as can be seen:** the code of `articles` is unchanged. In the 24 hours before the release, 279 of 1,950 requests to it (14%) took more than 1.5 seconds.
- **What it means for readers:** a shared link sometimes gets the general preview instead of the article's own. The page itself always opens.
- **Afterwards:** 12 of 12 tries showed the right preview, and the monitor found it at the first try.
- **Follow-up, not done:** make `articles` faster, or let the preview wait longer.

## One speed check failed on the pull request

The run on the pull request's last commit (49773192251) failed its speed check: `/eu` took 3,379 ms, with a limit of 2,500. That commit only changed records. The page took about 753 ms in the run before and passed on `main` with the same code, so it looks like a slow test computer. The cause is not proven.

## Rollback

Not needed. The steps are in `operation/deployment-pipeline/rollback-runbook.md`.

## Left to do

- The product owner approves the editorial line, sets `ANTHROPIC_API_KEY` in Supabase, and confirms that Riksdagsmonitor allows this use.
- An editor looks at a selected analysis in the tool. The signed-in pages have not been seen live, since they need the editor's own account.
