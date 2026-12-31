## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-30T22:05:41Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/infrastructure-design/infrastructure-specification.md > Corrections to the NFR Design, ND R-01 | Ending earlier sign-ins is not fully settled. It is built only if the account service is seen not to do it, and that is seen on the test service in CI, which need not behave like the live, shared one. If the function dies after the password is set and the person simply signs in with it (functional W4 says that works), the old sign-ins stay. The separate call is also not named: it has no function, no rights and no access tests. | Always end the sign-ins from the server, whatever CI shows. Name the database function (takes the account id, server only, with access tests). Say that a crash followed by an ordinary sign-in leaves old sign-ins alive, or close that gap. | New |
| R-02 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/infrastructure-design/monitoring-design.md > What to Do When It Fails (and cicd-pipeline.md > The Release) | The clean-up of the test person in `supabase/README.md` ("After the release", step 4) will stop working. The test person now has to accept the terms, and the new table of accepted versions points to the contributor, but the script does not delete those rows. The final delete fails, the whole script rolls back, and the test person keeps access. | Add the deletion of the test person's accepted versions (and any password links without a contributor id) to the script, and add accepting the terms and trying a forgotten password to the steps after the release. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/infrastructure-design/cicd-pipeline.md > Going Back | The way back in `supabase/README.md` says to revert the merge but keep one named migration file. After this part there are two, and a revert that keeps only the named one makes the release stop. | Update that line to keep every migration file of this work, and list it among the README changes. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/infrastructure-design/infrastructure-specification.md > Corrections to the NFR Design, ND R-01 | Because a link in use is no longer stopped by a newer e-mail, an older link can stay open (for example after a refused password releases it) and can still set the password after the newer one has been used. This goes against "only the newest works" (BR3.3) and "at most one open link". | Say that finishing a password link also stops the account's other open password links. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/infrastructure-design/infrastructure-specification.md > Corrections to the NFR Design, ND R-02 | The database error is avoided, but the earlier question of what the people are told is not answered. The editor's invitation shows "Inbjuden" for ever, and the person gets the sign-in e-mail and then a page without access. | Say what the editor and the person see, for example that the invitation is refused with a clear answer, or record it as accepted until removal gets a button in U6. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u2-getting-in/infrastructure-design/infrastructure-specification.md > Corrections to the NFR Design, ND R-05 | "The old site has no pages for contributors" is true only when this first release is taken back. After a later change of the terms, taking the site back leaves contributor pages that show an older version than the database, and they cannot accept or save. | Limit the statement to the first release, and add to the planned "The terms must be changed" lines what to do when such a release is taken back. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Sensors named by the stage | Not run | This review was limited to writing its own file. |
| Read-only comparison with ci.yml, monitor.yml, netlify.toml, the built migration, the functions, the link preview code and supabase/README.md | The release checks and the monitor check can be built as described | No tests were run, and no database, deploy or workflow was touched. |

### Summary

The pipeline, the monitor and the release order hold, ND R-03, R-04 and R-06 are settled, and the chain tests can be written. Before approving, weigh the remaining hole in ending old sign-ins and the test-person clean-up that will fail after this part.
