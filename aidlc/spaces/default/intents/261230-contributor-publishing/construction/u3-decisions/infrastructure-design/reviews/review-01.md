## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T00:09:33Z
**Iteration:** 1
**Verdict Dictated:** no

Nothing was found that breaks the live site or today's tool while the database is new and the site is old. Existing profiles stay visible, and no live function changes its name or what it takes.

One thing should be fixed before code planning. When two people act at the same moment, the second would often be told "not found" and not what happened. The third finding from the last review is therefore not fully settled. The other points are small.

This was a review of documents and code. No tests were run.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/infrastructure-design/infrastructure-specification.md > Corrections to the NFR Design, ND R-03 | ND R-03 is not fully settled. The function that locks an article is to ask "do editors hold it?". In PostgreSQL, a call that waits for that lock while a return or take-back finishes then gets no article back. Today's publish and save answer `not_found` in that case (`20261219090000_perspective_drafts.sql`, `20261224090000_commons_images.sql`). The check before the lock does not help, since the other step was not finished then. So "return and publish" and "take back while publishing" would say "not found" instead of "Ditt beslut gäller inte". The same text also says every changing function answers `state_changed`, while taking down, archiving and deleting must answer `not_yet`. | Say that the shared function locks the article without asking any question, and that each function asks its own question after the lock. Or say that each function looks again when it gets nothing back. Say that `not_yet` comes first for taking down, archiving and deleting. Test a save and a publish that wait for a take-back and for a return. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/infrastructure-design/cicd-pipeline.md > The Test of the Whole Chain | The requirement asks for each pair of return, decline and publish at the same moment (NFR7.33). Decline is in none of the listed cases. No test is named that measures how fast a decision or a list answers (NFR7.30, NFR7.31), although the traceability file marks them as covered. | Add the pairs with decline. Say which test measures the two times, or say that they are looked at in the log after the release and change the requirement to match. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/infrastructure-design/infrastructure-specification.md > Corrections to the NFR Design, ND R-02 and ND R-04 | No test is named for an editor's own decision after a lost answer, which the last review asked for. None is named for the panels and buttons that are hidden for a contributor's text. The Cypress list has return, decline, take back, somebody was first and a profile. | Add a test for each in `cicd-pipeline.md`. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/infrastructure-design/infrastructure-specification.md > Corrections to the NFR Design, ND R-05 | The monitor's page check only looks for an empty page shell (status 200 and `id="root"` in `monitor.yml`). The profile page passes it also when the profile is hidden. Only the call to the function notices a rule that is too strict. The same claim is in `monitoring-design.md`. | Say that the function check is the one that notices. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/infrastructure-design/cicd-pipeline.md > The Release | The test person is removed with a script in `supabase/README.md`. It switches off the guard by its name, `articles_contributor_guard`, and then deletes. This part replaces that guard and adds refusals to delete. The design does not say that the script is updated, so it may fail on the live database after the release test. | Say that the script is updated in this part, and that a database test runs the same statements on a declined and on a returned text. | New |

### Summary

Ready to build from. Ask for one correction first: how a function that waited for the lock finds out what happened, so that the second person is told the truth.
