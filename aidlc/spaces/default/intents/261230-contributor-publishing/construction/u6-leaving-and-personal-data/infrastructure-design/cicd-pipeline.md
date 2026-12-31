# From Code to the Live Site: Leaving and Personal Data (U6)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-08 are the findings from the review of the NFR design, and "Corrections" means those in `infrastructure-specification.md`.

**This is the last part.** It is pushed to the same draft pull request. After it comes Build and Test, where the whole suite is run. Nothing is merged before the product owner says so.

## While It Is Built

Only this part's own tests are run, as decided on 2026-12-31.

| When | What is run |
|---|---|
| After each layer, on this computer | The test files of the files that were changed |
| When results from the database are needed | A push. Only the job for the database is waited for |
| Before the part is approved | The approved check: everything is pushed, and the job for the database is green |

## What Is Added to the Jobs

| Job | What is new |
|---|---|
| Lint, types, unit tests, build | Tests of the two new actions in `access`, the calls, the dialogs, the pages and the policy with its times |
| Cypress | A file for this part: removing, giving back, an invitation to a removed person, a declined text, deleting for good, a contributor who loses access while writing, and the policy. In both languages and at 320 px |
| Database tests | A pgTAP file for this part, with who may call each function, tables that look like Fulcrum's, and the table "A text when its writer loses access" line by line |

No test sends an e-mail or calls the real sign-in service from outside CI.

## The Test of the Whole Chain

It is added to `contributorWriting.integration.test.ts`, against the real local database, with the code of `access` run in the test.

1. A contributor with one text in each state loses access while signed in. The question had the right numbers. The next call is refused, also for pictures and links.
2. Access is given back within 30 days. All texts are there.
3. 31 days pass. The nightly procedure runs. Unpublished texts and their pictures are gone, and editors have those that were public. Nothing that readers see has changed.
4. 12 months pass. The person is erased, and a rare word in the name, the address and the comments is in no table. The account is gone from the sign-in service.
5. The same address is invited again, and gets the old profile. The old articles are corrected, taken down and published again (NFR7.94).
6. An account that is used in tables that look like Fulcrum's is kept, and so is one that an editor had. Without the tables, nothing is deleted and the answer is uncertain.
7. An invitation that nobody used for 12 months is erased, with the account that an interrupted try had made.
8. Access is given back, no invitation is sent, and the night runs. Nothing is deleted (ND R-01).
9. An account moves to a new person with the same address, who is later erased too. The account is then deleted (ND R-04).
10. One deletion in the middle fails. The rest are done, the monitor's question says late after 26 hours, and the next night succeeds.
11. A text is saved while a night with 100 deletions runs. No save takes more than 1 second.
12. A removal at the same moment as a submission, a save, accepting the terms, using a link, an invitation and another removal, 20 times each. No deadlock, and no text waits for a person without access.
13. Several links for a password are sent at the same moment, 20 times. Only the last one works.
14. An administrator deletes a text that has been public, in each state. An editor is refused.

## The Release

| Step | Addition |
|---|---|
| Before anything is changed | The policy must be approved, as the terms must |
| Check after the release | `access` answers `status` with two times true or false |
| Check after the release | The functions that delete are refused without the server's key |

**Before the merge** the list in `supabase/README.md` has four things for a person: approve the terms, approve the policy, look up Resend's daily number, and look at the room in the storage. The day in the terms and in the policy is set to the day of the release.

**What the test person tries after the release** gets the missing steps:

1. Publish a text, take it down, let the test person change it, and publish it again. Check the e-mails.
2. An administrator deletes that text with "Radera permanent", in the tool.
3. Remove the test person's access while they are signed in. Check that the next thing they do is refused. Give it back, and remove it again.
4. Ask the database what the night would delete, with the question in the instructions, and check that it is only the test person's.

The statements that remove the test person stay, since the tool deletes nothing at once. They now also remove the profile if it became public with the test, and then only if no article uses it.

## Going Back

The site first, then the functions, and the database stays. The instructions name all six migration files. The nights go on. If they should not, one statement stops the three jobs. A deleted text or person can be found only in a backup.

## Assumptions & Open Questions

None.
