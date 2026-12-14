# Rollback Runbook — Implement the Torgny design

Use this when the `deploy` job's smoke check fails after this change, or the live site is broken after the merge. It extends the first story's runbook (`aidlc/spaces/default/intents/261214-app-setup-story/operation/deployment-pipeline/rollback-runbook.md`), whose Netlify and function commands still apply.

## 1. What is live after each failed step

| Failed step | What is live | Do |
|---|---|---|
| A gate job (`checks`, `e2e`, `lighthouse`, `database`) | nothing changed | fix forward on a new commit |
| `supabase db push` | old schema (a failed migration rolls back as one transaction), old function, old frontend | fix forward |
| `functions deploy articles` | new schema, old function, old frontend | the old function still works (`author_name` kept); fix forward, or §3 |
| Netlify deploy | new backend, old frontend | the old frontend still works against the new function; fix forward |
| Smoke check | everything new | §2, then §3 if a function call failed |

## 2. Roll back the frontend (about 1 minute)

Netlify → Site → Deploys → the last good deploy → **Publish deploy**. Or with the CLI:

```bash
npx netlify-cli@26.2.0 api listSiteDeploys --data '{"site_id":"<NETLIFY_SITE_ID>"}'
npx netlify-cli@26.2.0 api restoreSiteDeploy --data '{"site_id":"<NETLIFY_SITE_ID>","deploy_id":"<id>"}'
```

Check: the home page and the existing article `/articles/europa-behover-en-gemensam-energipolitik` load.

## 3. Roll back the function

```bash
git checkout <last-good-sha> -- supabase/functions
npx supabase@3.6.0 functions deploy articles --remote=<SUPABASE_PROJECT_REF>
git checkout HEAD -- supabase/functions
```

The previous function works against the new schema because `author_name` is still there. Check with the `list` call from the first runbook: HTTP 200.

## 4. Database: fix forward

- Never edit or delete an applied migration.
- The schema change is additive, so the old function and frontend keep working on it; it does not need reversing to restore service.
- To remove the sample content, write a new migration that deletes the sample rows by slug (the slugs are listed in `20261215090100_sample_content.sql`) and the sample contributors and ad, merge it, and let the pipeline apply it. Never delete the original article `europa-behover-en-gemensam-energipolitik`.
- Do not run the contract step (dropping `author_name`) until the new function is confirmed live; until then it is what makes §3 safe.

## 5. Stop further deploys while fixing

Revert the commit on `main` (`git revert <sha>` and push) to redeploy the previous code through the full pipeline; the revert does not undo migrations, which is safe because they are additive. Or add a required reviewer to the GitHub `production` environment so merges wait.

## 6. Afterwards

Confirm the smoke check passes, note what broke, when, the cause, and the test that would have caught it, and add that test.

## Escalation

The repository owner is the only escalation path today.
