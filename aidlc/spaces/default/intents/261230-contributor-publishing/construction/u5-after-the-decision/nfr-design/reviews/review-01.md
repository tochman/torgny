## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T09:04:56Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u5-after-the-decision/nfr-design/security-design.md > NFR4.20 (with NFR9.8 and "The Queue") | The daily limit of 20 e-mails about texts is counted from the rows in the queue. When a contributor deletes a text, the design removes every one of its rows, also the ones already sent, so they stop counting. A contributor can submit a new text, take it back and delete it, over and over (the tool already allows this for a text that was never public). Each round sends one e-mail to Torgny's mailbox and then erases it from the count. The limit never stops it, and the day's e-mails at Resend, shared with Fulcrum and the contact form, can be used up. The functional design (BR2.8) keeps the sent rows and only empties the references to the text, so the two documents also disagree. | On deletion, remove only the e-mails that still wait. Keep sent and tried rows, with the personal fields and the references to the text and record emptied, until the usual clean-up. Alternatively count attempts somewhere a deletion does not touch. Add a test that submits, takes back and deletes repeatedly and still stops at 20. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u5-after-the-decision/nfr-design/security-design.md > NFR9.8 | The count is of attempts with "no failure recorded". The design does not say that the old failure code is cleared when an e-mail is taken for a new attempt. Built that way, a retry that is on its way is not counted, and the limit can be passed. An attempt that times out is also recorded as a failure and not counted, although the e-mail may have been delivered. | Say that taking an e-mail clears the earlier failure code (or counts it as under way whatever the code), and either count timed-out attempts or accept that in writing. Test the limit with retries in progress. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u5-after-the-decision/nfr-design/performance-design.md > NFR7.81, NFR7.84 | The requirement says taking down, cancelling, archiving and deleting answer within 1 second in 95 of 100 calls, and that the list is as fast as today. The design replaces this with one timed call of each and only the 1 second goal for the list. That is a sensible answer to the earlier review, but security-design.md says the differences from the requirements are listed under "What Is Changed Here", and these are not. | Add both changes to "What Is Changed Here", so that they are approved knowingly. | New |

### Summary

The design fits the existing database, functions and jobs, and the fourteen findings from the two earlier reviews are addressed (the Resend allowance as a named step before the merge). The one thing to fix before or during building is that deleting a text resets the daily e-mail limit. No validation tools are listed as run for this review, and nothing was executed; the design was checked against the existing code by reading it.
