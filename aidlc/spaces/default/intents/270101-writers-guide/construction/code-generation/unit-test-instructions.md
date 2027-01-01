# Test instructions: the guidebook and the films (US-0214)

## Tools

Vitest with Testing Library and Cypress with axe, as they are set up today. Nothing new is installed. Node 22 is needed; the local one is too old and an npx copy is put first in `PATH`.

## Commands

Unit tests, from the root of the project:

```bash
npx vitest run supabase/functions/_shared/accessMail.test.ts supabase/functions/_shared/textMail.test.ts src/guide src/components/GuideFilms.test.tsx src/pages/ContributorsPage.test.tsx src/preview/edge.test.ts src/editorial/WriteTextPage.test.tsx src/editorial/MyTextsPage.test.tsx
```

Browser tests, after `npm run build` with the placeholder address that CI uses:

```bash
npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/contributor.cy.ts'
```

## What is tested

| Requirement | Test |
|---|---|
| FR3.2, FR4.2 | The invitations have the link, and the e-mails use "avböjt" and "schemalagd" |
| FR3.3 | The links in the tool open a new tab and say so |
| FR4.3 | The limits are shown from the start and belong to their fields; the message gives the number |
| FR2.3, FR3.5, FR3.6 | Subtitles follow the page's language, nothing is loaded before play, and the guidebook is offered when a film fails |
| FR2.5, FR3.1, FR4.1, FR4.4 | The approved words on `/skribenter`, in both languages |
| FR3.4, NFR4 | Every film, picture, subtitle and the PDF is in `public/guide/`, within its size, and the page gives the right size and length |
| FR5.2 | Labels, limits and e-mails in the guidebook match the code |
| NFR6 | The function in front of the pages leaves `/guide/*` alone |
| NFR2 | axe and no sideways scrolling on `/skribenter`, narrow and wide, in both languages |

## Expected coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the full suite.

## Stand-ins

- jsdom cannot play video: `play` and `pause` are replaced in the unit test. The browser test plays a real film.
- No test calls ElevenLabs (NFR7).

## Test data

Only made-up people: Nils Prov and Anna Ek, with addresses at example.org.
