# Deployment log: write to Torgny with a contact form (US-1013)

- **Date:** 2026-12-30
- **Target:** production, https://torgnymagasin.se and Torgny's Supabase project
- **What:** pull request #43, merge commit `8114856`
- **How:** the existing flow in `.github/workflows/ci.yml`, CI run 52744792952
- **Decision:** the product owner answered "Now" (Q1) and allowed one test message (Q2)
- **Result:** deployed at 12:03 UTC, and the whole run is green

## Course of events

1. Every test job passed on `main`.
2. The migration was applied, then the functions and the site were deployed.
3. The flow's final check passed. `contact` answered its status question with 200.

## Database

One new migration, `20261230090000_contact_messages.sql`: a closed table, its functions and two scheduled jobs. Nothing that existed was changed.

## Rollback

Revert merge commit `8114856` on `main`. The e-mail links and version 1 of the policy then come back. That does not remove the table, the jobs or the function `contact`. Leave them, so that saved messages are still sent and deleted on time. Dropping the table deletes saved messages and needs a migration of its own.
