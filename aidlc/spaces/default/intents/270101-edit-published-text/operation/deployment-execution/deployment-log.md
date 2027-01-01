# Deployment Log: changing a published text (US-0211)

| What | Value |
|---|---|
| Approved by | The product owner, 2027-01-01 |
| Pull request | #47, merged to `main` with a merge commit, `85532f7` |
| Pipeline | `.github/workflows/ci.yml`, run 53199331562 |
| Started and finished | 2027-01-01 21:03 and 21:15 UTC |
| Tests before the deploy | All jobs passed once more |
| Database | One new migration, `20270101090000_published_changes.sql`: two tables and nine functions for writers and editors, and changes in older functions |
| Functions | Deployed. `mail` has the three new e-mails |
| Site | Deployed to Netlify, https://torgnymagasin.se, with the new guidebook and film 4 |
| Result | Success |

## Rollback

Not needed. If a fault is found:

1. Publish the previous deploy again in Netlify. That takes back the pages for changes, the guidebook and film 4 at once. Changes that wait stay in the database and are not shown until the site is back.
2. Revert `85532f7` through a pull request, but keep the migration file, or the release stops. Its release puts back the functions as well.
3. The database is not taken back. A fault there is corrected with a new migration.
