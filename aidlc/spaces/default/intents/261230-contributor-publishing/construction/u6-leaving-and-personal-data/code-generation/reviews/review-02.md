## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T13:59:15Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | supabase/migrations/20261231140000_leaving.sql > `editorial.held_state` (line 1130) and `editors_from` in `public.editorial_records` (line 1213); src/editorial/HeldTextPage.tsx > `later` (line 408) | Editors are told they will get a text that is in fact deleted. Take a contributor whose access is removed and who holds a returned (or taken back) text that was never accepted. The page for it, reached from the earlier texts in Inkommet, says "The text becomes the editors' on [day], as it was last accepted." On that day the night deletes it (`text_fate` answers `delete`; line 3 of the table in leaving.test.sql). An editor who trusts the page does nothing, and the text is gone for good. The database test asks about texts 7, 8, 11, 12 and 13 only, and the page test assumes every text that is not public was accepted, so both pass. | Give `editors_from` and the "becomes the editors'" sentence only to a text that has been accepted or public. For any other, say that it is deleted on that day unless access is given back, in both languages. Add a database test and a page test for a returned, never accepted text of a removed person. | Resolved (reviewer) |
| R-02 | Minor | supabase/tests/contributorWriting.integration.test.ts > "when somebody leaves"; supabase/migrations/20261231140000_leaving.sql > `access_accounts_to_delete` (line 886) | No test deletes the account of somebody who has uploaded pictures. The account that owns files (a published text keeps its pictures) is the ordinary case for a real contributor. Not verified here: whether the live Supabase Auth refuses such a deletion, which its documentation has warned about. If it does, the account stays and the monitor reports it late every day. The oldest 20 failures would also hold back all newer accounts. | In the whole-chain test, erase a person who has a picture in a published text, and check that the account is gone and the picture still shows. | Resolved (reviewer) |
| R-03 | Minor | src/domain/privacyPolicy.ts > "How long we keep what you write"; supabase/README.md > "Every month" | The policy promises slightly more than happens. (1) A text that was accepted, never public and then declined is kept for the full 12 months, not "30 days after your access has been removed if that is earlier" (`text_fate`, line 121). (2) The address in the e-mail queue can stay about an hour past "at most three days" (code-summary.md, Known Limits). (3) "We delete the e-mails in Torgny's mailbox after 12 months at the latest" depends on somebody remembering it every month; the README says nothing reminds you. | Before approving the policy, either adjust the wording of (1) and (2) or change the code. For (3), put a monthly reminder in a calendar with a named person. | Unresolved |
| R-04 | Minor | supabase/README.md > "People who leave", job table row `accounts-clean` | It says anybody can ask for `clean` but it works "at most once an hour". The code limits only the row in `cleaning_runs`; every call settles and deletes what is due (accessHandler.ts, `case 'clean'`; migration line 912). Nothing is deleted early, but whoever handles an incident would believe in a brake that does not exist. | Correct the sentence: every call does what is due, at most 20 accounts each time. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u6-leaving-and-personal-data/code-generation/unit-test-instructions.md > "Units and pages of this part" | The command, run as written on this computer (Node 22.14.0), runs no test at all: 19 "Failed to start forks worker" errors, because `undici` needs a function that this Node version lacks. With that one function stubbed through `NODE_OPTIONS`, the 19 files gave 476 of 476 passed. CI (newer Node 22) is green. | Update the local Node to the newest 22 before Build and Test, or say in the instructions which version is needed. | Unresolved |
| R-06 | Minor | src/domain/privacyPolicy.ts > "How long we keep what you write", the points on declined and on other texts, both languages | A text that has been published and is later declined is never deleted automatically (`editorial.text_fate`). The point on declined texts still says every declined text is deleted after 12 months, while the next point says all published texts are kept. A writer with such a text gets two different answers. | Before approving the policy, add to the point on declined texts that it does not apply to a text that has been published, in both languages, and update the page test. | New |

> R-01 Reviewer note: The held page now gets a date for "becomes the editors'" only when the text is really given to them. A never accepted text says it is deleted on that day unless access is given back, in both languages. `leaving.test.sql` and `HeldTextPage.test.tsx` check it.

> R-02 Reviewer note: A test now deletes the account of somebody whose picture is in an accepted text and checks that the picture still shows. It is part of the database job that passed on GitHub for `55d284d`.

> R-03 Reviewer note: (1) is fixed by this correction: the new sentence matches `editorial.text_fate` and the 12 months in `editorial.a_year_after`, in Swedish and English. (2) is fixed by `55d284d`: e-mails are given up at 71 hours by an hourly job. But "Known Limits" in `code-summary.md` still says an address can stay longer than three days. (3) remains: deleting old e-mails from the mailbox depends on memory, and `supabase/README.md` says nothing reminds you. Before approving the policy, set a monthly reminder for a named person.

> R-04 Reviewer note: `supabase/README.md` now says anybody can ask as often as they like, and at most 20 accounts are deleted each time.

> R-05 Reviewer note: With this computer's default Node 22.14.0, `PrivacyPage.test.tsx` still runs no test (`undici` fails to load). With Node 22.24.0 both commands pass. `unit-test-instructions.md` does not say which version is needed, and `package.json` allows 22.14.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| sensor-traceability | PASS, `findings_count` 0 | No gaps or orphans |
| Vitest, `PrivacyPage.test.tsx` and `architecture.test.ts` (Node 22.24.0) | PASS, 30 of 30 in 2 files | The correction's tests pass |
| Vitest, "Units and pages of this part" (Node 22.24.0) | PASS, 477 of 477 in 19 files | Nothing else in this part broke |
| Vitest, `PrivacyPage.test.tsx` (Node 22.14.0) | No tests ran, 1 error | See R-05 |
| GitHub run 52975396432, commit `55d284d` | success: lint and unit tests, database tests, Cypress, Lighthouse; deploy skipped | Database tests are green for the last commit that changed the database |
| GitHub run 52977452088, commit `a3f6c3d` | still running: lint, types, unit tests and build passed, Lighthouse passed; database tests and Cypress not finished | Check that it ends green before the merge |

### Summary

The corrected sentences say what the database does for a text that was accepted, never published and then declined. What is left is minor: one unclear case in the policy (published and later declined), the monthly mailbox cleaning, and the Node version in the test instructions.
