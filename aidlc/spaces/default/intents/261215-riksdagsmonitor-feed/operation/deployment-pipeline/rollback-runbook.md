# Rollback

## What is live when a step has failed

| Failed step | What is live | Do |
|---|---|---|
| Contact address or sign-up check | Nothing has changed | Correct it, then run the failed job again |
| Database | Nothing has changed, if the migration was undone as a whole. Check that the table `editorial.sources` does not exist | Correct it in a new commit |
| Functions | New database, older site | Safe. Run the job again, or correct it in a new commit |
| Address for the hourly read | New database and functions, older site. No hourly read | Safe. Check that the access token may run database queries, then run the job again |
| Site | All but the site is new | Safe. Run the job again |
| The live check | Everything is new | See what failed, then the sections below |

## Roll back the site, about 1 minute

Netlify → the site → **Deploys** → the last good one → **Publish deploy**. Check that the homepage, an article and `/redaktion` load.

The older site has no list of analyses and no links. Analyses are still received, and links are kept.

## Stop receiving at once

Use this if something wrong comes in, or if the function is misused. Readers notice nothing.

1. **Hourly read:** run this in Supabase's SQL Editor. New releases do not start it again.

   ```sql
   select cron.unschedule('feed-read');
   ```

2. **Notifications:** delete `FEED_SECRET_RIKSDAGSMONITOR` under **Edge Functions → Secrets**. All of them are then refused.

To start again, set the secret and run:

```sql
select cron.schedule('feed-read', '17 * * * *', 'select editorial.start_feed_read()');
```

## If a secret has leaked

Make a new one and set it in both Supabase and Riksdagsmonitor. Notifications sent in between are refused, and the hourly read catches up. Someone with the old secret could only make Torgny read Riksdagsmonitor's own feed again.

## The database

- Do not undo the migration. The older site works with it.
- Do not delete received analyses: articles may be linked to them.
- Correct faults with a new migration.

## Escalation

The repository owner is the only contact today. Afterwards, write down what broke, why, and which test would have found it.
