# Deployment Log: compare and restore article versions (US-0609)

- **Date:** 2026-12-22
- **Target:** production: the Netlify site at https://torgnymagasin.se and the Supabase project "torgny".
- **What:** pull request #31 (merge commit `e5ccb94`) and pull request #33 (merge commit `9002e59`).
- **How:** the existing pipeline, `.github/workflows/ci.yml`. The deploy that succeeded is CI run 51002823167, attempt 2.
- **Decided by:** the person, at Q1 "Now", and then "Fix the pipeline and deploy".

## Timeline

1. **Run 50912817648 stopped at "Apply database migrations".** Fulcrum uses the same Supabase project. Seven of its migrations, from 2026-12-19 and 2026-12-20, were in the migration list without files in this repository, and `supabase db push` refused to continue. Nothing had changed in production.
2. **Pull request #33** added a pipeline step that gives each applied migration named `fulcrum...` an empty file in the CI checkout. It only reads from the database. Any other unknown migration still stops the deploy.
3. **Run 51002823167, attempt 1** stopped before the deploy: a mail container of the test database could not start, because its port was in use on GitHub's machine.
4. **Attempt 2** succeeded in every job, including the live smoke test.

## Database

`20261225090000_article_versions.sql` was applied. It adds the read-only function `public.editorial_versions(uuid)`. No table, row or existing function changed. Fulcrum's seven migrations are still in the list.

## Rollback

- **Code:** revert merge commit `e5ccb94` on `main`. The pipeline then deploys the previous site. Keep `9002e59`: without it no deploy works.
- **Database:** the function can stay, as nothing else uses it. Do not delete its migration file in the code revert, or the next deploy stops because the file is missing. To remove the function, drop it in a new migration after the code revert.
- **Never** run `supabase migration repair --status reverted` for Fulcrum's migrations, although the CLI suggests it.
