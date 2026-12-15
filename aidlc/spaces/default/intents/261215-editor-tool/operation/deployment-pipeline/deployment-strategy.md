# Deployment strategy

## Strategy

Everything is replaced at once, straight to production, on every merge to `main`. The readers see no pause.

## Order

| Step | Works with what is live before |
|---|---|
| Database | Yes. It adds the tool's parts. For existing tables only the read rule for articles changes, so that future dates are hidden. No article has one today |
| Function | Yes. Unchanged |
| Site | Yes |

## What the product owner does

**Before the merge**

1. Open the Supabase project, go to **Authentication → Sign In / Providers**, turn off **Allow new users to sign up** and save.
2. Set the minimum password length to 12 under the e-mail provider's settings.
3. Look under **Authentication → Users**. The list should be empty. It was on 2026-12-15.

**After the release**

1. **Authentication → Users → Add user → Create new user**. Use a password of at least 12 characters that is used nowhere else, and tick **Auto Confirm User**.
2. In the **SQL Editor**, run this with the right address and name:

   ```sql
   select editorial.add_editor('namn@example.org', 'Förnamn Efternamn');
   ```

   The function exists only after the release. The answer says when the account was created.
3. Sign in at `/redaktion`.

## When the release stops

A failed check, migration, deployment or live check stops everything after it. Use `rollback-runbook.md`.
