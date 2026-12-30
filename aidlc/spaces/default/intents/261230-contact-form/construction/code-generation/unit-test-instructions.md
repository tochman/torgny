# Test instructions: write to Torgny with a contact form (US-1013)

## Setup

Vitest with Testing Library is already in place. On this computer Vitest needs a Node version with zstd, which the command puts first in `PATH`. There is no Docker here, so the database tests run only in CI on a pull request. The browser tests run in the next step and in CI.

## Commands

Run from the project root. They do not depend on each other and can run at the same time.

- **This work's tests:**
  `PATH="/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin:$PATH" npx vitest run supabase/functions/_shared/contactMessage.test.ts supabase/functions/_shared/contactHandler.test.ts supabase/functions/_shared/contactRepository.test.ts src/components/ContactForm.test.tsx src/resources/contactResource.test.ts src/pages/AboutPage.test.tsx src/pages/PrivacyPage.test.tsx src/app/App.test.tsx src/architecture.test.ts`
- **Types:** `npm run typecheck`
- **Lint:** `npx eslint src cypress supabase`

## A test for each requirement (Minimal)

| Requirement | Test |
|---|---|
| FR1.1 to FR1.5 the form and its texts | `src/components/ContactForm.test.tsx`, `src/pages/AboutPage.test.tsx` |
| FR2.1 confirmation | `src/components/ContactForm.test.tsx`, `cypress/e2e/about.cy.ts` |
| FR2.2 errors at the fields | `src/components/ContactForm.test.tsx` |
| FR2.3 failure and limit | `src/components/ContactForm.test.tsx`, `src/resources/contactResource.test.ts` |
| FR2.4 the same message twice | `supabase/tests/contact_messages.test.sql` (CI), `contactHandler.test.ts` |
| FR3.1 the server's checks | `supabase/functions/_shared/contactMessage.test.ts` |
| FR3.2, FR3.3 saved first, then the e-mail | `supabase/functions/_shared/contactHandler.test.ts` |
| FR3.4 new attempts | `contactHandler.test.ts`, `supabase/tests/contact_messages.test.sql` (CI) |
| FR3.5 the alert | `contactHandler.test.ts` (`status`), `supabase/tests/contact_messages.test.sql` (CI) |
| FR4.1, FR4.3 robots | `supabase/functions/_shared/contactHandler.test.ts` |
| FR4.2 limits | `supabase/tests/contact_messages.test.sql` (CI) |
| FR5.1 deletion | `supabase/tests/contact_messages.test.sql` (CI) |
| FR5.2 the instructions | read, no automatic test |
| FR6.1 the policy | `src/pages/PrivacyPage.test.tsx` |
| NFR1 closed table and functions | `supabase/tests/contact_messages.test.sql` (CI) |
| NFR2 nothing private in the log | `supabase/functions/_shared/contactHandler.test.ts` |
| NFR3 accessibility and widths | `cypress/e2e/about.cy.ts` |
| NFR4 15 seconds | `src/resources/contactResource.test.ts` |

## Expected coverage targets

No extra target for this work. Build and Test checks the project's floor of 80 % of lines on the full suite.

## Mocks and test data

- Pass the repository, `fetch`, the key and the log into the handler, as `draftHandler.test.ts` does. No test calls Resend.
- Use invented people at `example.com` or `example.se`. The repository is public.
- Write approved texts out in the tests instead of reading them from the dictionary.
