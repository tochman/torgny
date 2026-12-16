# Release configuration

The release is the `deploy` job in `.github/workflows/ci.yml`. It runs after a push to `main`, when `checks`, `e2e`, `lighthouse` and `database` have passed. On pull requests nothing is deployed. A push that only changes `docs/`, `aidlc/` or `.thadeus/` does not start it.

## Steps

1. Check that the contact address is real and that public sign-up is closed.
2. Apply the database migrations. **New:** `20261219090000_perspective_drafts.sql`.
3. Deploy the functions `articles`, `feed` and **new:** `write-draft`. This work does not change the code of the first two.
4. Write the address of `feed` to the database. It is the same as before.
5. Build and deploy the site, with the function for link previews.
6. Check the live site. **New:** `write-draft` must itself refuse a call without a sign-in. That starts no draft and costs nothing.

The production monitor (05:17 and 17:17 UTC) makes the same new check.

## Secrets and settings

| What | Where | Who |
|---|---|---|
| **New:** `ANTHROPIC_API_KEY` | Supabase → Edge Functions → Secrets. It works at once, without a new release | The product owner. The key is never written in chat, code or GitHub |
| **New:** the monthly budget, 10 US dollars | The table `editorial.draft_budget`, filled in by the migration | Changed in Supabase's SQL Editor |

It is also wise to set a spending limit for the key's workspace in the Anthropic Console, as a second limit outside Torgny.

## Security

| Change | Risk | Protection |
|---|---|---|
| A new function can be called over the internet, with the platform's own key check off | Somebody else could start drafts and spend money | It checks the sign-in itself, and the database checks that the person is an editor right now. Both come before anything is stored or sent. Tested on Supabase |
| A key that costs money | It could leak or be used too much | It is only in Supabase's secrets and is never logged. The highest possible cost is booked before each draft |
| Analyses are sent to Anthropic in the USA | Personal data could follow | Only the analysis and the editorial line are sent, nothing about readers or editors. The analyses name politicians in their public role |
| Text from another site is given to an AI | Hidden instructions in it | It is sent as material. The answer is checked, and an editor reads it before publication |

## Checked on the live project

On 2026-12-16, read-only: Postgres 17.12, the latest migration is `20261218090000`, and the new tables do not exist. `articles` and `feed` are deployed, `write-draft` is not. There are 10 published articles, none of them external, 2 received analyses and 1 decision.
