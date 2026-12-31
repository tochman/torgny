## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-30T21:58:30Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/security-requirements.md > The Terms (NFR1.25 to NFR1.27) | Saving and submitting say which contributor the page was opened for (first slice NFR1.14), but accepting the terms does not: `contributor_accept_terms` takes only the version. If another person signs in in a second tab and the page misses it, the click accepts for that person, makes them active, may tie their account, and leaves a false proof that cannot be removed. | Require that accepting also sends who the page was opened for (the contributor, which an invited person with an own account also has from "who is this") and that the database refuses when somebody else is signed in, with a database test. Add the field to the contract. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/security-requirements.md > NFR1.18 | The link must check that the account still has the address the e-mail went to, but a link stores no address (entities.md AccessLink, and the built table says so). The check cannot be built from what is designed. | Say what is saved with the link, for example a fingerprint of the address, and include it in what is stored about a person. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/reliability-requirements.md > NFR7.24 and its assumption | Stopping the earlier link only after the new e-mail is sent breaks the design's "at most one open link for an account". If two requests run at once and each stops "the others" when sent, both links can end up dead. It also reads as if it covers invitations, where the built code stops the earlier link before sending. | Say that this applies to password links only, that a sent link stops only links made before it, and that there can be more than one open password link for a short time (or longer if the result is not recorded). | New |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/security-requirements.md > The Number of E-mails (NFR9.5) | The first slice requires at most 20 e-mails with a code a day (its NFR9.1) and this document says all of it still applies. With 10 password e-mails counted apart, the real ceiling is 30. | State that the first slice's limit of 20 now counts invitations only. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/security-requirements.md > NFR9.4 and NFR9.6 | Anybody can use up the limits: 3 requests stop one person from getting a new link for 24 hours, and requests for 4 addresses with access stop everybody, editors too. The page still says an e-mail is coming. | Decide whether this is accepted and write it down, with what an editor or contributor does then (write to Torgny, or an administrator sets the password). | New |
| R-06 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/security-requirements.md > NFR1.23, NFR3.5 and Assumptions | The design review asked for how Fulcrum makes accounts to be checked before access is given by a confirmed address. It is still an assumption put off to the release. If Fulcrum can make a confirmed account with a password somebody else chose, that person can accept the invitation. | Check it before building the tie between an existing account and an invitation, or have the product owner accept building first and make it an explicit condition of the release. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/tech-stack-decisions.md > Ending sign-ins; security-requirements.md > NFR1.21, NFR1.22 | If the account service does not end sign-ins itself, "`access` ends them" names no way to do it (the server cannot sign an account out by its id through the admin calls used today). The promise of "within an hour" also depends on the live sign-in lifetime, which is not on the list of settings to look up. | Name the fallback, for example the server signs in with the new password and signs out everywhere before using up the link. Add the sign-in lifetime to NFR3.5. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-requirements/performance-requirements.md > NFR7.17, NFR7.18 | "Within 1 second in 95 of 100 calls" is not checked by what is listed: one test shows only the order of answer and look-up, and one run of the whole chain cannot show a 95 percent figure. | Say how it is measured (for example from the times in the function log after the release) or state a single-call limit that the tests check. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Manual check of traceability.json against requirements.md and the requirement tables (sensors not run) | PASS | NFR1 to NFR9 are all covered and the listed sub-numbers exist. |
| Manual check of the design review's findings R-01 to R-10 | R-04 partly, others settled | R-01 NFR7.21, R-02 NFR1.16, R-03 NFR1.19 and NFR1.20, R-05 NFR1.21, R-06 NFR9.5, R-07 NFR1.24, R-08 NFR6.3, R-09 NFR7.23, R-10 NFR1.26. R-04: see the finding about how Fulcrum makes accounts. |
| Read-only comparison with the built migration, functions and config | Gaps | Behind the findings about the address on a link, the order of stopping links, the e-mail ceiling and ending sign-ins. No tests were run and no database was touched. |

### Summary

Whose password a link may change is now well pinned down and testable. The one gap to weigh is that accepting the terms is not bound to the person the page was opened for; the rest are small clarifications.
