## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-30T22:00:01Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-design/security-design.md > A Forgotten Password (NFR1.19 to NFR1.21); reliability-design.md > NFR7.24, NFR7.25 | A password can be changed without the old sign-ins being ended. `access_sent` for a newer link may stop an older link that is reserved and in use, after `access` has set the password; `access_finish` then answers `invalid`, so the page says the link does not work and the fallback that removes sign-ins never runs. The same happens if the call stops between the two steps and the person simply signs in with the new password, which functional W4 says works. | Say that a reserved link is not stopped by `access_sent` (or that the call holding it can still finish), and that the sign-ins are removed whenever the password has been set, for example in its own step right after `setPassword` and before `access_finish`. Say what remains if the call dies right after `setPassword`, and have `access_finish` also stop the account's older password links. Reword NFR1.20 so that removing sign-ins does not contradict "writes only to links". | New |
| R-02 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-design/security-design.md > Who an Account Belongs To | An account that stays tied to a removed contributor can match rule 2 for a new invitation (the person changed address and is invited again). Accepting then tries to tie one account to a second contributor, which the table refuses with a plain database error. | Say that an account tied to any contributor, removed ones included, never goes on to rule 2, and what the person and the editor are then told. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-design/security-design.md > A Forgotten Password, table of server functions (NFR4.6) | NFR4.6 wants the contributor's or editor's id in the log when an e-mail is made, but `access_forgot` answers only `send`, address and language, so `access` has no id to write. | Let `access_forgot` also answer the id with `send`, and only then. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-design/reliability-design.md > Solutions NFR7.26 | The page is to show where to write "if they still differ after that", but after a reload nothing tells the page that it has already reloaded. | Either keep a mark in the tab (session storage) or always show where to write together with "Ladda sidan igen". | New |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-design/reliability-design.md > Going Back | Marking the only version as not needed contradicts "the first version must be accepted" in the functional design, and a person invited but not yet accepted would then be shown no terms, never become active and be refused everywhere. Point 2 also says there is no earlier site for contributors. | Say how the database lets saving through after a rollback without stranding invited people (and that this only matters after a later release), or drop the step. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/nfr-design/traceability.json > upstream_ids and coverage | NFR4.9 and NFR7.27 to NFR7.29 are in the quality requirements and solved in the design documents, but are missing from the traceability file. | Add the four IDs with their solutions. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Manual check of traceability.json against the requirement tables (sensors not run) | Gaps | NFR4.9 and NFR7.27 to NFR7.29 are missing. |
| Read-only comparison with the built migration, functions and pages | Gaps | Behind the findings on stopping a reserved link and on the second contributor for one account. No tests were run and no database was touched. |

### Summary

A developer can build from this: tying accounts, the limits and the terms gate fit the built code. The one gap to weigh is that a forgotten-password reset can change the password and leave the old sign-ins alive.
