## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T14:47:19Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | supabase/migrations/20261231140000_leaving.sql > `editorial.held_state` (line 1130) and `editors_from` in `public.editorial_records` (line 1213); src/editorial/HeldTextPage.tsx > `later` (line 408) | Editors are told they will get a text that is in fact deleted. Take a contributor whose access is removed and who holds a returned (or taken back) text that was never accepted. The page for it, reached from the earlier texts in Inkommet, says "The text becomes the editors' on [day], as it was last accepted." On that day the night deletes it (`text_fate` answers `delete`; line 3 of the table in leaving.test.sql). An editor who trusts the page does nothing, and the text is gone for good. The database test asks about texts 7, 8, 11, 12 and 13 only, and the page test assumes every text that is not public was accepted, so both pass. | Give `editors_from` and the "becomes the editors'" sentence only to a text that has been accepted or public. For any other, say that it is deleted on that day unless access is given back, in both languages. Add a database test and a page test for a returned, never accepted text of a removed person. | Resolved (reviewer) |
| R-02 | Minor | supabase/tests/contributorWriting.integration.test.ts > "when somebody leaves"; supabase/migrations/20261231140000_leaving.sql > `access_accounts_to_delete` (line 886) | No test deletes the account of somebody who has uploaded pictures. The account that owns files (a published text keeps its pictures) is the ordinary case for a real contributor. Not verified here: whether the live Supabase Auth refuses such a deletion, which its documentation has warned about. If it does, the account stays and the monitor reports it late every day. The oldest 20 failures would also hold back all newer accounts. | In the whole-chain test, erase a person who has a picture in a published text, and check that the account is gone and the picture still shows. | Resolved (reviewer) |
| R-03 | Minor | src/domain/privacyPolicy.ts > "How long we keep what you write"; supabase/README.md > "Every month" | The policy promises slightly more than happens. (1) A text that was accepted, never public and then declined is kept for the full 12 months, not "30 days after your access has been removed if that is earlier" (`text_fate`, line 121). (2) The address in the e-mail queue can stay about an hour past "at most three days" (code-summary.md, Known Limits). (3) "We delete the e-mails in Torgny's mailbox after 12 months at the latest" depends on somebody remembering it every month; the README says nothing reminds you. | Before approving the policy, either adjust the wording of (1) and (2) or change the code. For (3), put a monthly reminder in a calendar with a named person. | Unresolved |
| R-04 | Minor | supabase/README.md > "People who leave", job table row `accounts-clean` | It says anybody can ask for `clean` but it works "at most once an hour". The code limits only the row in `cleaning_runs`; every call settles and deletes what is due (accessHandler.ts, `case 'clean'`; migration line 912). Nothing is deleted early, but whoever handles an incident would believe in a brake that does not exist. | Correct the sentence: every call does what is due, at most 20 accounts each time. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u6-leaving-and-personal-data/code-generation/unit-test-instructions.md > "Units and pages of this part" | The command, run as written on this computer (Node 22.14.0), runs no test at all: 19 "Failed to start forks worker" errors, because `undici` needs a function that this Node version lacks. With that one function stubbed through `NODE_OPTIONS`, the 19 files gave 476 of 476 passed. CI (newer Node 22) is green. | Update the local Node to the newest 22 before Build and Test, or say in the instructions which version is needed. | Resolved (reviewer) |
| R-06 | Minor | src/domain/privacyPolicy.ts > "How long we keep what you write", the points on declined and on other texts, both languages | A text that has been published and is later declined is never deleted automatically (`editorial.text_fate`). The point on declined texts still says every declined text is deleted after 12 months, while the next point says all published texts are kept. A writer with such a text gets two different answers. | Before approving the policy, add to the point on declined texts that it does not apply to a text that has been published, in both languages, and update the page test. | Resolved (reviewer) |
| R-07 | Minor | src/domain/privacyPolicy.ts > "How long we keep what you write", first point, both languages | "Drafts and texts that have been returned to you: until you delete them, or 30 days after your access has been removed" is not true for a returned or draft text that has been published, or was once accepted. After a removal, editors get it back in the last public or accepted version and only the later changes go (`editorial.text_fate`). A published one the writer cannot delete either. The third point says that all published texts are kept, so such a writer can read two answers. The sentence there about unsubmitted changes only partly explains it. | Before approving the policy, limit the first point to texts that have never been accepted or published, in both languages, and update the page test. Or accept the wording as it is. | New |

> R-03 Reviewer note: Parts 1 and 2 are fixed: the point about declined texts matches `editorial.text_fate`, and a waiting e-mail is given up at 71 hours by an hourly job. Part 3 remains: the promise to delete the e-mails in Torgny's mailbox within 12 months still depends on a person, and `supabase/README.md` > "Every month" says "Nothing reminds you of it". Put a monthly reminder in a calendar with a named person.

> R-05 Reviewer note: The instructions now say that Vitest needs Node 22.19 or later.

> R-06 Reviewer note: In both languages the point on declined texts now covers only texts that have never been published, which matches `text_fate`, and the page test checks it.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine sensor-traceability` | PASS, 0 findings | No gaps or orphans. |
| `npx vitest run src/pages/PrivacyPage.test.tsx src/architecture.test.ts` (Node 22.24.0) | 30 of 30 passed in 2 files | The new words and patterns pass. |
| `gh run view 52977452088` | success, `a3f6c3d` | Newest finished run. No database file changed in `764c524`. |
| `gh run view 52984542462` | in progress, `764c524` | No CI result for the reviewed commit yet. Check that it is green before the merge. |

### Summary

The Step 18 correction is right in Swedish and English and agrees with what the database does. What remains are two minor points for the person to weigh before approving the policy: the mailbox deletion that depends on memory (R-03), and a first point that is too broad for texts that have been accepted or published.
