# Release configuration

The release is the `deploy` job in `.github/workflows/ci.yml`. It runs after a push to `main`, when `checks`, `e2e`, `lighthouse` and `database` have passed. On pull requests nothing is deployed.

## Steps

1. Check that the contact address is real and that public sign-up is closed.
2. Apply the database migrations. **New:** `20261217090000_source_analyses.sql`, which also turns on `pg_cron` and `pg_net`.
3. Deploy the functions. **New:** `feed`. `articles` is unchanged.
4. **New:** write the address of `feed` to the database, through Supabase's management API. The hourly read does nothing until this is done.
5. Build and deploy the site.
6. Check the live site. **New:** `feed` must itself refuse a notification without a signature.

The production monitor gets the same check of `feed`.

These changes were made in Code Generation. Nothing more was changed in this stage.

## Secrets

The release needs no new secret. Step 4 uses the access token that the job already has, only in that step.

`FEED_SECRET_RIKSDAGSMONITOR` is set by the product owner in Supabase, not by the release. See `deployment-strategy.md`.

## Security

| Change | Risk | Protection |
|---|---|---|
| The platform's key check is off for `feed` | Anybody can call it | It fetches nothing and asks the database for nothing before its own checks pass. The exception is a call with a key of the right form, which is looked up in the database |
| `pg_net` lets the database call addresses on the internet | It could be misused to reach other addresses | Only the hourly job uses it here, with one address that the release writes. Who else may call it on the live project is to be checked after the release |
| The address is written with the access token | The token may change the whole project | It was already used in the release, and is still given to single steps only |

## Checked on the live project

On 2026-12-15, read-only: the role that runs migrations may turn on `pg_cron` and `pg_net`, which are offered but not on, and may create and read the two values in the key store. None of the new tables exists. The latest migration is the editor tool's.

## Not possible to try before the release

Step 4 has never run. If the token may not run database queries, the release stops there. The database and the functions are then new and the site is old, which is safe.
