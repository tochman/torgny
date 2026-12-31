## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-31T07:14:50Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/editorial/AccessSection.tsx > changeProfile (line 52) and the dialog choice (line 176) | Once a person has a profile, the tool only offers to edit that profile. If an editor connects the wrong existing profile, for example another writer's, there is no way in the tool to exchange or remove it. The database allows an exchange until a first text is accepted (supabase/migrations/20261231110000_contributor_decisions.sql, editorial_connect_profile). If the text is published first, it appears under the wrong name. Editing the form instead would change the other writer's public profile. | Offer "choose another profile" while the person has no accepted text, or write in supabase/README.md how to correct it. | New |
| R-02 | Minor | supabase/migrations/20261231110000_contributor_decisions.sql > editorial.is_open (line 97), as used by public.commons_caller | commons_caller asks is_open, which now also answers yes for a contributor's text that waits. When an editor opens the picture search on such a text, its unpublished headline and introduction can be sent to the AI service that suggests search words (supabase/functions/_shared/commonsHandler.ts, around line 165). The NFR design says editors may use Commons pictures on these texts, but the terms for contributors (src/domain/contributorTerms.ts) do not mention any AI service. | Decide whether this is wanted. If it is, put it in the privacy policy and terms (U6). If not, make commons_caller use editorial.is_listed. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261230-contributor-publishing/construction/u3-decisions/code-generation/traceability.json > AC5.1.1, AC5.1.2 | AC5.1.2 is marked done with the migration as its target, not a test. For AC5.1.1, the test of the whole chain asserts the writer's name on the article (supabase/tests/contributorWriting.integration.test.ts, around line 860), but I found no assertion in this unit of the contributor label, the profile link in lists, or the language listing. No public page changed, so the risk is low. | Point both rows to the existing public-page tests that show this, or add one assertion on a published contributor text. | New |

### Summary

I found no way for a visitor, another contributor, a removed person or a former editor to call or read what they should not. A hidden profile, a comment, an unpublished text and an editor's name stay where the design puts them. The lock order is consistent along the paths I traced (submit, decide, take back, publish, connect a profile), and a repeated decision or take-back has one effect. The word exchanges in existing functions stop the migration if the words are missing.

Checked against GitHub run 52921242270 at c69075a: 98 unit test files with 95.97% of lines, 822 pgTAP tests passing, and the 3 files of the whole chain passing. The Cypress job, listed as unfinished in code-summary.md, has since passed. I ran no test suite myself. The new checks after a release in ci.yml and the manual try-out in supabase/README.md have not been run, as code-summary.md says.

Before release, outside this unit's code: TERMS_APPROVED, and taking down or cancelling a contributor's published or scheduled text (U5) is still refused.
