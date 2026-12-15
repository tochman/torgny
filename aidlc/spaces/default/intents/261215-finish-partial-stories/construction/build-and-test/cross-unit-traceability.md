# Requirement coverage

**Verdict: pass.** Every requirement is built or has a reason why it does not apply. Coverage here means that a file builds or tests the requirement. Whether the tests have run is in `test-results.md`.

This work has no units. Everything was built in Code Generation.

| Requirement | File |
|---|---|
| FR1.1, FR1.4 | `src/components/ArticleView.test.tsx` |
| FR1.2 | `src/pages/HomePage.test.tsx` |
| FR1.3 | `src/components/components.test.tsx` |
| FR2.1, FR2.2 | `src/domain/article.test.ts` |
| FR2.3 | `src/pages/SectionPage.test.tsx` |
| FR3.1, FR3.5 | `cypress/e2e/section.cy.ts` |
| FR3.2, FR3.6, FR3.7, FR3.8 | `src/pages/SectionPage.test.tsx` |
| FR3.3 | `supabase/functions/_shared/articleHandler.test.ts` |
| FR3.4 | `supabase/tests/finish_partial_stories.test.sql` |
| FR4.1 | `supabase/tests/finish_partial_stories.test.sql` |
| FR4.2 | `src/pages/ContributorPage.test.tsx` |
| FR5.1, FR5.2, FR5.3, FR5.5 | `supabase/tests/finish_partial_stories.test.sql` |
| FR5.4 | `supabase/functions/_shared/articleHandler.test.ts` |
| FR6.1 | `docs/epics/EPIC-09-advertising-and-sponsorship.md` and six other epic files |
| FR6.2 | N/A: replaced by the later story lifecycle rule. Met criteria are ticked when the build is approved, not after a check of the live site |
| FR6.3 | `docs/FEATURES.md` and the seven stories: ✅ Done now, 🚀 Deployed after the release |
| NFR1 | `cypress/e2e/section.cy.ts` |
| NFR2 | `cypress/e2e/shell.cy.ts` |
| NFR3 | `supabase/migrations/20261215120000_finish_partial_stories.sql` |
| NFR4 | `supabase/tests/finish_partial_stories.test.sql` |
| NFR5 | `vitest.config.ts` |
| NFR6 | `lighthouserc.json` |

**Uncovered:** none.
