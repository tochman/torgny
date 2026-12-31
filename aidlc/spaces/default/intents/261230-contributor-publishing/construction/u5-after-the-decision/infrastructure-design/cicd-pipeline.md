# From Code to the Live Site: After the Decision (U5)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-03 are the findings from the review of the NFR design, in the order they stand there.

**This part is not released by itself.** It is pushed to the same draft pull request and reaches the live site with the other parts.

## While It Is Built

Only this part's own tests are run, as decided on 2026-12-31. The whole suite is run in Build and Test, after part 6.

| When | What is run |
|---|---|
| After each layer, on this computer | The test files of the files that were changed |
| When results from the database are needed | A push. Only the job for the database is waited for |
| Before the part is approved | The approved check: everything is pushed, and the job for the database is green |

## What Is Added to the Jobs

| Job | What is new |
|---|---|
| Lint, types, unit tests, build | Tests of the words in the e-mails, `mail`, the cleaning of a second storage, the calls and the pages |
| Cypress | A file for this part: taking down, cancelling, archiving, the page for a text that the contributor has, and the message in Mina texter. In both languages and at 320 px |
| Database tests | A pgTAP file for this part, with who may call each function. The files of earlier parts are changed where taking down, archiving and deleting were refused |

No test sends an e-mail. The network is replaced where `mail` would call Resend.

## The Test of the Whole Chain

It is added to `contributorWriting.integration.test.ts`, against the real local database. The code of `mail` is run in the test, with a stand-in for Resend.

1. A text is submitted, returned, submitted again and published. Each step gives the right e-mail in the contributor's language, and the personal fields are empty afterwards.
2. A published text is taken down. No public page, list, search or feed has it. The contributor's text is a draft with what readers saw, and the e-mail and the message are there.
3. An editor publishes it again without a change by the contributor. Another time the contributor saves first, and the editor is refused and cannot open it.
4. A time is cancelled, before it and at the moment when it passes.
5. A text is archived, restored, and archived again. The contributor's change takes it out of the archive. It is submitted again.
6. A permanent deletion, tried as an editor, as an administrator, and after the contributor has saved. A rare word is left only in the places that `security-design.md` names.
7. A newer decision is made while an earlier e-mail in the same run is being sent. The replaced one is not sent.
8. Two callers ask for e-mails at once, 20 times. No e-mail is sent twice, and no more than 20 are sent in a day.
9. Submitting, taking back and deleting over and over stops at the limit (ND R-01).
10. Resend fails, does not answer, and works again. The e-mail is sent once an hour later. After three days it is given up, also when `mail` is never called.
11. An editor's and a contributor's save, and a save and a taking down, at the same moment, 20 times. No deadlock, and nothing is lost.
12. A contributor deletes a text with a picture that an editor added. The cleaning deletes the file, and keeps it if it is used in any of the six places.
13. Each call in this part takes less than 1 second, and the list does with 1 000 articles.

## The Release

| Step | Addition |
|---|---|
| Deploy the functions | `mail`, by name |
| Check after the release | `mail` answers `status` with true or false |
| Check after the release | `mail_next` is refused without the server's key |

**Before the merge:** the named step about the daily number at Resend is done.

**Added to what the test person tries after the release:** check that the e-mails about returning and declining arrive, that Torgny's mailbox gets one for each submission, and that they are not among the junk mail. Publishing and taking down are not tried with the test person, since a text that has been public stays in the records. The statements that remove the test person also remove their rows in the queue.

## Going Back

The site first, then the functions, and the database stays. The instructions name all five migration files. If `mail` is taken back too, e-mails wait and are given up after three days, and the monitor of that version does not ask about them.

## Assumptions & Open Questions

None.
