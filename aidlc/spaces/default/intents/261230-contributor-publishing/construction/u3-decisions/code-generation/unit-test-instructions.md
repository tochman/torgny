# Test Instructions: Decisions (U3)

The strategy is Standard: five to eight tests for each part, and tests of the important boundaries. The order is test-after, one layer at a time.

**Only this part's own tests are run while it is built.** The product owner decided it on 2026-12-31. The whole suite is run in Build and Test, after part 6. Never run `npm test`, `npx vitest run` without files, or Cypress without `--spec`.

## Tools

Vitest for units and pages, Cypress with axe in the browser, and pgTAP and Vitest against a real local Supabase in CI. All of them are already set up. No configuration is changed.

## Commands

**Before the first step**, to see that the test runner works, with files that exist today:

```bash
npx vitest run src/editorial/ArticleEditPage.test.tsx src/editorial/InboxPage.test.tsx src/editorial/WriteTextPage.test.tsx src/resources/accessResource.test.ts
```

**After each step:** only the test files of the files that were changed.

**Units and pages of this part**, once at the end:

```bash
npx vitest run src/editorial/ArticleEditPage.test.tsx src/editorial/SubmissionPanel.test.tsx src/editorial/DecisionDialog.test.tsx src/editorial/Records.test.tsx src/editorial/PublishPanel.test.tsx src/editorial/InboxPage.test.tsx src/editorial/InviteDialog.test.tsx src/editorial/AccessSection.test.tsx src/editorial/ContributorsPage.test.tsx src/editorial/WriteTextPage.test.tsx src/editorial/MyTextsPage.test.tsx src/resources/accessResource.test.ts src/resources/contributorResource.test.ts src/resources/editorialResource.test.ts src/architecture.test.ts supabase/functions/_shared/accessMail.test.ts
```

**In the browser**, once at the end:

```bash
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build && npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/contributor-decisions.cy.ts,cypress/e2e/contributor-writing.cy.ts'
```

**Database and the whole chain: only on GitHub.** This computer has no Docker. They run in the job "Database tests (pgTAP)" on a push to the draft pull request. Push when their result is needed, and wait only for that job:

| File | What it tests |
|---|---|
| `supabase/tests/contributor_decisions.test.sql` | Decisions, the guard and profiles |
| `supabase/tests/contributor_writing.test.sql` | The first slice, apart from what is no longer closed |
| `supabase/tests/contributorWriting.integration.test.ts` | The whole chain, through the tool's own calls |

## Expected Coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the whole suite. The commands above do not measure it. Every rule in `rules.md` has at least one test.

## Stand-ins

- **The calls in `src/resources/`** are replaced with `vi.mock` in the tests of pages.
- **In Cypress** the backend is the stand-in in `cypress/support/editorialStub.ts`.
- **Resend** is always a stand-in. No test sends an e-mail.
- **Time:** in the database, the times of the rows are changed instead of the clock.

## Test Data

- Names and addresses are invented, and addresses end in `example.org`.
- The helper that makes a contributor who may write is used as it is.
- The pgTAP files roll everything back.
