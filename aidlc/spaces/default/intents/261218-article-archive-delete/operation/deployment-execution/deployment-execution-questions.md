# Deployment Execution Questions: archive, restore and permanent delete (US-0612)

## Pre-deployment checks

**Target:** production. The existing pipeline, `.github/workflows/ci.yml` (job "Deploy (Supabase + Netlify)"), deploys on a push to `main`. Deployment Pipeline was skipped, because that pipeline covers this change. There are no other environments.

- **Checks passing?** Yes, on pull request #27 (run 50261676639): lint, type check, unit tests and build, the database tests (pgTAP), the end-to-end tests (Cypress) and Core Web Vitals. A last run for the docs-only commit 774601b is in progress, and merging waits for it.
- **Database migrations?** Yes, one: `supabase/migrations/20261223090000_article_archive.sql`. It only adds (new columns, tables, functions, triggers and storage rules). It replaces one constraint, `draft_runs_finished_check`, with a looser one that every existing row meets. It is tested by `article_archive.test.sql` and `editor_tool.test.sql` in CI. The deploy job applies it with `supabase db push` before it deploys the site.
- **Dependent services?** Supabase and Netlify. The site answers 200 on https://torgnymagasin.se/.
- **Also in this deploy:** the `netlify.toml` redirect from `torgny.netlify.app` to `torgnymagasin.se`, and the uptime check on the new domain (US-0001).
- **Rollback:** revert the merge commit on `main`. That redeploys the previous site. The migration only adds, so the old site runs against the new schema; the new columns and tables can stay.

## Question 1

When should pull request #27 be merged into `main`? Merging deploys to production.

A. Now: merge as soon as the last CI run is green
B. Later: you merge it yourself
X. Other (please specify)

[Answer]: A
