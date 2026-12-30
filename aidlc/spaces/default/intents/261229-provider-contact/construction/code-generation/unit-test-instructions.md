# Test instructions: who runs Torgny, and how to get in touch (US-1007)

## Setup

Vitest with Testing Library is already in place. On this computer Vitest needs a Node version with zstd, which the command puts first in `PATH`. The browser test runs in the next step and in CI. The database does not change, so it needs no tests.

## Commands

Run from the project root. They do not depend on each other and can run at the same time.

- **Pages and links:**
  `PATH="/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin:$PATH" npx vitest run src/pages/AboutPage.test.tsx src/pages/PrivacyPage.test.tsx src/pages/ContributorsPage.test.tsx src/components/ReportError.test.tsx src/app/App.test.tsx src/i18n/language.test.tsx src/architecture.test.ts`
- **Types:** `npm run typecheck`
- **Lint:** `npx eslint src cypress`

## A test for each requirement (Minimal)

| Requirement | Test |
|---|---|
| FR1.1 the company's details | `src/pages/AboutPage.test.tsx` |
| FR1.2 nothing that does not exist | `src/pages/AboutPage.test.tsx` |
| FR2.1 the seven routes | `src/pages/AboutPage.test.tsx` |
| FR2.2 subject lines | `src/pages/AboutPage.test.tsx` |
| FR2.3 article ideas go to the invitation | `src/pages/AboutPage.test.tsx` |
| FR2.4 the privacy policy | `src/pages/AboutPage.test.tsx` |
| FR2.5 the address as text | `src/pages/AboutPage.test.tsx` |
| FR2.6 no source protection promised | `src/pages/AboutPage.test.tsx` |
| FR3.1 "Kontakt" in the footer | `src/app/App.test.tsx` (exists) |
| FR3.2 both languages, also when the content service fails | `cypress/e2e/about.cy.ts` |
| FR4.1 the documents | read, no automatic test |
| NFR1 the policy's text is unchanged | `src/pages/PrivacyPage.test.tsx` (exists, unchanged) |
| NFR2 accessibility and widths | `cypress/e2e/about.cy.ts` |

## Expected coverage targets

No extra target for this work. Build and Test checks the project's floor of 80 % of lines on the full suite.

## Mocks and test data

The page needs no mocks. Set the language in `localStorage`, as `AboutPage.test.tsx` already does. Write the approved texts and subject lines out in the test instead of reading them from the dictionary, so that a change to them is noticed.
