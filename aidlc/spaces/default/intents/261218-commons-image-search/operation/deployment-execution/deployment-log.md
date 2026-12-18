# Deployment Log: Commons image search (US-0614)

- **Date:** 2026-12-18
- **Target:** production. That means the Netlify site at https://torgnymagasin.se, plus the Supabase project's database and edge functions.
- **What:** pull request #29, merge commit `2639fe0` on `main`.
- **How:** the existing pipeline, `.github/workflows/ci.yml` (job "Deploy (Supabase + Netlify)"), CI run 50295313968.
- **Decided by:** the person, at Q1 "A. Now".

## Timeline

1. Pull request #29 passed every CI job on its last commit (run 50294474975): lint and unit tests, Cypress, pgTAP and Lighthouse.
2. It was merged into `main` with a merge commit.
3. CI run 50295313968 on `main` succeeded in every job, on the first attempt, including the deploy and its live smoke test.

## Database

- `supabase db push` applied `20261224090000_commons_images.sql` to the live database.
- The migration only adds: the column `lead_image_source_url` on both article tables, the table `editorial.image_help_runs`, and the functions `commons_caller`, `image_help_start` and `image_help_finish`. It also updates `editorial.draft_cost()` and the functions that carry the lead image credit.
- No existing data was changed.

## Functions

`supabase functions deploy commons-images` deployed the new function. Its script size is 2.9 MB. The existing functions were deployed again as usual.

## Rollback

- **Code:** revert merge commit `2639fe0` on `main`. The pipeline then redeploys the previous site and functions. Articles saved with a Commons link keep it in the column, and the old site ignores it.
- **Database:** the migration only adds, so it can stay in place. To remove it, write a new migration that restores `editorial.draft_cost()` and the changed functions as they were, then drops `editorial.image_help_runs`, the three new functions and the `lead_image_source_url` columns. Do this only after the code revert, because the new code uses them.
- **Images:** images already copied from Commons stay in the `images` bucket. Removing them is not needed.
