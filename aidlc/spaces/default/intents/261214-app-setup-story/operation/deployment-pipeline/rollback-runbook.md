# Rollback Runbook

Use this when the deploy job's smoke test fails, or when the live site is broken after a merge to `main`.

## 1. Decide what broke

Read the failed GitHub Actions run (`deploy` job):

| Failed step | What is live now | Go to |
|---|---|---|
| Link / `supabase db push` | old schema, old function, old frontend | §4 (fix forward). Nothing user-facing changed |
| `functions deploy articles` | new schema, old function, old frontend | §3 if the old function breaks against the new schema, otherwise §4 |
| Netlify deploy | new backend, old frontend | §4 |
| Smoke test | everything new | §2, then §3 if the function check failed |

## 2. Roll back the frontend (Netlify), about 1 minute

- **UI:** Netlify → Site → Deploys → pick the last good deploy → **Publish deploy**.
- **CLI:** `npx netlify-cli@26.2.0 api listSiteDeploys --data '{"site_id":"<NETLIFY_SITE_ID>"}'` to find the deploy id, then `npx netlify-cli@26.2.0 api restoreSiteDeploy --data '{"site_id":"<NETLIFY_SITE_ID>","deploy_id":"<id>"}'`.
- Verify: open the site, open an article, and check that the not-found page still works.

## 3. Roll back the edge function

Redeploy the function from the last good commit:

```bash
git checkout <last-good-sha> -- supabase/functions
npx supabase@3.6.0 functions deploy articles --remote=<SUPABASE_PROJECT_REF>
git checkout HEAD -- supabase/functions
```

Verify with the smoke call:

```bash
curl -X POST "$VITE_SUPABASE_URL/functions/v1/articles" -H "Authorization: Bearer $VITE_SUPABASE_ANON_KEY" -H "apikey: $VITE_SUPABASE_ANON_KEY" -H 'Content-Type: application/json' --data '{"action":"list"}'
```

It should return HTTP 200.

## 4. Database: fix forward, never edit history

- Applied migrations are never edited or deleted. To undo a schema change, write a new migration that reverses it, merge it, and let the pipeline apply it.
- When data is at risk, use the Supabase dashboard point-in-time recovery or daily backup first (depends on the project's plan), and record that you did.
- Because migrations are additive (see deployment-strategy.md), the previous frontend and function keep working against the new schema, so steps 2 and 3 are safe to run on their own.

## 5. Stop further deploys while you fix

Every push to `main` deploys. While investigating, either:
- revert the bad commit on `main` (`git revert <sha>` and push), which redeploys the previous code through the full pipeline (preferred, keeps history), or
- temporarily add a required reviewer to the GitHub `production` environment so merges queue instead of deploying.

## 6. Afterwards

- Confirm the smoke checks pass on the restored version.
- Write a short note: what broke, the time window, the root cause, and the test or gate that would have caught it. Add that test.

## Escalation

The repository owner is the only escalation path today. Record a second contact here when the team grows.
