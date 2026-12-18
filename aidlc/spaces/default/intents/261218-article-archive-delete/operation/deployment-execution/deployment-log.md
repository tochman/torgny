# Deployment Log: archive, restore and permanent delete (US-0612)

- **Date:** 2026-12-18
- **Target:** production (Supabase project and the Netlify site at https://torgnymagasin.se)
- **What:** pull request #27, merge commit `8b8a900` on `main`
- **How:** the existing pipeline, `.github/workflows/ci.yml` (job "Deploy (Supabase + Netlify)"), CI run 50263752640
- **Decided by:** the person, at 02c3e88e ("A. Now")

## Timeline

1. Pull request #27 merged into `main` with a merge commit. The CI run on `main` started.
2. **Attempt 1:**
   - Lint, type check, unit tests and build passed. So did Cypress and Core Web Vitals.
   - The database test job failed before any test ran. GitHub's runner hit "Rate exceeded" from the container registry, then a Docker networking error while starting `supabase_inbucket_torgny`. All migrations, including `20261223090000_article_archive.sql`, had applied cleanly in that job.
   - Deploy was skipped, because it needs the database job.
3. **Attempt 2** (re-run of the failed job): the database tests passed, and the deploy started.
   - The pre-deploy checks passed: the contact address is real and public sign-up is closed.
   - `supabase db push` applied `20261223090000_article_archive.sql` to production ("Finished supabase db push").
   - The edge functions, the feed address, the site build and the Netlify deploy all succeeded.
   - The smoke test failed on one check. Three tries at `/articles/kristerssons-regering-bars-av-sd-s-roster-och-da-behover-valjarna-se-villkoren` did not return a link preview with the headline. A manual check minutes later returned the correct preview. The cause was a slow first answer from the link-preview edge function right after the deploy.
4. **Attempt 3** (re-run of the deploy job): it ran again from the start. The migration was already applied, so the database push changed nothing. Every step passed, including the full smoke test. Run conclusion: **success**.

## Database migration

- `20261223090000_article_archive.sql` is applied to production. It only adds things, except that it replaces `draft_runs_finished_check` with a looser rule that every existing row meets.
- No data was changed. The new columns start empty or false. Nobody is an administrator until `editorial.allow_admin` is run.

## Also in this deploy (US-0001)

- `netlify.toml` redirects `torgny.netlify.app` to `torgnymagasin.se` with a 301.
- `monitor.yml` checks `https://torgnymagasin.se`.

## Rollback

Revert merge commit `8b8a900` on `main`. That redeploys the previous site. The migration can stay: the old site does not use the new columns, tables or functions. Archived articles stay off the public site, because their public row is a draft.
