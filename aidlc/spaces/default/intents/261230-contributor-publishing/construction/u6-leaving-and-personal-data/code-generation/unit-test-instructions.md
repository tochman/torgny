# Test Instructions: Leaving and Personal Data (U6)

The strategy is Standard: five to eight tests for each part, and tests of the important boundaries. The order is test-after, one layer at a time.

**Only this part's own tests are run while it is built.** The product owner decided it on 2026-12-31. The whole suite is run in Build and Test, directly after this part. Never run `npm test`, `npx vitest run` without files, or Cypress without `--spec`.

## Tools

Vitest for units and pages, Cypress with axe in the browser, and pgTAP and Vitest against a real local Supabase in CI. All of them are already set up. No configuration is changed.

## The Corrections of 2026-12-31 (Steps 17 and 18)

Vitest needs Node 22.19 or later. With an older one, no test starts.

They change only the words of the policy. After each, run:

```bash
npx vitest run src/pages/PrivacyPage.test.tsx src/architecture.test.ts
```

And in the browser, with the build first as below, only `cypress/e2e/privacy.cy.ts`.

## Commands

**Before the first step**, to see that the test runner works, with files that exist today:

```bash
npx vitest run src/editorial/AccessSection.test.tsx src/editorial/ArchiveSection.test.tsx src/pages/PrivacyPage.test.tsx supabase/functions/_shared/accessHandler.test.ts
```

**After each step:** only the test files of the files that were changed.

**Units and pages of this part**, once at the end:

```bash
npx vitest run src/editorial/AccessSection.test.tsx src/editorial/InviteDialog.test.tsx src/editorial/RemoveAccessDialog.test.tsx src/editorial/DeleteForGood.test.tsx src/editorial/DeclinedTextPage.test.tsx src/editorial/ArchiveSection.test.tsx src/editorial/ArticleEditPage.test.tsx src/editorial/HeldTextPage.test.tsx src/editorial/ArticleListPage.test.tsx src/editorial/SubmissionPanel.test.tsx src/editorial/Records.test.tsx src/editorial/MyTextsPage.test.tsx src/editorial/WriteTextPage.test.tsx src/resources/editorialResource.test.ts src/pages/PrivacyPage.test.tsx src/app/App.test.tsx src/architecture.test.ts supabase/functions/_shared/accessHandler.test.ts supabase/functions/_shared/accessRepository.test.ts
```

**In the browser**, once at the end:

```bash
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build && npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/contributor-leaving.cy.ts,cypress/e2e/privacy.cy.ts,cypress/e2e/contributor-entry.cy.ts,cypress/e2e/contributor-after.cy.ts'
```

**Database and the whole chain: only on GitHub.** This computer has no Docker. They run in the job "Database tests (pgTAP)" on a push to the draft pull request. Push when their result is needed, and wait only for that job:

| File | What it tests |
|---|---|
| `supabase/tests/leaving.test.sql` | Removing, giving back, the nights, accounts, the guard, deleting for good |
| `supabase/tests/contributor_entry.test.sql`, `contributor_decisions.test.sql`, `contributor_pictures.test.sql`, `after_the_decision.test.sql`, `article_archive.test.sql` | The earlier parts, apart from what is no longer refused |
| `supabase/tests/contributorWriting.integration.test.ts` | The whole chain, through the tool's own calls and the code of `access` |

## Expected Coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the whole suite. The commands above do not measure it. Every rule in `rules.md` has at least one test, except BR5.5 to BR5.7, which are written steps for a person. Every line in the table "A text when its writer loses access" has one.

## Stand-ins

- **The sign-in service** is replaced in the tests of `access`. In the whole chain in CI it is the real local one.
- **Fulcrum's tables** are made by the tests, with the names in contract C12. One test runs without them.
- **Resend** is always replaced. No test sends an e-mail.
- **The calls in `src/resources/`** are replaced with `vi.mock` in the tests of pages.
- **In Cypress** the backend is the stand-in in `cypress/support/editorialStub.ts`.
- **Time:** in the database, the times of the rows are changed instead of the clock.

## Test Data

- Names and addresses are invented, and addresses end in `example.org`.
- The helper that makes a contributor who may write is used as it is.
- The pgTAP files roll everything back. The procedures save along the way, so they are run only in the test of the whole chain, which deletes what it adds.
