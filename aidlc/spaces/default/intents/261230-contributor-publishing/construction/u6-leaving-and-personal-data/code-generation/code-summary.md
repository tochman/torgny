# Code Summary: Leaving and Personal Data (U6)

An editor can remove a contributor's access and give it back. Every night, texts, people and accounts that are no longer needed are deleted for good. An administrator can delete a text that has been public. The privacy policy (version 3) says what is kept and for how long, and the instructions say how requests about personal data are answered.

- Branch: `us-0201-contributor-publishing`, last commit `b2d8743`
- Draft pull request: https://github.com/tochman/torgny/pull/44

**The full test suite was not run on this computer. It is left to Build and Test**, as the product owner decided. GitHub runs it on every push.

**`PRIVACY_APPROVED` and `TERMS_APPROVED` are `false`.** The release stops until the product owner has approved both.

## Files Created

| Part | Files |
|---|---|
| Database | `supabase/migrations/20261231140000_leaving.sql` |
| Database tests | `supabase/tests/leaving.test.sql` |
| The tool | in `src/editorial/`, each with a test: `RemoveAccessDialog.tsx`, `DeleteForGood.tsx`, `DeclinedTextPage.tsx` |
| Browser test | `cypress/e2e/contributor-leaving.cy.ts` |

## Files Changed

| Part | Files |
|---|---|
| The function `access` | `accessHandler.ts` and `accessRepository.ts` in `supabase/functions/_shared/`, with their tests |
| The tool | in `src/editorial/`: `AccessSection.tsx`, `ArchiveSection.tsx`, `ArticleEditPage.tsx`, `HeldTextPage.tsx`, `InviteDialog.tsx`, `PublishPanel.tsx`, `SubmissionPanel.tsx`, `WritingParts.tsx`, `contributorModel.ts`, `model.ts`, `texts.ts`, `useRecordText.ts`, and tests |
| Calls from the tool | `accessResource.ts` and `editorialResource.ts` in `src/resources/`, with their tests |
| The policy | `src/domain/privacyPolicy.ts`, `src/domain/contributorTerms.ts`, `src/pages/PrivacyPage.tsx` with its test, `src/app/App.tsx` with its test, `src/architecture.test.ts` |
| Other tests | `src/test/editorialFactories.ts`, `cypress/e2e/privacy.cy.ts`, `cypress/support/editorialStub.ts`, and in `supabase/tests/`: `contributorWriting.integration.test.ts`, `after_the_decision.test.sql`, `contributor_decisions.test.sql`, `contributor_pictures.test.sql`, `contributor_writing.test.sql`, `editor_tool.test.sql` |
| Release, monitoring and instructions | `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`, `supabase/README.md` |

No file was deleted. All 58 files are in `source-manifest.json`.

## Main Decisions

- **One function, `editorial.text_fate`, decides what happens to a text.** The question before a removal, the night and the monitor all use it, so they cannot disagree.
- **Everything is judged again, under a lock, just before it is deleted.** Access that was given back in the same moment wins, or the deletion does. Never both.
- **Each text and person is deleted in a step of its own.** One that fails is logged with id and code, and the rest go on.
- **Fulcrum's tables are only read, and only in `editorial.account_use`.** If anything there is missing or different, the answer is `uncertain`, and no account is deleted.
- **An account is asked about twice**, the second time directly before it is deleted.
- **The policy is loaded only on its own page.** It grew by about 6.5 kB; the limit is 10 kB.
- **The statements in the instructions are run by a test**, read from `supabase/README.md`, so they are known to work.

## Tests and Results

GitHub, run 52962726070, commit `b2d8743`:

| Job | Result | Numbers |
|---|---|---|
| Database tests (pgTAP) | Passed | 1025 pgTAP tests in 24 files, 72 of them in the new file; 88 tests of the whole chain in 3 files |

GitHub, run 52960356727, commit `6bff014`. After it, only two files with database tests were changed:

| Job | Result | Numbers |
|---|---|---|
| Lint, type check, unit tests, build | Passed | 1911 tests in 109 files, 96.33% of the lines |
| End-to-end tests (Cypress) | Passed | 225 tests, 6 of them in the new file |
| Core Web Vitals (Lighthouse, mobile) | Passed | Limits unchanged |
| Deploy | Skipped | Runs only on `main` |

Times in the database job of `b2d8743`:

| What | Time | Limit |
|---|---|---|
| The question before a removal, for 100 texts of which 20 wait | 59 ms | 1 second |
| Removing access, giving it back | 14 ms each | 1 second |
| The list of more than 100 people | 8 ms | 1 second |
| The slowest of 36 saves while two nights ran | 24 ms | 1 second |
| Two nights at once with 100 texts | 163 ms | 1 minute |
| A night with 20 people | 61 ms | 1 minute |

On this computer, only this part's own tests:

| Check | Result |
|---|---|
| Vitest, the 19 files in the instructions and 3 more of this part | 576 tests in 22 files passed |
| Cypress, 4 files | 24 of 24 passed |
| Types, lint | No errors |

Two earlier runs failed in the tests of the whole chain, and the cause was each time in the tests, not in the code:

- Run 52958780493 had 4 failures: a picture without a type, a wrong step for a published text, a wrong start for the 12 months, and a profile that was not given back between rounds.
- Run 52961784046 had 1 failure that came only sometimes. One test takes the accepted terms away, and the next one took over whatever its last round ended with. Every round now starts with accepted terms.

**After the review**, commit `8d53ece`, run 52965224214:

- The page for a text whose writer has lost access said that editors get it, also when it was never accepted and is deleted. It now says that it is deleted, and when (`deleted_on` in `public.editorial_records`). There are tests in the database and of the page.
- A new test of the whole chain deletes the account of somebody whose picture is in a published text. The account goes, and the picture is still shown.
- The instructions no longer say that the cleaning of accounts works at most once an hour.
- Left for the product owner: three places where the policy promises slightly more than happens (review, the third finding).

## Correction After Build and Test

Step 17, 2026-12-31, commit `a3f6c3d`. `source-manifest.json` now lists only the two files of this correction, not the 58 above.

**Why:** NFR4.31 says that the policy promises the times that the database keeps. The policy said that a declined text is deleted 30 days after a removal if that is earlier, and that accepted texts are never deleted automatically. Neither was right for a text that was accepted, never published and then declined: the database always keeps it for 12 months after the decision.

**What changed:**

- `src/domain/privacyPolicy.ts`: two points, in Swedish and English, with the words approved in the plan. The version is still 3, and `PRIVACY_APPROVED` is still `false`.
- `src/pages/PrivacyPage.test.tsx`: the new words, and a check that the time in the new sentence is the one in `editorial.a_year_after`, in both languages. The check was tried against the old text and against another time, and refused both.

The database was not changed.

| Check on this computer | Result |
|---|---|
| Vitest, `PrivacyPage.test.tsx` and `architecture.test.ts` | 30 tests in 2 files passed |
| Lint, types | No errors |
| Build | Passed |
| Cypress, `privacy.cy.ts` | 5 of 5 passed |

The whole suite was not run here, and GitHub's result for this commit was not waited for.

### Declined Texts That Have Been Published (R-06)

Step 18, 2026-12-31, commit `764c524`. It changes the same two files, which are the ones in `source-manifest.json`.

**Why:** the last review found that the policy's point about declined texts did not leave out texts that have been published. The database never deletes such a text by itself, also when it is declined later.

**What changed:**

- `src/domain/privacyPolicy.ts`: the point now says "Texter som vi har tackat nej till och som aldrig har varit publicerade", and the same in English, with the words approved in the plan. Its last sentence is shorter, since the limit now stands first. The version is still 3, and `PRIVACY_APPROVED` is still `false`.
- `src/pages/PrivacyPage.test.tsx`: the new words, and checks in both languages that the point is limited to texts that have never been published, and that the time in its last sentence is the one in `editorial.a_year_after`. The patterns were tried against the old words and against another time, and refused both.
- "Known Limits" below is corrected about the e-mail queue (R-03).

The database was not changed.

| Check on this computer | Result |
|---|---|
| Vitest, `PrivacyPage.test.tsx` and `architecture.test.ts` | 30 tests in 2 files passed |
| Lint, types | No errors |
| Build | Passed |
| Cypress, `privacy.cy.ts` | 5 of 5 passed |

The whole suite was not run here, and GitHub's result for this commit was not waited for.

## Not Run

- **Database tests on this computer:** there is no Docker. They ran on GitHub.
- **Anything against the live project, Fulcrum's real tables, or real e-mails.** The names `fulcrum.readers.user_id` and `fulcrum.invitations.email` must be compared by hand before the merge. If they are wrong, no account is deleted and the monitor says so.
- **The new steps in `ci.yml` and `monitor.yml`** run only on `main`. Their shell code and YAML were checked, and the approval step was seen to stop the release.
- **The trial on the live site** is done by a person after the release, as `supabase/README.md` says.

## Deviations from the Plan

| What | Why |
|---|---|
| `text_fate` has one parameter more, and there are more small helper functions than the plan lists (`due` among them) | The same rule is used at different times, by the question, the night and the monitor |
| For a known address, the database answers `must_be_invited` instead of "terms accepted" | It is what the page needs to choose its words |
| The question also answers `to_keep`, and the records of a text answer `has_access` | Needed for the words on the pages |
| A contributor's text that is published answers `state_changed` when somebody tries to delete it | The page offers no button for it, so it can only happen when the text has changed meanwhile |
| The portrait of a deleted profile is put on the list of pictures to delete with the profile's id | The list has only a column for an article's id, and no column was added |
| NFR7.108 has no test of its own | Nothing of contributor publishing is live, so no old page can meet the new answers |

## Known Limits

- An e-mail that waits is given up when it is 71 hours old, by a job that runs every hour (since commit `55d284d`). Its address is therefore gone within the three days in the policy, and stays longer only if that job stops running.
- When an administrator deletes a text, its headline and address stay in `editorial.article_removals` and `deleted_slugs`, as for every article.
- A text that was taken back by a removal is not in the list of earlier texts in Inkommet.
- The monitor sees that the policy's page is there, not which version it is. A person looks after the release.
- The day of the release must be set by hand in the terms and the policy. Both say 31 December 2026 now.
- A new table in Fulcrum that uses accounts would not be noticed. The instructions say when to look.
