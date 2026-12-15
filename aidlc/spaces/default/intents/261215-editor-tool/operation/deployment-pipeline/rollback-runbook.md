# Rollback

## What is live when a step has failed

| Failed step | What is live | Do |
|---|---|---|
| Contact address or sign-up check | Nothing has changed | Correct it, then run the failed job again |
| Database | Nothing has changed, if the migration was undone as a whole. Check that the schema `editorial` does not exist | Correct it in a new commit |
| Function | New database, older site | Safe. Run the job again, or correct it in a new commit |
| Site | New database, older site | Safe. As above |
| The live check | Everything is new | See what failed, then the sections below |

## Roll back the site, about 1 minute

Netlify → the site → **Deploys** → the last good one → **Publish deploy**. Check that the homepage and an article load.

The older site shows bold, links and lists as plain symbols. It has no editor tool, so nothing can be edited until the newer site is back. Nothing is lost.

## Shut the tool at once

If somebody has got in who should not have, run this in Supabase's SQL Editor:

```sql
update editorial.editors set removed_at = now() where removed_at is null;
```

It takes access from all editors at their next request. Readers notice nothing. Then change passwords, and give access back with `editorial.add_editor`. `editorial.article_events` shows what was published and by whom, with copies of the texts.

## The database

- Do not undo the migration. The older site and function work with it.
- **Never put back the old read rule for articles.** It would show scheduled articles at once.
- Never delete the schema `editorial` without a backup. Drafts exist only there.
- Correct faults with a new migration.

## Escalation

The repository owner is the only contact today. Afterwards, write down what broke, why, and which test would have found it.
