# Code summary: who runs Torgny, and how to get in touch (US-1007)

## Files changed

| File | Change |
|---|---|
| `src/pages/AboutPage.tsx` | The contact section names the company and lists seven reasons to write |
| `src/i18n/dictionaries.ts` | The approved texts, `contact.*`, in both languages. `about.contactText` is removed |
| `src/app/contact.ts` | `COMPANY`: the company's details, one line for each language |
| `src/domain/privacyPolicy.ts` | Uses `COMPANY`. The published text, version and date are the same |
| `src/pages/AboutPage.test.tsx` | Three contact tests in place of one, each in both languages |
| `cypress/e2e/about.cy.ts` | One new test. The accessibility check runs in both languages |
| `EPIC-10`, `OPEN-QUESTIONS.md`, `ansvarig-utgivare.md` | The questions on who runs Torgny and on contact addresses are closed |

No new packages, no change to the database, no new page.

## Key decisions

- `COMPANY` is used by both the contact section and the privacy policy. A comment there says that a change also changes the policy, which then needs a new version.
- Each approved sentence is kept whole in the dictionary. The page puts links at `{email}` and `{policy}`.
- The test on source protection allows the approved sentence once, and its words nowhere else on the page.

## Tests

| Check | Before | After |
|---|---|---|
| This work's unit tests | 85 of 85 | 89 of 89 |
| Types and lint | clean | clean |
| Browser test `about.cy.ts` | not run | 14 of 14 |

After the browser test, only line breaks were changed in `about.cy.ts`, `AboutPage.test.tsx` and one dictionary entry. The unit tests, types and lint were run again after that.

The section was also looked at in pictures of the English page at 1280 and 500 px. The Swedish page has only been checked by the automatic tests.

## Not run in this step

- The full unit suite with the 80 % coverage floor, and the other browser tests. They belong to Build and Test and CI.

## Deviations from the plan

None.
