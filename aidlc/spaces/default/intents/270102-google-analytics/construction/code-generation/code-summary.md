# Code summary: measuring visits with Google Analytics (US-1014)

## Files

| File | Change |
|---|---|
| `src/lib/statisticsChoice.ts` | New: the saved answer, its date and the version of the question, valid for 12 months |
| `src/lib/analytics.ts` | New: the only file that talks to Google. Every function checks for a valid yes and a measurement ID |
| `src/hooks/usePublicPage.ts` | New: sets the title and counts the page. Used by the eleven public pages in `src/pages/` |
| `src/app/StatisticsQuestion.tsx` | New: the question, and what a screen reader is told |
| `src/app/Layout.tsx`, `src/app/SiteFooter.tsx`, `src/styles/app.css` | The question's place, the link "Kakor och statistik", links to other sites, a stop when somebody withdraws or goes to the tool, and room so that the question does not hide what has focus |
| `src/components/ArticleView.tsx`, `src/pages/ArticlePage.tsx` | The end of an article's text |
| `src/i18n/dictionaries.ts`, `src/i18n/language.ts`, `src/vite-env.d.ts`, `.env.example` | The approved words, a comment, and the setting `VITE_GA_MEASUREMENT_ID` |
| `src/domain/privacyPolicy.ts` | Version 5, approved by the product owner on 2027-01-02 |
| `.github/workflows/ci.yml` | The real ID in the live build only, and a made-up one for browser tests and Lighthouse |
| `cypress/support/e2e.ts` | Other browser tests start with a saved no, and Google's addresses are answered by stand-ins |
| Tests | New: `statisticsChoice.test.ts`, `analytics.test.ts`, `usePublicPage.test.tsx`, `StatisticsQuestion.test.tsx`, `statistics.cy.ts`. Extended: `architecture.test.ts`, `ArticlePage.test.tsx`, `PrivacyPage.test.tsx`, `privacy.cy.ts` |

No new packages, and no change in the database or the functions.

## Key decisions

- A page is counted when it knows its own title, with its canonical address, which has nothing after `?` or `#`.
- Google's script is added to the page only when the first page is counted after a yes.
- The cookies get the time that is left of the 12 months and are not renewed.
- A test compares the policy with the code: every key that the code saves in the browser, and the cookie with the live site's ID, must be named there. A new ID therefore needs a new version of the policy.

## Deviations from the design

- The last page is forgotten when a page goes away (`usePublicPage`), not when the page frame does. That also handles a visit to an address that does not exist.
- The end of a text and links to other sites are counted only from a page that is itself counted, so nothing is sent from an address that does not exist.
- An answer in another tab also closes a question that was opened from the footer.
- The room for the question is not applied while focus is in the question itself, because the page would then move.
- The policy lists one thing that earlier versions left out: which sections an editor has left open (`torgny.editor.section.` and the name).

## Tests

| Check | Result |
|---|---|
| Unit tests: the eight files in `unit-test-instructions.md` | 121 of 121 |
| Browser tests: the question and the measuring | 11 of 11, in three runs |
| Browser tests: the policy | 5 of 5 |
| The same browser tests without the room for the question | fail, as they should, at 320 and 1280 pixels and when going through the page with Tab |
| Types and lint | clean |

Earlier runs of the browser tests failed because of the tests themselves: a fixed time that was still in the future, and two checks that did not wait. A fourth start, under very heavy load on the computer, ended without running any test.

## Tried with Google's real script

Once by hand on 2027-01-02, in a local copy with the live site's ID. Only the script was fetched. Everything it tried to send was stopped and read.

- **Found and corrected:** the script counted the first page an extra time by itself, with the browser's whole address and the search words in it, and `_ga` got Google's own 400 days. It starts at the command `js` and ignores what comes in `config`, so every setting is now given before `js`. A unit test holds that order.
- After the correction: nothing before a yes. One count for each page, with a clean address, also when the address had search words. The end of the text and a link to another site are sent, the link with only its domain name. Google's own event for time on a page uses the clean address. Nothing is sent in the tool or after a withdrawal. Both cookies last 365 days and are deleted at a withdrawal.
- Advertising is refused in every call (`npa=1`, `gcs=G101`).

## Settings in Google Analytics (step 11)

Made on 2027-01-02 in the product owner's browser, in the property Torgnymagasin.se (FR5):

| Setting | Before | Now |
|---|---|---|
| Automatic measuring | On, seven kinds | Off |
| Detailed location and device data | On | Off |
| Personalization of ads | 307 of 307 regions | 0 of 307 |
| Events are kept | 2 months | 14 months |
| User data is kept | 14 months, started again at each visit | 14 months, not started again |
| Google signals, user-provided data | Off | Off |

Data processing terms (FR6.4): accepted for the account on 16 October 2025. All four kinds of data sharing with Google are off. Data can go to Google LLC in the USA under the EU-U.S. Data Privacy Framework. Google's "User Data Collection Acknowledgement" is not confirmed: the product owner does that when the policy is approved.

## Not verified

- Speed (NFR1). Lighthouse has not been run, neither with the question showing nor after a yes.
- The full unit suite with its coverage, and the other browser tests, which now start with a saved no and have one more button in the footer. Build and Test, and GitHub, do that.
- The changed steps in `ci.yml`, which have only been read.
- A screen reader, Firefox, and Safari.
- The live site. The script was tried on a local copy, in Cypress's own browser (Electron).

## Known limits

- When somebody goes from the tool back to a public page without a reload, the time since the last counted page that Google receives includes the time in the tool. Nothing says that the tool was open.
- Google Analytics sends a few events of its own, such as the start of a visit and how long a page was open. They cannot be turned off separately. The policy names the time, but the question does not.
- A page that the browser has frozen in its memory does not hear a withdrawal in another tab until it is opened again.

## Before the release

1. Version 5 of the privacy policy is approved, and `PRIVACY_APPROVED` is `true`. If the release is later than 2027-01-02, `appliesFrom` is changed.
2. The product owner confirms Google's User Data Collection Acknowledgement in Google Analytics.
