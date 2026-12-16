# Rollback

## An attitude is wrong

Change it on `/redaktion/partier` and save. It applies from the next draft. To go back to an earlier version, open it under "Tidigare versioner" and choose the same attitudes again. Drafts that were written in between keep their text: read them, and delete or rewrite them by hand.

## The wrong person can change the attitudes

In Supabase's SQL Editor:

```sql
select editorial.allow_attitudes('namn@example.org', false);
```

It applies at once. The page still shows who saved what.

## Stop the drafts at once

Delete `ANTHROPIC_API_KEY` in Supabase → Edge Functions → Secrets. The tool then says that the writer is not set up, and the rest works as usual.

## What is live when a step has failed

| Failed step | What is live | Do |
|---|---|---|
| Contact address or sign-up check | Nothing has changed | Correct it, then run the failed job again |
| Database | Nothing has changed, if the migration was undone as a whole. Check that the table `editorial.party_attitudes` does not exist | Correct it in a new commit |
| Functions | New database, older functions or site | Safe. Run the job again |
| Site | All but the site is new | Safe. The page for the attitudes is missing, so no draft can be written. Run the job again |
| The live check | Everything is new | Read which check failed. If it is only the speed of `articles`, run the job again |

## Roll back the site, about 1 minute

1. Netlify → the site → **Deploys** → the last good one → **Publish deploy**.
2. Check that the homepage, an article and `/redaktion` load.

The older tool has no page for the attitudes. The ones that are saved still apply. Nothing has to be taken down first.

For a rollback to a version from before 2026-12-16, also follow the earlier runbooks about external analyses and pieces by Claude.

## Roll back the writer

Prefer to correct `write-draft` with a new commit. The version from before this work has its own attitudes in its code, so **do not revert the commit in the public repository**: that would publish them again, and drafts would no longer follow what is saved in the tool. Until it is corrected, stop the drafts as above.

## The database

- Do not undo the migration. The older site and functions work with it.
- Do not delete versions of the attitudes: drafts point to them.
- Correct faults with a new migration, and never write an attitude in it.

## Escalation

The repository owner is the only contact today. Afterwards, write down what broke, why, and which test would have found it.
