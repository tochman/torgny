# Requirement coverage

**Verdict: pass. All 53 requirements are covered.**

Coverage here means that a file builds or tests the requirement. Whether the tests have run is in `test-results.md`. This work has no units. Everything was built in Code Generation.

| Requirement | File |
|---|---|
| FR1.1, FR1.2, FR1.3, FR1.7, NFR5 | `src/editorial/session.test.tsx` |
| FR1.4, FR1.5, FR1.6, FR7.2, FR7.4, FR9.1, FR9.2, FR9.3, NFR1 | `supabase/tests/editor_tool.test.sql` |
| FR1.8 | `src/app/App.test.tsx` |
| FR2.1, FR2.2, FR2.3 | `src/editorial/ArticleListPage.test.tsx` |
| FR3.1, FR3.2, FR3.3, FR3.5, FR3.7, FR3.8 | `src/editorial/ArticleEditPage.test.tsx` |
| FR3.4 | `src/editorial/slug.test.ts` |
| FR3.6, NFR3, NFR4, NFR6 | `cypress/e2e/editor.cy.ts` |
| FR4.1 | `src/editorial/BodyField.test.tsx` |
| FR4.2 | `src/components/ArticleView.test.tsx` |
| FR4.3 | `src/domain/articleBody.test.ts` |
| FR5.1, FR5.2 | `src/editorial/imageFile.test.ts` |
| FR5.3, FR7.1 | `src/editorial/publishCheck.test.ts` |
| FR6.1, FR6.2 | `src/editorial/ArticlePreview.test.tsx` |
| FR7.3 | `src/editorial/stockholmTime.test.ts` |
| FR7.5, FR7.6, FR7.7, FR7.8, FR7.9 | `src/editorial/PublishPanel.test.tsx` |
| FR8.1, FR8.2, FR8.3 | `src/editorial/ContributorsPage.test.tsx` |
| FR10.1 | `docs/FEATURES.md` |
| FR10.2 | `docs/epics/EPIC-06-editorial-operations-and-moderation.md` |
| NFR2 | `src/architecture.test.ts` |
| NFR7 | `supabase/README.md` |
| NFR8 | `src/resources/editorialResource.test.ts` |
| NFR9 | `.github/workflows/monitor.yml` |

FR10.1 has one part left: US-0603 is marked 🚀 Deployed after the release.

**Uncovered:** none.
