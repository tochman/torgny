# Code Summary: Decisions (U3)

An editor opens a submitted text on the ordinary article page, changes it, and publishes it, sets a time, returns it or declines it. The contributor reads the comment, and can take the text back until somebody has decided. A contributor's profile is hidden until their first text is public. Nothing has been released.

- Branch: `us-0201-contributor-publishing`, last commit `c69075a`
- Draft pull request: https://github.com/tochman/torgny/pull/44

**The full test suite was not run on this computer. It is left to Build and Test**, as the product owner decided. GitHub runs it on every push.

## Files Created

| Part | Files |
|---|---|
| Database | `supabase/migrations/20261231110000_contributor_decisions.sql` |
| Database tests | `supabase/tests/contributor_decisions.test.sql` |
| The tool | in `src/editorial/`: `SubmissionPanel.tsx`, `DecisionDialog.tsx` and `Records.tsx`, each with a test; `ProfileChoice.tsx`, `ProfileDialog.tsx`, `profile.ts`, `useRecordText.ts` |
| Browser test | `cypress/e2e/contributor-decisions.cy.ts` |

## Files Changed

| Part | Files |
|---|---|
| The article page | in `src/editorial/`: `ArticleEditPage.tsx` and `PublishPanel.tsx` with their tests, `ArticleFields.tsx`, `ArchiveSection.tsx` |
| Inkommet and Skribenter | in `src/editorial/`: `InboxPage.tsx`, `InviteDialog.tsx`, `AccessSection.tsx` and `ContributorsPage.tsx` with their tests, `ContributorDialog.tsx` |
| The contributors' pages | in `src/editorial/`: `WriteTextPage.tsx` and `MyTextsPage.tsx` with their tests, `WritingParts.tsx` |
| Shared in the tool | in `src/editorial/`: `EditorPages.tsx`, `paths.ts`, `texts.ts`, `model.ts`, `contributorModel.ts`, `formatting.test.ts` |
| Calls from the tool | in `src/resources/`: `accessResource.ts` and `contributorResource.ts` with their tests, `editorialResource.test.ts` |
| E-mail | `supabase/functions/_shared/accessMail.ts` with its test |
| Other tests | `src/architecture.test.ts`, `src/test/editorialFactories.ts`, `src/test/render.tsx`, `cypress/support/editorialStub.ts`, `cypress/e2e/contributor-writing.cy.ts`, `supabase/tests/contributor_writing.test.sql`, `supabase/tests/editor_tool.test.sql`, `supabase/tests/contributorWriting.integration.test.ts` |
| Release and instructions | `.github/workflows/ci.yml`, `supabase/README.md` |

**Deleted:** `src/editorial/SubmissionPage.tsx` and its test. The article page has taken its place. The other 56 files are in `source-manifest.json`.

## Main Decisions

- **One side holds a text at a time**: the editors or the contributor. The database keeps to it, below the functions, so a mistake in a function changes nothing.
- **The first decision counts.** Whoever comes second is told who was first and what was done, and keeps what they had written.
- **Publishing is the same function as for every article.** A contributor's text gets a record and shows the profile in the same step.
- **A profile has a time from which it is visible.** All profiles that exist today are visible at once. The database's rule for readers does the rest, so no public page was changed.
- **The contributor never gets an editor's name.** Editors see it in the records.

What the records hold, for the privacy policy in U6 (NFR4.11): the text's id and version, what was done and when, the id of the editor or contributor who did it, the headline, and the comment.

## Tests and Results

GitHub, run 52921242270, commit `c69075a`:

| Job | Result | Numbers |
|---|---|---|
| Database tests (pgTAP) | Passed | 822 pgTAP tests in 21 files, 73 of them in the new file; 44 tests of the whole chain in 3 files |
| Lint, type check, unit tests, build | Passed | 1658 tests in 98 files, 95.97% of the lines |
| Core Web Vitals (Lighthouse, mobile) | Passed | Limits unchanged |
| End-to-end tests (Cypress) | Not finished when this was written, and not waited for | |
| Deploy | Runs only on `main` | |

On this computer:

| Command | Result |
|---|---|
| This part's own list of tests | 337 tests in 16 files passed |
| `contributor-decisions.cy.ts` | 8 of 8 passed |
| `contributor-writing.cy.ts` | 11 of 11 passed |
| `contributor-entry.cy.ts` | 7 of 7 passed |
| Lint and types | Clean |

The browser tests used a build made earlier the same day. Nothing in `src/` has changed since that build.

Times in the whole chain on GitHub: return 4 ms, decline 16, take back 16, publish 19, set a time 31. These are single measurements and not the 95 of 100 calls that NFR7.30 speaks of.

What failed on the way:

- **The first database run** (52914891307) had two faults in the new test file. They are corrected.
- **The first test of two people at the same moment proved too little.** In several pairs the same side won every time. Each pair now runs first in both orders, with both calls waiting, and then four times freely. In the last run, "take back and publish" was still won by the same side in all four free rounds, so there the known orders are the proof.
- **The browser tests on GitHub failed** in run 52918494751 (six tests), since the stand-in for the server lacked the new answers. They pass here with the last commit.

## Written but Not Run

- **The new checks after a release** in `ci.yml`. They run only after a merge. Only the file's syntax was checked.
- **What the README says to try after the release**: return, submit again, decline.

The SQL in the README that takes away the test person is tested on GitHub, also with a profile.

## Deviations from the Plan

1. **Order.** The tests of the whole chain (step 9) were written after the pages (steps 10 to 13). Steps 15 and 16 were written while the browser tests ran.
2. **Existing database functions are changed in place** by exchanging a few words in them, instead of copying them whole. The migration stops if the words are not found.
3. **Translations, analyses, reports and corrections** also answer who was first when the text has left the editors. The plan names only saving and deciding.
4. **`once_public` is not in the answer to the page.** Nothing uses it before U5.
5. **The order of two checks.** A missing comment is answered before the text's state is looked at. A missing profile when publishing is answered alone, before the other checks.
6. **After a lost answer the same decision is simply sent again.** The database makes it one (BR1.4), so the page does not need to look first.
7. **Four files the plan does not name**: `ProfileChoice.tsx`, `ProfileDialog.tsx`, `profile.ts`, `useRecordText.ts`. They hold what two or more pages share.
8. **The profiles are loaded once** on Skribenter and shared by its two lists.
9. **The newest record is the one with the highest id**, not the latest time, since two records can have the same time.
10. **`contributor-entry.cy.ts` was also run**, since the stand-in it uses was changed.
11. **The error in the README** is quoted as the database writes it: "A contributor's article cannot be changed like this". The design had other words.

## Open Before the Release

- **`TERMS_APPROVED` is still `false`.** Nothing may be merged before the terms are approved: the release would stop, and every release after it.
- **What was open after U2 still is**: the settings in the live Supabase project, what a contributor's account can do in Fulcrum, that the real e-mails arrive, and the privacy policy.
- **The parts that remain** (U4 to U6): pictures from contributors, taking down a published text, and e-mail about decisions. Until U5, a contributor's text that has been published or given a time can be corrected or given a new time, but not taken down, cancelled, archived or deleted.
