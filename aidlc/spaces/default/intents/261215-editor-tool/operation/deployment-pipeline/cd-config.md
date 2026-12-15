# Release configuration

The release is the `deploy` job in `.github/workflows/ci.yml`. It runs after a push to `main`, when `checks`, `e2e`, `lighthouse` and `database` have passed. On pull requests nothing is deployed.

## Steps

1. Check that the contact address is real.
2. **New:** check that public sign-up is closed in Supabase. If not, the release stops and nothing has changed.
3. Apply the database migrations.
4. Deploy the `articles` function. It is unchanged in this release.
5. Build and deploy the site.
6. Check the live site. **New:** the sign-in form is shown at `/redaktion` in a real browser, and a visitor is refused the editorial list. Missing headers give a warning only.

## Changed in this stage

- **The check in step 2.** It reads a public setting with the public key. Tried on 2026-12-15 against the live project, where sign-up was open: it stopped with the right message. With the condition reversed it passed.
- **Secrets per step.** The access token, the database password and the project reference were available to the whole job, also to `npm ci` and `npx`. Now only the three Supabase steps get them. There are no new secrets, and no service key.

## Security

Both changes make the release stricter. The risk is that a step lacks a value it needs. It would then stop the release: before any change at the first Supabase step, or between the database and the function, which is safe because the older function and site work with the new database. It cannot be tried without a release.

The live project allows the migration to add the rule for image uploads (checked 2026-12-15, read-only).
