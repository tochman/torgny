# Release configuration

The release is the `deploy` job in `.github/workflows/ci.yml`. It runs after a push to `main`, when `checks`, `e2e`, `lighthouse` and `database` have passed. On pull requests nothing is deployed. **This work changes nothing in it.**

## Steps

1. Check that the contact address is real and that public sign-up is closed.
2. Apply the database migrations. **New:** `20261218090000_analysis_review.sql`.
3. Deploy the functions `articles` and `feed`. Both are changed.
4. Write the address of `feed` to the database. It is the same as before.
5. Build and deploy the site.
6. Check the live site. This already asks `articles` for the homepage, lists, search, a section, a contributor and related content, so a fault in the new list query stops the release as failed.

The production monitor calls the same actions every 15 minutes and needs no change.

## Secrets and settings

None are new.

## Security

| Change | Risk | Protection |
|---|---|---|
| Three new functions for the tool can be called over the internet | Somebody else could decide or mark references | Only signed-in users may call them, and each first checks that the caller is an editor. Tested for a visitor, another account and a removed editor |
| Readers get a new field with sources | It could show an internal note or a name | It is made from the analysis and its links only. Tested on Supabase |
| Addresses from another site become links | A harmful address | Only https addresses become links, checked in the database and on the site |

## Checked on the live project

On 2026-12-16, read-only: Postgres 17.12, the latest migration is `20261217090000`, and the new tables do not exist. There are 10 published articles, none of them external, and no article is linked to an analysis.
