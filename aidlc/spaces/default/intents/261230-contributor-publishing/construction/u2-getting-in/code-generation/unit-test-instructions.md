# Test Instructions: Getting In (U2)

The strategy is Standard: five to eight tests for each part, and tests of the important boundaries. The order is test-after, one layer at a time.

## Tools

Vitest for units and pages, Cypress with axe in the browser, and pgTAP and Vitest against a real local Supabase in CI. All of them are already set up. No configuration is changed.

## Commands

**Before the first step**, to see that the test runner works, with files that exist today:

```bash
npx vitest run src/editorial/session.test.tsx src/editorial/PasswordPage.test.tsx src/editorial/WriteTextPage.test.tsx src/resources/accessResource.test.ts src/architecture.test.ts supabase/functions/_shared/accessHandler.test.ts
```

**Units and pages of this part:**

```bash
npx vitest run src/editorial/session.test.tsx src/editorial/PasswordPage.test.tsx src/editorial/TermsToAccept.test.tsx src/editorial/WriteTextPage.test.tsx src/pages/ContributorTermsPage.test.tsx src/resources/accessResource.test.ts src/resources/contributorResource.test.ts src/resources/editorialResource.test.ts src/preview/linkPreview.test.ts src/app/App.test.tsx src/architecture.test.ts supabase/functions/_shared/accessHandler.test.ts supabase/functions/_shared/accessRepository.test.ts supabase/functions/_shared/accessMail.test.ts
```

**In the browser:**

```bash
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build && npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/contributor-entry.cy.ts,cypress/e2e/contributor-writing.cy.ts'
```

**Database and the whole chain: only on GitHub.** This computer has no Docker, so these are never run here. The job "Database tests (pgTAP)" runs them on each push to the draft pull request:

| File | What it tests |
|---|---|
| `supabase/tests/contributor_entry.test.sql` | The terms, whose account it is, and links for a password |
| `supabase/tests/contributor_writing.test.sql` | That the first slice works as before, apart from the terms |
| `supabase/tests/contributorWriting.integration.test.ts` | The whole chain, through the tool's own calls |

## Expected Coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the whole suite. The commands above do not measure it. Every rule in `rules.md` has at least one test.

## Stand-ins

- **Resend** is always a stand-in given as `fetch`. No test sends an e-mail.
- **The account service** is a stand-in in the unit tests, and the real local one in CI.
- **Work after the answer** is given to the logic as `later`. The tests hold it or wait for it.
- **The calls in `src/resources/`** are replaced with `vi.mock` in the tests of pages.
- **In Cypress** the backend is the stand-in in `cypress/support/editorialStub.ts`.
- **Time:** in the database, the times of the rows are changed instead of the clock.

## Test Data

- Names and addresses are invented, and addresses end in `example.org`.
- One helper in the database tests makes a contributor with access. It now also accepts the terms, in one place, and the later parts use it as it is.
- The pgTAP files roll everything back. New versions of the terms are added only inside them, or are removed again by the chain test that adds them.
