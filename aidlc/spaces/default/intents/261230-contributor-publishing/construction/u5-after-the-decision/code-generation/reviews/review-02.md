## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T13:50:59Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | supabase/migrations/20261231130000_after_the_decision.sql > `editorial.mail_counts` (lines 123-131), `mail_next` (line 293), `mail_result` (line 321) | An e-mail that got no answer counts toward the limits because it may have arrived. The next attempt erases that: `mail_next` empties `failure`, and if the service then answers for example `http_429`, the row stops counting. The limits of 3, 10 and 20 can then be passed, although the plan says an e-mail without an answer counts. It takes two different faults at the mail service within a day, and a contributor cannot cause it. No test covers a retry after no answer that is then refused. | Either remember on the row that an attempt once got no answer and count it for its 24 hours, with a test, or accept this and say so in `supabase/README.md`. | Resolved (reviewer) |
| R-02 | Minor | supabase/migrations/20261231130000_after_the_decision.sql > `editorial.held_state`; src/editorial/HeldTextPage.tsx > title and `held.later` | If a contributor saves a change in a taken-down text and an editor removes their access afterwards, editors still see "Skribenten arbetar med texten" and "Du kan läsa och publicera den igen när den har skickats in". The person can no longer submit, so this never happens. The rule for removed access only covers removal before the text is taken down. | Decide what editors should see in this case, here or in the last part, which deals with removing people. | Resolved (reviewer) |
| R-03 | Minor | supabase/README.md > "After the release", steps 1 to 5 (line 346 onwards) | The live trial says not to publish the test text. The e-mails for published, new time and not published, the link to the public article, and taking down are therefore never tried on the live site before real contributors are invited. An administrator can now delete a text that has been public (archive, then delete for good), so the reason for leaving it out is weaker than before. | Add one publish, take down, archive and delete round to the live trial, or state that the product owner accepts leaving it untried. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u5-after-the-decision/code-generation/unit-test-instructions.md > Commands | I could not run this part's unit and page tests: Vitest needs Node 22.19 or later and this computer has 22.14.0, so all 20 files failed to start. `npm run lint` and `npx tsc -b` passed. The test results rest on GitHub run 52944927428, which I checked is for commit `c45bed1` and succeeded, with all jobs green and the deploy skipped. | Nothing to change in the code. Weigh the CI run as the evidence. | Resolved (reviewer) |

> R-01 Reviewer note: `20261231140000_leaving.sql` adds `outgoing_mail.unanswered_at`. `mail_next` keeps the earlier unanswered attempt there and `mail_counts` counts it for 24 hours. `leaving.test.sql` covers an unanswered attempt followed by a refusal, and the 24 hour end.

> R-02 Reviewer note: `held_state` in `20261231140000_leaving.sql` now answers `left` for a contributor-held text whose writer has been removed, before `returned` or `working`. `HeldTextPage.tsx` has its own title and text for `left`, so editors are no longer told that the person is working on it.

> R-03 Reviewer note: Steps 5 and 6 of "After the release" in `supabase/README.md` now publish, take down, publish again, take down and permanently delete a test text on the live site.

> R-04 Reviewer note: The unit command ran here with Node 22.24.0: 20 files and 473 tests passed.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine sensor-traceability --stage code-generation` | PASS, 0 findings | No gaps, orphans or invalid targets. |
| Unit command "Units and pages of this part" (Node 22.24.0) | PASS, 20 files, 473 tests | The correction changes no unit file; the part's units still pass. |
| GitHub run 52975396432, job "Database tests (pgTAP)", commit `55d284da0946f727a710ff7b4eb2af232da1ddfe` | success: `after_the_decision.test.sql` ok; 24 files, 1026 tests, PASS | Covers the changed migration and the new 71 hour test. The run as a whole was still in progress when checked (the Cypress job had not finished). |

### The Correction (Step 16)

- Both places that hold the time, `editorial.mail_is_due` and `editorial.retry_mail`, say 71 hours. The later migration redefines neither, so the change is in force.
- With the job running every hour, an e-mail too young at one run is given up at the next, before it is 72 hours old (apart from seconds of job start delay).
- The new test tries both sides of 71 hours, and checks that address, name, headline and article address are emptied.
- `supabase/README.md` and the code summary say why the number differs from the three days in the requirements.

### Summary

The correction is small, complete and tested, and it keeps the three day promise for this queue. All four earlier findings are fixed and there are no new ones.
