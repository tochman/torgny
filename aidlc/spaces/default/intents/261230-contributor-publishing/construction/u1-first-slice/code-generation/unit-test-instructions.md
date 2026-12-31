# Test Instructions: First Slice (U1)

The strategy is Standard: five to eight tests for each part, and tests of the important boundaries. The order is test-after, one layer at a time.

## Tools

Vitest for units and pages, Cypress with axe in the browser, and pgTAP and Vitest against a real local Supabase in CI. All of them are already set up. No configuration is changed.

## Commands

**Before the first step**, to see that the test runner works, with files that exist today:

```bash
npx vitest run src/editorial/session.test.tsx src/editorial/slug.test.ts src/resources/editorialResource.test.ts src/architecture.test.ts supabase/functions/_shared/contactHandler.test.ts
```

**Units and pages of this slice:**

```bash
npx vitest run src/editorial/session.test.tsx src/editorial/slug.test.ts src/editorial/PasswordPage.test.tsx src/editorial/MyTextsPage.test.tsx src/editorial/WriteTextPage.test.tsx src/editorial/InboxPage.test.tsx src/editorial/SubmissionPage.test.tsx src/editorial/AccessSection.test.tsx src/editorial/InviteDialog.test.tsx src/editorial/ArticleEditPage.test.tsx src/editorial/ContributorsPage.test.tsx src/resources/editorialResource.test.ts src/resources/contributorResource.test.ts src/resources/accessResource.test.ts src/architecture.test.ts supabase/functions/_shared/accessHandler.test.ts supabase/functions/_shared/accessRepository.test.ts supabase/functions/_shared/accessMail.test.ts supabase/functions/_shared/passwordRules.test.ts supabase/functions/_shared/mailer.test.ts supabase/functions/_shared/contactHandler.test.ts
```

**In the browser:**

```bash
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build && npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/contributor-writing.cy.ts,cypress/e2e/editor.cy.ts'
```

**Database and the whole chain: only on GitHub.** This computer has no Docker, so these are never run here. The job "Database tests (pgTAP)" runs them on each push to the draft pull request:

| File | What it tests |
|---|---|
| `supabase/tests/contributor_writing.test.sql` | Rules, rights, limits and closed articles |
| `supabase/tests/editor_tool.test.sql` | That the editor tool's functions are as before, and their number |
| `supabase/tests/contributorWriting.integration.test.ts` | The whole chain, through the tool's own calls |

## Expected Coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the whole suite. The commands above do not measure it. Every rule in `rules.md` that U1 builds has at least one test.

## Stand-ins

- **Resend** is always a stand-in given as `fetch`. No test sends an e-mail.
- **The account service** is a stand-in in the unit tests, and the real local one in CI.
- **The calls in `src/resources/`** are replaced with `vi.mock` in the tests of pages, as in `session.test.tsx`.
- **In Cypress** the backend is the stand-in in `cypress/support/editorialStub.ts`, extended with contributors.
- **Time** is set in the test where 7 days, 60 seconds or 30 seconds matter. In the database the times of the rows are changed instead.

## Test Data

- Names and addresses are invented, and addresses end in `example.org`.
- In the database tests, one helper makes a contributor with access. U2 changes it in one place.
- The pgTAP file rolls everything back. The test of the whole chain uses a new random mark for each run.
- The words that must not leak are made for the test and are in no other data.
