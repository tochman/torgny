# Code summary: the guidebook and the films for writers (US-0214)

## Files

| File | Change |
|---|---|
| `docs/guide/guide.html`, `build.sh` | New: the guidebook, 23 pages in A5, and how it is printed |
| `docs/guide/capture.cy.ts`, `capture.config.ts`, `capture.sh`, `shots/` | New: 34 pictures of the tool with made-up people, and how they are taken |
| `docs/guide/films.py`, `script.md`, `subtitles-en.md`, `voice/` | New: the films. The script and the English subtitles are copies of the approved ones |
| `docs/guide/README.md` | New: how one part is made again |
| `public/guide/` | New: the PDF, four films, four still pictures and eight files with subtitles |
| `src/components/GuideFilms.tsx`, `guideFiles.ts` | New: the films on `/skribenter`, and the size and lengths that the page states |
| `src/pages/ContributorsPage.tsx`, `src/i18n/dictionaries.ts`, `src/app/navigation.ts` | The approved wording, the link to the terms, and the address as a constant |
| `src/editorial/texts.ts`, `WriteTextPage.tsx`, `BodyField.tsx`, `ImageUpload.tsx` | The limits before they are reached, and the numbers in the messages |
| `src/editorial/ContributorPages.tsx`, `MyTextsPage.tsx` | The links to the guide |
| `supabase/functions/_shared/accessMail.ts`, `textMail.ts` | The link in the invitations; "avböjt" and "schemalagd" |
| `src/preview/edge.ts`, `lighthouserc.json` | `/guide/*` passes the function by; `/skribenter` is in the speed test with the same limits |
| Tests | New: `src/guide/guide.test.ts`, `GuideFilms.test.tsx`. Changed: the tests beside the files above, and `cypress/e2e/contributor.cy.ts` |

No new packages and no change in the database.

## The finished files

| File | Length | Size |
|---|---|---|
| The guidebook | 23 pages | 5.6 MB |
| Film 1, Så kommer du med | 53 s | 5.6 MB |
| Film 2, Så skriver du | 54 s | 2.8 MB |
| Film 3, Så skickar du in | 42 s | 2.1 MB |
| Film 4, Efter beslutet | 49 s | 1.8 MB |

## Key decisions

- Films 2 to 4 begin with a title card for about two seconds, without voice. Each film must show its date (FR2.6), and the storyboard had it only in film 1. It also takes film 3 over 40 seconds without changing the voice.
- Some pictures in the films are of the same pages in a narrow window, because whole lines can then be read on a phone.
- The terms in the pictures are cropped above the company's address.
- All text in the guidebook that is read as text is 11 points. The samples had 10 and 10.5 in tables and boxes, which is under NFR3. Captions, labels and page footers are smaller.
- The guidebook also has limits that the scan found but the samples did not show: the largest length of a password, the alternative text and photo credit of the main picture, and the number of e-mails about a new password.

## Deviations from the plan

- The guidebook is 6 MB in the link's text, not 4 as in the mockup, and the films are 53, 54, 42 and 49 seconds. The mockup had estimates.
- The browser fetches the subtitles in the page's language, about 1 kB for each film, when the page is opened. That comes with having them on from the start (FR2.3). Nothing of the films themselves is fetched before play.

## Tests

| Check | Result |
|---|---|
| This work's unit tests (the command in `unit-test-instructions.md`, and `session`, `BodyField` and `architecture`) | 209 of 209 |
| Changing one label in `texts.ts` | `guide.test.ts` failed, as it should. The change was taken back |
| Types, with Cypress | clean |
| Lint | clean |
| Browser test `contributor.cy.ts` | 12 of 12 |
| Lighthouse on `/skribenter`, three runs | Largest element 0.76 s, layout shift at most 0.03, accessibility 100 |

Every page of the guidebook, a picture for every third second of each film at 375 px, and `/skribenter` at 375 and 1,280 px in both languages have been looked at.

## Not run

- The full unit suite with coverage, and the other browser tests. Build and Test does that.
- Safari and Firefox, and Netlify's answer to a request for part of a film. See the plan.
- The product owner has listened to the 23 pieces of the voice-over and approved how they sound. The finished films have been measured for loudness and timing, but nobody has listened to them yet.
