# Test instructions: a privacy policy (US-1002)

## Setup

Vitest with Testing Library is already in place. On this computer Vitest needs a Node version with zstd, which the commands put first in `PATH`. The browser test runs in the next step and in CI. The database does not change, so it needs no tests.

## Commands

Run from the project root. They do not depend on each other and can run at the same time.

- **Server function:**
  `PATH="/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin:$PATH" npx vitest run supabase/functions/_shared/articleHandler.test.ts`
- **Pages, links and preview:**
  `PATH="/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin:$PATH" npx vitest run src/pages/PrivacyPage.test.tsx src/pages/EditorialLinePage.test.tsx src/pages/ContributorsPage.test.tsx src/pages/AboutPage.test.tsx src/preview/linkPreview.test.ts src/app/App.test.tsx src/i18n/language.test.tsx src/architecture.test.ts`
- **Types:** `npm run typecheck`
- **Lint:** `npx eslint src cypress supabase/functions`

Before the change, leave out `src/pages/PrivacyPage.test.tsx`, which this work creates.

## A test for each requirement (Minimal)

| Requirement | Test |
|---|---|
| FR1.1 the policy in both languages | `src/pages/PrivacyPage.test.tsx` |
| FR1.2 version and date | `src/pages/PrivacyPage.test.tsx` |
| FR1.3 the address and imy.se are links | `src/pages/PrivacyPage.test.tsx` |
| FR1.4 shown also when articles cannot be fetched | `cypress/e2e/privacy.cy.ts` |
| FR2.1 the footer and the menu | `src/app/App.test.tsx` |
| FR2.2 the link on the invitation | `src/pages/ContributorsPage.test.tsx` |
| FR2.3 title, description and share preview | `src/pages/PrivacyPage.test.tsx`, `src/preview/linkPreview.test.ts` |
| FR3.1 no search words in the error log | `supabase/functions/_shared/articleHandler.test.ts` |
| NFR1 the binding statements | `src/pages/PrivacyPage.test.tsx` |
| NFR2 accessibility and widths | `cypress/e2e/privacy.cy.ts` |
| NFR3 the checks on the live site | the check's own shell code, run against the live site after the deployment |

## Expected coverage targets

No extra target for this work. Build and Test checks the project's floor of 80 % of lines on the full suite.

## Mocks and test data

- The page needs no mocks. Set the language in `localStorage`, as `AboutPage.test.tsx` does.
- The error log test uses a repository that throws an error whose message holds the search words, and a `logger` made with `vi.fn()`, like the existing test for `saved`.
