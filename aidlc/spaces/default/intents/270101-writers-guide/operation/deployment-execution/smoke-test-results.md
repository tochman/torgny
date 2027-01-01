# Smoke Test Results: the guidebook and the films (US-0214)

Against https://torgnymagasin.se on 2027-01-01, after the release.

| Check | Result |
|---|---|
| The pipeline's own check of the live site | Passed |
| The 17 files in `/guide/` | All answer 200 and are identical to the approved files |
| A part of a film | Status 206, with the 100 bytes that were asked for |
| `contributor.cy.ts` against the live site, in Electron (Chromium) | 12 of 12. A film plays, can be searched in, and has subtitles in the language of the page |
| `/skribenter` on a wide and a narrow screen | Looks right |

## Not checked

- Safari and Firefox.
- A real invitation with the new link. None was sent, because it goes to a real address. The wording is tested automatically.
