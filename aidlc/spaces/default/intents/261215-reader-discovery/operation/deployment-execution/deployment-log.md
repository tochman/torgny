# Deployment log: reader discovery

Environment: production (Supabase project `torgny`, Netlify site https://torgny.netlify.app). Times are 2026-12-15, UTC.

| Time | Event |
|---|---|
| 10:56 | First CI run on draft pull request 8 fails on the speed of the article page |
| 11:08 | Commit 36c2b65 fixes the speed and sets the contact address. CI passes on the second attempt: in the first, a port was already in use on the CI machine |
| 11:19 | Pull request 8 merged as `391d521`, after the person chose "Merge it now" |
| 11:21 | All four gate jobs pass on `main`; the deploy starts (run 49527936795) |
| 11:22 | Migration, function and site deployed; the release check passes. Finished 11:22:49 |

## Database migration

`20261215150000_reader_discovery.sql` was applied. It was the only new migration.

## Rollback

Not needed. To roll back, take the site first and then the function; the migration can stay. The steps are in `supabase/README.md`, under "Release and rollback".

## Follow-ups

- The first search after a deploy or an idle period takes up to about 1.6 seconds.
- The homepage request misses its response time target in almost every monitor run, also before this release. See `health-check-report.md`.
- `/sok` and `/om-torgny` are not in the page speed check in CI.
- The search text is part of the page address, so the hosts' access logs may contain it.
