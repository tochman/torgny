# Deployment log: finish the partly live stories

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-15, UTC.

| Time | Event |
|---|---|
| about 08:45 | Pull request 6 opened |
| about 08:48 | CI failed: sideways scroll on a 320 px screen with a visible scrollbar |
| 08:54 | `main` merged into the branch, after the other computer pushed to `main` (one timestamp conflict) |
| about 08:57 | All CI jobs pass on the fixed code (run 49502316018) |
| 09:08 | Pull request 6 merged as `8584fda`, after the person chose "Merge it now" |
| 09:10 | All four gate jobs pass on `main`; the deploy starts (run 49504475012) |
| 09:11 | Migration, function and site deployed; the smoke check passes. Finished 09:11:55 |

## Database migration

`20261215120000_finish_partial_stories.sql` was applied. It was the only new migration.

## Rollback

Not needed. To roll back, take the site first and then the function; the migration can stay. The steps are in `supabase/README.md`, under "Release and rollback".

## Follow-ups

- The orange slash after "Sverige" wraps to its own line at 320 px.
- The page speed check on `main` failed once by chance this morning, on the old code (run 49501934149, `/eu` at 3,229 ms).
- The five new formats can be used from now on.
- If the site is ever rolled back, first change the format of any article that has one of the new formats.
