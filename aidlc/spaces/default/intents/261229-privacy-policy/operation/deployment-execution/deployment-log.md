# Deployment log: a privacy policy (US-1002)

- **Date:** 2026-12-29
- **Target:** production, the Netlify site https://torgnymagasin.se and the Supabase functions
- **What:** pull request #41, merge commit `ee56d10`
- **How:** the existing flow in `.github/workflows/ci.yml`, CI run 52531731563. There is no separate deployment plan or list of environments for this work
- **Decision:** the product owner answered "Now" (Q1)
- **Result:** deployed at 13:42 UTC, and the whole run is green

## Course of events

1. Every test job passed on `main`, as in Build and Test (`test-results.md`): lint, types, unit tests and build, browser tests, Lighthouse and database tests.
2. The functions and the site were deployed. The articles function now logs only the error's code when a search fails.
3. The final check of the site passed, the new check of the policy's preview title included.

## Database

No new migration. No table, row or permission changes.

## Rollback

Revert merge commit `ee56d10` on `main`. That takes away the page and the links to it, and brings back the earlier error log. Restoring an earlier version in Netlify undoes the site but not the function.
