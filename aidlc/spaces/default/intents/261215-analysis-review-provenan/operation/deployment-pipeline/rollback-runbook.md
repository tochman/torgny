# Rollback

## What is live when a step has failed

| Failed step | What is live | Do |
|---|---|---|
| Contact address or sign-up check | Nothing has changed | Correct it, then run the failed job again |
| Database | Nothing has changed, if the migration was undone as a whole. Check that the table `editorial.analysis_decisions` does not exist | Correct it in a new commit |
| Functions | New database, older site | Safe. Run the job again |
| Site | All but the site is new | Safe. Run the job again |
| The live check | Everything is new | If lists fail, see "The articles function" below |

## Roll back the site, about 1 minute

1. **First take down every published external analysis**, in the tool: open the article and choose to unpublish it. The older site cannot show an article without a contributor. This lists them, in Supabase's SQL Editor:

   ```sql
   select slug, headline from public.articles where origin = 'external_analysis' and status = 'published';
   ```

2. Netlify → the site → **Deploys** → the last good one → **Publish deploy**.
3. Check that the homepage, an article and `/redaktion` load.

Decisions, marks and received analyses are kept.

## The articles function

If lists or articles fail after the release, put the older function back. It works with the new database. Take down external analyses first, as above. With the Supabase command-line tool, signed in to the project:

```bash
git switch --detach ca23a9c
supabase functions deploy articles --project-ref hjhroetozxwromefmsde
git switch -
```

`ca23a9c` has the code that was live before this release. Then correct the fault in a new commit.

## A wrong analysis is public

Unpublish it in the tool. Readers then get "not found" at once. The decision and the record stay.

## The database

- Do not undo the migration. The older site works with it.
- Do not delete decisions, marks or analyses.
- Correct faults with a new migration.

## Escalation

The repository owner is the only contact today. Afterwards, write down what broke, why, and which test would have found it.
