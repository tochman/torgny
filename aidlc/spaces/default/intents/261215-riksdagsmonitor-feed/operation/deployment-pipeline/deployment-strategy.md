# Deployment strategy

## Strategy

Everything is replaced at once, straight to production, on the merge of pull request 12 to `main`. Readers see no pause. Pull request 12 also contains the commit in pull request 11, so only 12 needs to be merged.

## Order

| Step | Works with what is live before |
|---|---|
| Database | Yes. It adds tables and functions. `editorial_list` gets one more field, which the older site ignores |
| Functions | Yes. `feed` is new, and nothing depends on it |
| Address for the hourly read | Yes |
| Site | Yes |

## After the release

Nothing more is needed for the hourly read. It runs 17 minutes past every hour, and works as soon as Riksdagsmonitor's feed is live. Until then the list in the tool warns that the source has not been read.

To get analyses at once instead of within the hour, the product owner does this:

1. Make a random secret of at least 32 characters, for example with `openssl rand -hex 32`.
2. In Supabase, under **Edge Functions → Secrets**, add it with the name `FEED_SECRET_RIKSDAGSMONITOR`.
3. In Riksdagsmonitor's repository on GitHub, under **Settings → Environments → production**, set the secret `FEED_SUBSCRIBERS` to the text below, with the same secret. If it already has subscribers, add this one to the list.

   ```json
   [{"name": "torgny", "url": "https://hjhroetozxwromefmsde.supabase.co/functions/v1/feed", "secret": "the same secret"}]
   ```

4. In Riksdagsmonitor's `deploy-netlify.yml`, add `hjhroetozxwromefmsde.supabase.co:443` to `allowed-endpoints` in the job that deploys. Otherwise the notification is blocked there.

Never write the secret in the code, a message or the database.

An editor account is needed to see the list. There is one on the live project (checked 2026-12-15).

## When the release stops

A failed check, migration, deployment or live check stops everything after it. Use `rollback-runbook.md`.
