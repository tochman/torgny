# Rollback

## What is live when a step has failed

| Failed step | What is live | Do |
|---|---|---|
| A test or the speed check | Nothing has changed | Run the failed job again, or correct the fault in a new commit |
| Contact address or sign-up check | Nothing has changed | Correct it, then run the failed job again |
| Database | Nothing has changed, if the migration was undone as a whole. Check that `editorial.sources` has no column `coverage_area` | Correct it in a new commit |
| Functions | New database, older function and site | Safe. Run the job again |
| Site | All but the site is new | Safe. Run the job again |
| The live check | Everything is new | Read which check failed, then roll back the site if readers are affected |

## Roll back the site, about 1 minute

1. Netlify → the site → **Deploys** → the last good one → **Publish deploy**.
2. Check that the homepage, an article and `/redaktion` load.

The link between the languages is then gone. Nothing has to be taken down first, if the rollback is to the version just before this one. For an older version, follow the runbook of that release.

## Roll back the function

Needed only if `articles` itself is faulty. Revert the merge in a new commit, but keep the migration file: the database has already run it. That commit is a new release.

## The wrong coverage area

An editor can change it on the article in the tool. To stop new articles from getting one, run this in Supabase's SQL Editor:

```sql
update editorial.sources set coverage_area = null where id = 'riksdagsmonitor';
```

## The database

- Do not undo the migration. The older site and function work with it.
- Correct faults with a new migration.

## Escalation

The repository owner is the only contact today. Afterwards, write down what broke, why, and which test would have found it.
