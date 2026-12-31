## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T10:15:36Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | supabase/migrations/20261231130000_after_the_decision.sql > `editorial.mail_counts` (lines 123-131), `mail_next` (line 293), `mail_result` (line 321) | An e-mail that got no answer counts toward the limits because it may have arrived. The next attempt erases that: `mail_next` empties `failure`, and if the service then answers for example `http_429`, the row stops counting. The limits of 3, 10 and 20 can then be passed, although the plan says an e-mail without an answer counts. It takes two different faults at the mail service within a day, and a contributor cannot cause it. No test covers a retry after no answer that is then refused. | Either remember on the row that an attempt once got no answer and count it for its 24 hours, with a test, or accept this and say so in `supabase/README.md`. | New |
| R-02 | Minor | supabase/migrations/20261231130000_after_the_decision.sql > `editorial.held_state`; src/editorial/HeldTextPage.tsx > title and `held.later` | If a contributor saves a change in a taken-down text and an editor removes their access afterwards, editors still see "Skribenten arbetar med texten" and "Du kan läsa och publicera den igen när den har skickats in". The person can no longer submit, so this never happens. The rule for removed access only covers removal before the text is taken down. | Decide what editors should see in this case, here or in the last part, which deals with removing people. | New |
| R-03 | Minor | supabase/README.md > "After the release", steps 1 to 5 (line 346 onwards) | The live trial says not to publish the test text. The e-mails for published, new time and not published, the link to the public article, and taking down are therefore never tried on the live site before real contributors are invited. An administrator can now delete a text that has been public (archive, then delete for good), so the reason for leaving it out is weaker than before. | Add one publish, take down, archive and delete round to the live trial, or state that the product owner accepts leaving it untried. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u5-after-the-decision/code-generation/unit-test-instructions.md > Commands | I could not run this part's unit and page tests: Vitest needs Node 22.19 or later and this computer has 22.14.0, so all 20 files failed to start. `npm run lint` and `npx tsc -b` passed. The test results rest on GitHub run 52944927428, which I checked is for commit `c45bed1` and succeeded, with all jobs green and the deploy skipped. | Nothing to change in the code. Weigh the CI run as the evidence. | New |

### Summary

I found nothing that should stop approval. The new database functions are limited to the right callers. A decision and its e-mail are saved together, the three limits are counted under one lock, a contributor cannot get round them, and editors get nothing of a text once its contributor has saved a change. The nightly cleaning checks again that a picture is unused before deleting it. I saw no problem for the version that is live during the release. The Swedish and English words for the limits match the plan.

Two things to keep in mind before the merge, both already written down by the builder. Somebody has to look up Resend's daily and monthly limits, which Torgny shares with Fulcrum. `code-summary.md` also reports a likely locking fault in an earlier part (`public.access_sent`), where an old password link can keep working for up to an hour; it is not fixed here and needs an owner.
