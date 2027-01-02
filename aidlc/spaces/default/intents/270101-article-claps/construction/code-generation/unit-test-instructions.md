# Test instructions: clapping for an article (US-0311)

## Tools

Vitest with Testing Library, Cypress with axe, and pgTAP, as they are set up today. Nothing new is installed. Node 22 is needed; the local one is too old and an npx copy is put first in `PATH`.

## Commands

Unit tests, from the root of the project:

```bash
npx vitest run supabase/functions/_shared/clapsHandler.test.ts src/resources/clapsResource.test.ts src/lib/clapMemory.test.ts src/components/ArticleClaps.test.tsx src/editorial/ClapsSection.test.tsx src/pages/PrivacyPage.test.tsx src/pages/ArticlePage.test.tsx
```

Browser tests, after `npm run build` with the placeholder address that CI uses:

```bash
npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/article-claps.cy.ts'
```

Database tests need Docker, which this computer does not have. They run in CI on the pull request (`supabase test db`).

## What is tested

| Requirement | Test |
|---|---|
| FR1.1, FR1.2, FR1.4, FR3.2 | Database: clap, more claps, the same call again, 51 refused, take back only one's own |
| FR1.3, FR1.5, FR1.6 | Reader's part: the words at the limit, the own number on return, and a browser without storage |
| FR2.1, FR2.2, FR2.5 | Reader's part: its place, the icon and total, no zero, and no word about votes |
| FR2.3, FR2.4 | Database: one total while linked, apart afterwards, and the own number for each version |
| FR3.1, FR3.3, FR3.4 | Reader's part: one call for quick claps, sent on leaving, back to the saved number, and nothing shown on failure |
| FR4.1 to FR4.4 | Database: refused when not public or off, off for the translation too, kept and deleted. Tool: the switch |
| FR5.1, FR5.6 | The browser's memory: a code for each article, and removed |
| FR5.2 to FR5.5 | Handler: the hash, never the address. Database: the limit and the deletion |
| FR6.1 | The policy page in both languages |
| NFR1 | Database: each function as a visitor, without the right, and with the right removed |
| NFR2 to NFR5 | Browser: a failing and a silent call, keyboard alone, axe, and widths, in both languages. Lighthouse in CI |
| NFR6 | Database: one row for each reader, and the sum of them |

## Expected coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the full suite.

## Stand-ins

- Unit tests replace the resource layer. Browser tests answer `claps` with `cypress/support/commands.ts`.
- No test calls the live site.

## Test data

Only made-up articles, and addresses from the ranges that are reserved for documentation (203.0.113.0/24 and 2001:db8::/32).
