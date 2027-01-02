# Test instructions: measuring visits with Google Analytics (US-1014)

## Tools

Vitest with Testing Library, and Cypress with axe, as they are set up today. Nothing new is installed. Node 22 is needed; the local one is too old and an npx copy is put first in `PATH`.

## Commands

Unit tests, from the root of the project:

```bash
npx vitest run src/lib/statisticsChoice.test.ts src/lib/analytics.test.ts src/hooks/usePublicPage.test.tsx src/app/StatisticsQuestion.test.tsx src/app/App.test.tsx src/pages/ArticlePage.test.tsx src/pages/PrivacyPage.test.tsx src/architecture.test.ts
```

Browser tests, after a build with the placeholder values that CI uses, including `VITE_GA_MEASUREMENT_ID=G-TEST`:

```bash
npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/statistics.cy.ts'
```

## What is tested

| Requirement | Test |
|---|---|
| FR1.1 to FR1.3 | The question: its words, the link, two equal buttons, and a page that works without an answer |
| FR1.4, FR4.3 | Browser: no question and no event in the tool, also when going there and back |
| FR2.1, FR2.4, FR2.5 | The choice: what is saved, 12 months, a new version, broken contents, and a browser without storage |
| FR2.2, FR2.3 | The footer link, the earlier choice, and a withdrawal that stops counting, also from another tab, and deletes the cookies |
| FR3.1 to FR3.3 | One count for each page with the right title, none for a change of language, the end of the text, and links to other sites |
| FR4.1, FR4.2, FR4.5, FR4.6 | No script before a yes, clean addresses, advertising off, and no count for a page that does not exist |
| FR5.5 | The time that is left for the cookies |
| FR6.1, FR6.2 | The policy page in both languages |
| NFR2 | Browser: Google's script blocked |
| NFR3, NFR4 | Browser: keyboard alone, axe, focus not hidden, and widths, in both languages |
| NFR5 | Without a measurement ID: no question, no link, no script |

## Expected coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the full suite.

## Stand-ins

- Unit tests read what is put in Google's queue, `window.dataLayer`. Google's script is never run.
- Browser tests answer Google's addresses with an empty script.

## Test data

A made-up measurement ID, `G-TEST`, and the made-up articles that the tests already have.
