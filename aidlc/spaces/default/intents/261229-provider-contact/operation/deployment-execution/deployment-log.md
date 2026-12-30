# Deployment log: who runs Torgny, and how to get in touch (US-1007)

- **Date:** 2026-12-30
- **Target:** production, the Netlify site https://torgnymagasin.se
- **What:** pull request #42, merge commit `f3d3464`
- **How:** the existing flow in `.github/workflows/ci.yml`, CI run 52728550548
- **Decision:** the product owner answered "Now" (Q1)
- **Result:** deployed at 10:20 UTC, and the whole run is green

## Course of events

1. Every test job passed on `main`: lint, types, unit tests and build, browser tests, Lighthouse and database tests.
2. The site was deployed. The flow deploys the functions too; their code has not changed.
3. The flow's final check of the site passed.

## Database

No new migration. No table, row or permission changes.

## Rollback

Revert merge commit `f3d3464` on `main`, or restore the earlier version in Netlify. The contact section then goes back to one sentence and the e-mail address.
