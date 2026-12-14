# Deployment Strategy — Implement the Torgny design

## Strategy

Recreate on merge, to one production environment, as for the first story: every merge to `main` that passes all four gate jobs deploys, with no manual approval [Q2 of the first story, unchanged]. The site is pre-launch with no audience, so no canary or blue/green; the post-deploy smoke check is the health check.

## Order inside the deploy job

1. **Database:** `supabase db push` applies `20261215090000_content_model.sql` then `20261215090100_sample_content.sql`.
2. **Function:** `supabase functions deploy articles`.
3. **Frontend:** build with production values, Netlify production deploy.
4. **Smoke check** (see `cd-config.md`).

## Keeping the old version working between steps (expand, then contract)

Each step must leave the previous version of the next layer working [Q1]:

- After step 1, the old function still runs. The migration only adds tables and columns, makes `author_name` optional, and backfills the existing article with a contributor, format and sections. The old function's columns all still exist, so there is no error window.
- After step 2, the old frontend still runs against the new function: `list` keeps its old fields, `get` still returns `author_name` (filled from the contributor's name, covered by a unit test in `supabase/functions/_shared/articleHandler.test.ts`), and the new actions are additions.
- After step 3, everything is new.

**Contract step (follow-up):** once this deploy is confirmed, a separate small change adds a migration that drops `articles.author_name`, updates `supabase/tests/articles.test.sql` to `hasnt_column`, and removes the `author_name` field from the function's `get` response. Nothing reads or writes the column after this deploy.

## Sample content

`20261215090100_sample_content.sql` only inserts, with `on conflict (slug) do nothing`, and never updates or deletes, so the existing production article is untouched and re-running is harmless. Sample images ship with the frontend under `/images/sample/`.

## Abort conditions

The deploy stops, and nothing later in the job runs, when a gate job fails, a migration fails, the function deploy fails, the Netlify deploy fails, or any smoke check fails. Use `rollback-runbook.md`.
