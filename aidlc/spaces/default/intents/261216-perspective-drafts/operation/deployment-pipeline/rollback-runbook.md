# Rollback

## Stop the drafts at once

The quickest is to delete `ANTHROPIC_API_KEY` in Supabase → Edge Functions → Secrets. The tool then says that the writer is not set up, and the rest works as usual. A draft that is already being written may finish. If the key may have leaked, also delete it in the Anthropic Console.

To keep the key but stop the spending, run this in Supabase's SQL Editor:

```sql
update editorial.draft_budget set usd_per_month = 0;
```

## What is live when a step has failed

| Failed step | What is live | Do |
|---|---|---|
| Contact address or sign-up check | Nothing has changed | Correct it, then run the failed job again |
| Database | Nothing has changed, if the migration was undone as a whole. Check that the table `editorial.draft_runs` does not exist | Correct it in a new commit |
| Functions | New database, older site | Safe. Run the job again |
| Site | All but the site is new | Safe. Run the job again |
| The live check | Everything is new | If `write-draft` does not answer 401 itself, delete it until it is corrected: `supabase functions delete write-draft --project-ref hjhroetozxwromefmsde` |

## Roll back the site, about 1 minute

1. **First take down every published piece that Claude wrote**, in the tool: open the article and choose to unpublish it. The older site would show it without the text about AI. This lists them, in Supabase's SQL Editor:

   ```sql
   select slug, headline from public.articles where status = 'published' and provenance ? 'ai';
   ```

2. For a rollback to a version from before 2026-12-16, also take down external analyses, as the earlier runbook says.
3. Netlify → the site → **Deploys** → the last good one → **Publish deploy**.
4. Check that the homepage, an article and `/redaktion` load.

Drafts, claims, costs and flags are kept.

## A wrong piece is public

Unpublish it in the tool. Readers then get "not found" at once. The record of how it was written stays.

## The database

- Do not undo the migration. The older site works with it.
- Do not delete drafts or their record: it holds the cost and what each claim points to.
- Correct faults with a new migration.

## Escalation

The repository owner is the only contact today. Afterwards, write down what broke, why, and which test would have found it.
