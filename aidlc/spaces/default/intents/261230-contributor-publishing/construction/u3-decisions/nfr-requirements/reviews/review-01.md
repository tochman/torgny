## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T00:01:00Z
**Iteration:** 1
**Verdict Dictated:** no

Most of the protection is sound and can be tested. The nine earlier findings are settled, with one exception and one clash.

The exception is the second editor who publishes: they are still not always told what was done. The clash is in the new database guard: as written, it forbids writes that connecting a profile and submitting again must make. A third gap is that a hidden profile on an ordinary article has no requirement, although one document says a guard stops it.

This was a review of documents and code. No tests were run.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/nfr-requirements/security-requirements.md > Who May Do What, NFR1.32 | The guard refuses any change of a contributor's article that editors do not hold. But connecting a profile must set the byline on such articles (BR4.5: "whoever holds them"). Submitting a returned or taken-back text again also writes into an article that the contributor holds (BR1.5). Built as written, "Write the profile" fails for anybody with a returned text. The guard it replaces also refuses deleting; NFR1.32 no longer says so. | List the writes the guard lets through on an article that editors do not hold: the byline set to the contributor's own profile, and the step that hands the article back to the editors with its new content. Say that deleting is still refused. Test each one, both allowed and refused. | New |
| R-02 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/nfr-requirements/observability-requirements.md > What Is Measured, "Published texts whose profile is hidden" | It says "the guard makes it impossible to publish without a visible time". No requirement defines such a guard: NFR1.32 checks only whose profile it is, and only on contributors' articles. The rule that an ordinary article cannot use a hidden profile (BR4.6, contract C7) has no requirement and no test. Today's save and publish functions accept any profile, so an ordinary article could name a hidden writer: readers would get a published article whose writer is missing. A test in CI also does not watch the live site. | Add a security requirement: saving, scheduling and publishing an article that is not the contributor's refuse a hidden profile, with a database test of each way. Either require a check in the database at publication (after the profile's time is set in the same step), or remove the sentence about the guard. | New |
| R-03 | Major | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/nfr-requirements/security-requirements.md > NFR1.30 and NFR1.31; scalability-requirements.md > NFR7.33 | FD R-05 is only partly settled. NFR1.31 gives "what happened" only when editors no longer hold the text. After another editor has published or set a time, editors still hold it. Today's publish function then answers "conflict" (after a set time) or a bare "state changed" (after publishing), and save answers "conflict". So the second editor is not told what was decided, which NFR7.33 and AC4.2.5 require. | Say what save, publish and set a time answer when another editor has already accepted the text the caller saw as waiting. For example, the page says it expects a waiting text, and the database answers "state changed" with who, what and when before it looks at the revision. Add publish against publish and publish against set a time to the test of NFR7.33. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/nfr-requirements/reliability-requirements.md > NFR7.41 | NFR7.41 protects only the open article. Setting the time a profile is visible also changes the profile's "last changed" time (a database trigger). An editor who has the profile form open while the text is published then gets a false conflict with no name. | Require that setting only the visible time does not change "last changed", or that the form's save ignores such a change. Add a database test. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/nfr-requirements/security-requirements.md > Profiles | No requirement says that all profiles existing at release stay visible, or that "Lägg till skribent" in the still-live tool gives a visible one. The new reading rule would otherwise empty the writer pages. This rule is only in BR4.2 and the contract. | Add a requirement and a database test: existing rows get a time, and a profile added without saying anything is visible at once. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/nfr-requirements/security-requirements.md > NFR2.4 | It lists "the feed" among the public answers. Torgny has no public feed of articles or profiles. The server function called `feed` only receives analyses. This part of the test cannot be written. | Remove "the feed", or name the public answer that is meant (for example the start page). | New |

### Earlier Findings of the Functional Design

| Finding | Settled? |
|---|---|
| FD R-01 (article page data) | Yes, NFR7.40 |
| FD R-02 (byline with the page open) | Yes, NFR1.34 and NFR7.41, but see the Critical finding |
| FD R-03 (locks) | Yes, NFR7.35 and NFR7.36 |
| FD R-04 (editors' pictures) | Yes, NFR7.42 and NFR7.43 |
| FD R-05 (order of checks) | Partly, see the second Major finding |
| FD R-06 (old guards) | Yes, NFR1.32 and NFR1.33, but see the Critical finding |
| FD R-07 (profile lists) | Yes, NFR7.45 and the assumption |
| FD R-08 (profile and unsent e-mail) | Yes, NFR7.44 |
| FD R-09 (decline words) | Yes, NFR6.5 |

### Summary

Not ready because of the guard: one short list of allowed writes fixes it. The hidden profile and the second publishing editor each need one added rule and a test.
