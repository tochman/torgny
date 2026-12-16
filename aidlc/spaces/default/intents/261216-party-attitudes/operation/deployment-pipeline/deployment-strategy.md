# Deployment strategy

## Strategy

Everything is replaced at once, straight to production, on the merge of pull request 26 to `main`. There is no test copy. Readers see no change and no pause. The product owner approves the merge.

**No draft can be written from the release until the attitudes are saved.** Everything else in the tool works as usual. The pause lasts until the product owner has done the two steps below.

## Order

| Step | Works with what is live before |
|---|---|
| Database | Yes. Answers keep their fields and get new ones, and the live `write-draft` can still start a draft |
| Functions | Yes. A request for a draft is refused and costs nothing. Until the new site is live, the tool shows a general error instead of the reason |
| Site | Yes. Only editors see something new |

A draft that is being written during the release is finished with the attitudes it started with.

## Right after the release

1. The product owner gives their own account the right, in Supabase's SQL Editor. The address is the one used to sign in to the tool:

   ```sql
   select editorial.allow_attitudes('namn@example.org', true);
   ```

   The answer names the editor who got the right. No release is needed.
2. The product owner opens `/redaktion/partier`, chooses an attitude for all eight parties and saves. The page then shows "Version 1".
3. The product owner asks for one draft from a selected analysis, and reads it before asking for more. The panel on the draft must show version 1.

## Checks after the release

1. The live check in the `deploy` job passes.
2. Read a list and an article on the live site.
3. A call to `editorial_attitudes` without a sign-in is refused.
4. The monitoring is green at its next run.

## When the release stops

A failed check, migration, deployment or live check stops everything after it. Use `rollback-runbook.md`.
