# Integration Test Instructions: contributor publishing (US-0201)

These tests show that the six parts work together, and that the database, the server functions and the pages agree.

## What There Is

| Level | Where | What it shows |
|---|---|---|
| Database | `supabase/tests/*.test.sql`, pgTAP | Every new function: who may call it, who is refused, and each rule |
| The whole chain | `supabase/tests/*.integration.test.ts`, Vitest in Node | Real accounts, real files and real calls at the same moment against a Supabase that is started for the test |
| Browser | `cypress/e2e/contributor-*.cy.ts` and `privacy.cy.ts`, Cypress in Electron | Whole tasks on the pages, by keyboard, in both languages, at 320 pixels and wider, with axe. The server is a stand-in |
| Loading | `lighthouserc.json`, Lighthouse as on a phone | Loading and layout shift for three public pages |

## Where the Parts Meet

- From an invitation to a published text, through the terms, a picture and a decision.
- Taking down a text, which its contributor changes and submits again.
- Removing access while the person saves, submits, accepts terms or uses a link.
- The nightly deletions together with everything else that can happen at that moment.
- E-mails: one person who submits over and over cannot use up the day's e-mails for others.

## How to Run Them

In CI on the pull request, never on this computer:

```bash
supabase start
supabase test db
npm run test:integration
```

The browser tests also run here:

```bash
npm run build
npm run test:e2e:ci
```

## Data and Surroundings

- The tests make their own people and texts, in a database that is thrown away afterwards.
- No test calls Resend, Anthropic, Wikimedia or Netlify. The mail service is a stand-in, and so are Fulcrum's tables.

## Coverage

At least 80 % of the lines in `src/`, which `npm run test:coverage` checks. The database and the server functions are not counted. Every new database function has tests of who may call it.
