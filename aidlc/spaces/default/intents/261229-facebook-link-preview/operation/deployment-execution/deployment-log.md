# Deployment log: the preview of links shared on Facebook (US-0002)

- **Date:** 2026-12-29
- **Target:** production, the Netlify site https://torgnymagasin.se
- **What:** pull request #40, merge commit `ed09a44`. It also holds the invitation page (US-0213)
- **How:** the existing flow in `.github/workflows/ci.yml`, CI run 52491923432. There is no separate deployment plan or list of environments for this work
- **Decision:** the product owner answered "Now" (Q1)
- **Result:** deployed at 09:40 UTC, and the whole run is green

## Course of events

1. Every test job passed on `main`, as in Build and Test (build-test-results, `test-results.md`): lint, types, unit tests and build, browser tests, Lighthouse and database tests.
2. The site was deployed, the edge function included.
3. The final check of the site passed, the new checks with a `Range` header included.

## Database

No new migration. No table, row or permission changes.

## Rollback

Revert merge commit `ed09a44` on `main`, or restore the previous version in Netlify. Either also takes away the invitation page. To undo only this fix, revert commit `60eebc1`.
