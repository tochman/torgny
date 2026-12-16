# Release configuration

The release is the `deploy` job in `.github/workflows/ci.yml`. This work does not change it. It runs after a push to `main`, when `checks`, `e2e`, `lighthouse` and `database` have passed. On pull requests nothing is deployed. A push that only changes `docs/`, `aidlc/` or `.thadeus/` does not start it.

## Steps

1. Check that the contact address is real and that public sign-up is closed.
2. Apply the database migrations. **New:** `20261222090000_party_attitudes.sql`.
3. Deploy the functions `articles`, `feed` and `write-draft`. **Changed:** `write-draft` gets the attitudes from the database.
4. Write the address of `feed` to the database. It is the same as before.
5. Build and deploy the site, with the function for link previews. **New:** the page `/redaktion/partier` in the tool.
6. Check the live site.

## Secrets and settings

No new secret. Two things are set by hand after the release, and neither may be written in a file:

| What | Where | Who |
|---|---|---|
| The right to change the attitudes | Supabase's SQL Editor | The product owner |
| The attitude to each of the eight parties | `/redaktion/partier` in the tool | The product owner |

## Security

| Change | Risk | Protection |
|---|---|---|
| Internal attitudes are stored in the database | Somebody who is not an editor could read them | The table is in the closed schema, and no role has access to it. The functions first check that the caller is an editor. Tested on Supabase |
| A new right for an editor | The wrong person could change what Claude writes from | Nobody has it from the start. It can only be given in Supabase, the database checks it at every save, and it goes away when the editor is removed |
| The repository and its logs are public | The attitudes could be published by mistake | They are not in the code, the migration or the tests, and a test stops a source file that contains them. Its failure names only the file |

## Checked on the live project

On 2026-12-16, read-only: Postgres 17.12, the latest migration is `20261221090000`, and the new table does not exist. The three functions are active. There is 1 editor and 1 draft, no draft is being written, and 11 articles are published.
