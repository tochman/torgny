# Code Summary: After the Decision (U5)

Contributors and Torgny get e-mails about texts. An editor can take down a published text, which then becomes the contributor's draft again, and an administrator can delete it. One person cannot use up the day's e-mails for the others, and the pages explain the limit. Nothing has been released.

- Branch: `us-0201-contributor-publishing`, last commit `c45bed1`
- Draft pull request: https://github.com/tochman/torgny/pull/44

**The full test suite was not run on this computer. It is left to Build and Test**, as the product owner decided. GitHub runs it on every push.

## Files Created

| Part | Files |
|---|---|
| Database | `supabase/migrations/20261231130000_after_the_decision.sql` |
| Database tests | `supabase/tests/after_the_decision.test.sql` |
| The function | `supabase/functions/mail/index.ts` and `deno.json`; `mailHandler.ts`, `mailRepository.ts` and `textMail.ts` in `supabase/functions/_shared/`, each with a test |
| The tool | `src/editorial/HeldTextPage.tsx` with its test |
| Browser test | `cypress/e2e/contributor-after.cy.ts` |

## Files Changed

| Part | Files |
|---|---|
| The editors' pages | in `src/editorial/`, each with its test: `ArchiveSection.tsx`, `ArticleEditPage.tsx`, `ArticleListPage.tsx`, `DecisionDialog.tsx`, `InboxPage.tsx`, `PublishPanel.tsx`, `Records.tsx`, `SubmissionPanel.tsx` |
| The contributors' pages | in `src/editorial/`: `MyTextsPage.tsx` and `WriteTextPage.tsx` with their tests, `WritingParts.tsx` |
| Shared in the tool | in `src/editorial/`: `contributorModel.ts`, `model.ts`, `texts.ts`, `useRecordText.ts` |
| Calls from the tool | in `src/resources/`: `accessResource.ts` and `contributorResource.ts` with their tests, `editorialResource.test.ts` |
| Cleaning pictures | in `supabase/functions/_shared/`: `picturesHandler.ts` and `picturesRepository.ts` with their tests |
| Other tests | `src/test/editorialFactories.ts`, `cypress/support/editorialStub.ts`, `scripts/articles-stub-server.ts`, and in `supabase/tests/`: `contributorWriting.integration.test.ts`, `contributor_writing.test.sql`, `contributor_decisions.test.sql`, `contributor_pictures.test.sql` |
| Release, monitoring and instructions | `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`, `supabase/config.jsonc`, `supabase/README.md` |

Nothing was deleted. All 58 files are in `source-manifest.json`.

## Main Decisions

- **The database alone counts and chooses e-mails**, one call at a time: at most 20 in 24 hours, of which at most 10 about submitted texts, of which at most 3 about one contributor's texts.
- **The fourth e-mail about one person's submitted texts is left out, not delayed.** The text is in Inkommet as usual. When the 10 or the 20 are reached, e-mails wait instead.
- **Taking back or deleting a text gives no new room.** The row of an e-mail stays and counts, with only whose it was. An e-mail without an answer counts too, and so does one that is being sent.
- **The limits do not touch decisions about texts.** A contributor who has reached 3 still gets the e-mails about decisions.
- **The limit is always explained**, in both languages, on the page where a text is written and in Inkommet, with the product owner's wording.
- **An e-mail is put in the queue in the same step as the decision.** If that fails, nothing of the decision is saved.
- **A finished e-mail keeps no name, address or headline**, and its row is deleted after 30 days.
- **An action without an answer is looked up** before the person can try again.
- **Editors never see what a contributor writes** in a text that was taken down. `HeldTextPage` says who has it and what was decided.

## Tests and Results

GitHub, run 52944927428, commit `c45bed1`:

| Job | Result | Numbers |
|---|---|---|
| Database tests (pgTAP) | Passed | 953 pgTAP tests in 23 files, 73 of them in the new file; 66 tests of the whole chain in 3 files, 15 of them for this part |
| Lint, type check, unit tests, build | Passed | 1841 tests in 106 files, 96.34% of the lines |
| Core Web Vitals (Lighthouse, mobile) | Passed | Limits unchanged |
| End-to-end tests (Cypress) | Passed | 219 tests, 6 of them in the new file |
| Deploy | Skipped | Runs only on `main` |

On this computer, only this part's own tests:

| Check | Result |
|---|---|
| Unit and page tests of this part | 469 tests in 21 files passed |
| Cypress: `contributor-after`, `contributor-decisions`, `contributor-pictures` | 6 + 8 + 8 passed, in both languages, at 320 and 1280 pixels, with accessibility checks |
| `npm run lint` and the type check | Passed |

The limits are tested in the database: three for one person while another person's is sent, ten for all submitted texts while a decision is sent, all inside the 20, room again after 24 hours, ten rounds of submitting, taking back and deleting, and that the limits for the contact form, invitations and passwords are separate. A test of the whole chain repeats it for one person who submits over and over.

### Written but Not Run

- The checks of `mail` in the release and in the monitor run for the first time against the live site.
- No real e-mail has been sent. That one arrives within a few minutes, and that Resend's own limits are enough, is checked by the steps in `supabase/README.md`.

## Deviations from the Plan

- The function that says who has a text is called `editorial.held_state`, not `contributor_state`.
- `pictures_deleted` needed no change.
- "Publicera igen" is also shown after a time was cancelled.
- The heading in Mina texter, "Texter som är dina utkast igen", was not in the design. I chose it.
- For an archived text, the note about who has it shows only its first sentence.
- After taking down a text whose contributor has no access there is no such note, so the focus is not moved, as for Torgny's own articles today.
- An e-mail that is given up is recorded with time and code in its row, not in the function's log, since the database gives it up.
- No page shows the record that a contributor took a text out of the archive (NFR7.76). None shows such records today. The query in `supabase/README.md` includes it.
- The tests of the whole chain leave their test accounts and texts in CI's temporary database, as the earlier ones do.

## Known Problem in an Earlier Part

In run 52941482060 one test from the entry part failed: "sends 3 e-mails when 10 are asked for at once, and only the last link works". It has passed since, so it happens now and then. The likely cause, from reading the code, is that `public.access_sent` in `20261231100000_contributor_entry.sql` can lock against itself when two calls finish together. An older password link may then work until its hour is over. It is not changed here. A new migration that takes the lock `editorial.code_mails` in that function should solve it.

## Correction After Build and Test

This is Step 16. It changes only the database, one test file and the instructions. The sections above describe the earlier build.

**Why.** Build and Test found that NFR4.18 was not met: no e-mail may wait for more than three days. The job `mail-retry` gives up old e-mails once an hour, at minute 52, so an address could stay up to an hour longer.

**What changed**

| File | Change |
|---|---|
| `supabase/migrations/20261231130000_after_the_decision.sql` | `3 days` is now `71 hours` in `editorial.mail_is_due` and `editorial.retry_mail`, and a comment says why. The file has not been released, so it is changed in place |
| `supabase/tests/after_the_decision.test.sql` | One new test, so the file has 74 |
| `supabase/README.md` | Says 71 hours instead of three days for this queue |

The requirements and the designs still say three days. That is the promise, and 71 hours is how it is kept: an e-mail that is just too young at one run is given up at the next, before it is 72 hours old. The later migration does not repeat the time. The contact form has its own three days and is not changed.

**The test.** "NFR4.18: the hourly job gives up an e-mail that is 71 hours old and empties its address, name, headline and article address, and a younger one still waits". One e-mail is a second younger than 71 hours, and two are exactly 71 hours. With `3 days` in either function the test fails, since the two would still be due or still wait.

**Result.** GitHub, run 52975396432, commit `55d284d`, job "Database tests (pgTAP)": passed, with 1026 pgTAP tests in 24 files and 89 tests of the whole chain in 3 files. No other tests were run for this correction on this computer.

**What remains.** The time holds when the job runs every hour. If a run is missed or fails, an address stays until the next one that succeeds, and a run that starts some seconds late can pass 72 hours by as much.

`source-manifest.json` now lists only the three files of this correction, not the 58 files mentioned above.
