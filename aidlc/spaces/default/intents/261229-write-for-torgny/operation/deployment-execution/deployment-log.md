# Deployment log: an invitation to write for Torgny (US-0213)

- **Date:** 2026-12-29
- **Target:** production, the Netlify site https://torgnymagasin.se
- **What:** pull request #40, merge commit `ed09a44`. It also holds the fix for link previews on Facebook (US-0002)
- **How:** the existing flow in `.github/workflows/ci.yml`, CI run 52491923432
- **Decision:** the product owner answered "Now" (Q1)
- **Result:** deployed at 09:40 UTC, and the whole run is green

## Course of events

1. Every test job passed on `main`: lint, types, unit tests and build, browser tests, Lighthouse and database tests.
2. The site was deployed.
3. The final check of the site passed.

## Database

No new migration. No table, row or permission changes.

## Rollback

Revert merge commit `ed09a44` on `main`, or restore the previous version in Netlify. Either also takes away the fix for Facebook. To bring back only the list of contributors, revert commit `991845f`.
