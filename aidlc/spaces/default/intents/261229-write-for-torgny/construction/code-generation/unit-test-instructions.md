# Test instructions: an invitation to write for Torgny (US-0213)

## Setup

Vitest with Testing Library is already in place. On this computer Vitest needs the zstd replacement that the commands load. The browser scenario runs in the next step and in CI. The database does not change, so it needs no tests.

## Commands

Run from the project root. They do not depend on each other and can run at the same time.

- **Data access:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/resources/useArticle.test.tsx src/resources/articleResource.test.ts`
- **Pages and texts:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/pages/ContributorsPage.test.tsx src/pages/ContributorPage.test.tsx src/pages/AboutPage.test.tsx src/pages/SearchPage.test.tsx src/preview/linkPreview.test.ts src/app/App.test.tsx src/i18n/language.test.tsx src/architecture.test.ts`
- **Types:** `npm run typecheck`
- **Lint:** `npx eslint src cypress`

## A test for each requirement (Minimal)

| Requirement | Test |
|---|---|
| FR1.1, FR1.2 the approved text in both languages | `src/pages/ContributorsPage.test.tsx` |
| FR1.3 no contributors shown, nothing fetched | `src/pages/ContributorsPage.test.tsx`, `cypress/e2e/contributor.cy.ts` |
| FR2.1, FR2.2 the e-mail link with a subject, and the address as text | `src/pages/ContributorsPage.test.tsx` |
| FR3.1 title, description and share preview | `src/pages/ContributorsPage.test.tsx`, `src/preview/linkPreview.test.ts` |
| FR3.2 the About link | `src/pages/AboutPage.test.tsx` |
| FR3.3 the menu item | `src/app/App.test.tsx` |
| FR3.4 profiles | `src/pages/ContributorPage.test.tsx`, `cypress/e2e/contributor.cy.ts` |
| NFR1, NFR2 accessibility and widths | `cypress/e2e/contributor.cy.ts` |

## Expected coverage targets

No extra target for this work. Build and Test checks the project's floor of 80 % of lines on the full suite.

## Mocks and test data

- The page needs no mocks. Set the language in `localStorage`, as `AboutPage.test.tsx` does.
- The profile tests keep their mock of `../resources/useArticle`.
