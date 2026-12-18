# Deployment Log: editor tool redesign (US-0613)

- **Date:** 2026-12-18
- **Target:** production, the Netlify site at https://torgnymagasin.se. There was no database change.
- **What:** pull request #28, merge commit `90a0fad` on `main`. It holds the editor tool redesign and the full-width home page row fix (`17c404a`).
- **How:** the existing pipeline, `.github/workflows/ci.yml` (job "Deploy (Supabase + Netlify)"), CI run 50280384016.
- **Decided by:** the person, at Q1 "A. Now", who also wrote "of course we want this deployed".

## Timeline

1. Pull request #28 passed every CI job: lint and unit tests, Cypress, pgTAP and Lighthouse.
2. It was merged into `main` with a merge commit.
3. **CI run 50280384016 on `main`:** every job succeeded, including the deploy and its live smoke test. It took one attempt.

## Database

There was no migration. `supabase db push` had nothing to apply.

## Rollback

Revert merge commit `90a0fad` on `main`. That redeploys the previous editor tool and home page. No data or database state depends on the redesign. The only thing it adds is remembered section choices in each editor's browser (`torgny.editor.section.*`), which the old tool ignores.
