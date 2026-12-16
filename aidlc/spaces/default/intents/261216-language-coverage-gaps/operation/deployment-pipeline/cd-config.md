# Release configuration

The release is the `deploy` job in `.github/workflows/ci.yml`. It runs after a push to `main`, when `checks`, `e2e`, `lighthouse` and `database` have passed. On pull requests nothing is deployed. This work does not change the job.

## Steps

1. Check that the contact address is real and that public sign-up is closed.
2. Apply the database migrations. **New:** `20261220090000_analysis_languages.sql`.
3. Deploy the functions `articles`, `feed` and `write-draft`. **Changed:** only `articles`.
4. Write the address of `feed` to the database. It is the same as before.
5. Build and deploy the site.
6. Check the live site.

## Secrets and settings

Nothing new. The coverage area of a source is a value in `editorial.sources`, and the migration sets Sweden for Riksdagsmonitor.

## Security

| Change | Risk | Protection |
|---|---|---|
| Readers get the id of a published analysis | It could be used to find more | It opens nothing: the tables with analyses are closed to readers. Articles that build on an analysis already show the same kind of id |
| Readers get the address, title and language of another article | A draft could be revealed | Only published articles are looked up, with the reader's own rights. Tested on Supabase |
| Three database functions are replaced | Their access rules could be lost | Replacing keeps the rights. The tests of who may call them pass |

## Not checked

The live database was not read for this plan. How many analyses are published there is not known. The migration works either way. The last release, with the migration before this one, succeeded on 2026-12-16 (run 49778178929).
