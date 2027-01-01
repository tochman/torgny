# Test instructions: changing a published text (US-0211)

## Tools

Vitest with Testing Library, Cypress with axe, and pgTAP, as they are set up today. Nothing new is installed. Node 22 is needed; the local one is too old and an npx copy is put first in `PATH`.

## Commands

Unit tests, from the root of the project:

```bash
npx vitest run supabase/functions/_shared/textMail.test.ts supabase/functions/_shared/mailHandler.test.ts src/resources/contributorResource.test.ts src/resources/editorialResource.test.ts src/editorial/ChangeTextPage.test.tsx src/editorial/ReviewChangePage.test.tsx src/editorial/MyTextsPage.test.tsx src/editorial/WriteTextPage.test.tsx src/editorial/InboxPage.test.tsx src/guide
```

Browser tests, after `npm run build` with the placeholder address that CI uses:

```bash
npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/published-changes.cy.ts'
```

Database tests need Docker, which this computer does not have. They run in CI on the pull request (`supabase test db`).

## What is tested

| Requirement | Test |
|---|---|
| FR1.1, FR1.2, FR1.4, FR1.5, FR1.7 | Database: start, save, one change for each text, delete, refused for a scheduled text. Page: the fields that can be changed, and the button |
| FR1.3, NFR2 | Database: the public row, its pictures and its preview are the same before, during and after |
| FR1.6, NFR1 | Database: every new function as a visitor, without the right, as another writer, and with access removed |
| FR2.1 to FR2.4 | Database and page: explanation missing or too long, nothing different, take back, the words while it waits |
| FR3.1 to FR3.3 | Inkommet and the editor's page: the label, the explanation, the differences, and adjusting |
| FR3.4, FR3.5 | Database: change and correction together or not at all, address and dates kept. Page: nothing is sent before the question is answered |
| FR3.6, FR3.7 | Database: sent back with a comment, and the record of each step |
| FR4.1 to FR4.6 | Database: a test for each. Page: the two notices and the choice |
| FR5.1, FR5.2 | The words of the e-mails in both languages. Database: counted in the present limits |
| FR5.3 to FR5.5 | The writer's pages: labels, the editor's own change, and what is written stays when a call fails |
| FR6.1 | The guidebook's labels and limits match the code |
| NFR3 to NFR5 | Browser: keyboard alone, axe, and widths, in both languages |

## Expected coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the full suite.

## Stand-ins

- Unit tests replace the resource layer, and browser tests answer the calls with `cypress/support/editorialStub.ts`.
- No test sends an e-mail or calls ElevenLabs.

## Test data

Only made-up people: Nils Prov, Anna Ek and Eva Exempel, with addresses at example.org.
