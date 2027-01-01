# Smoke Test Results: changing a published text (US-0211)

Against https://torgnymagasin.se on 2027-01-01, after the release.

| Check | Result |
|---|---|
| The pipeline's own check of the live site | Passed |
| The nine new functions without sign-in | All refused with 401 |
| The 17 files in `/guide/` | All answer 200 and are identical to the approved files |
| A part of film 4 | Status 206, with the 100 bytes that were asked for |
| `published-changes.cy.ts` against the live site, in Electron (Chromium) | 12 of 12 |
| `contributor.cy.ts` against the live site, in Electron (Chromium) | 12 of 12 |

The browser tests use the live pages, but the answers from the database are made up. So they show that the pages work, not that a real change goes the whole way on the live site.

## Not checked

- A real change from start to publication on the live site, with real accounts. That writes in a real article and sends real e-mails.
- A screen reader, Safari and Firefox.
