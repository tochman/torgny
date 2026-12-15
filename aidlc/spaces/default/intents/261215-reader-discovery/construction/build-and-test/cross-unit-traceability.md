# Requirement coverage

**Verdict: one requirement is open, FR6.4.** It is the marking of stories as done and deployed. Done is in place since the build was approved; Deployed follows the release. Every other requirement is built.

Coverage here means that a file builds or tests the requirement. Whether the tests have run is in `test-results.md`. This work has no units. Everything was built in Code Generation.

| Requirement | File |
|---|---|
| FR1.1, FR1.2, FR1.3, FR1.4 | `supabase/functions/_shared/articleHandler.test.ts` |
| FR1.5 | `src/components/RelatedContent.test.tsx` |
| FR1.6 | `src/pages/ArticlePage.test.tsx` |
| FR2.1 | `src/app/App.test.tsx` |
| FR2.2, FR2.4, FR2.11 | `supabase/tests/reader_discovery.test.sql` |
| FR2.3, FR2.5, FR2.6, FR2.7, FR2.8, FR2.9, FR2.10 | `src/pages/SearchPage.test.tsx` |
| FR3.1, FR3.2, FR3.4, FR3.5 | `src/pages/AboutPage.test.tsx` |
| FR3.3 | `src/app/App.test.tsx` |
| FR4.1, FR4.2 | `src/pages/AboutPage.test.tsx` |
| FR4.3 | `.github/workflows/ci.yml` |
| FR5.1 | `src/app/App.test.tsx` |
| FR5.2 | `cypress/e2e/shell.cy.ts` |
| FR5.3 | `src/app/SiteHeader.tsx` |
| FR6.1 | `docs/epics/EPIC-05-discovery-and-personalization.md` |
| FR6.2 | `docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md` |
| FR6.3 | `docs/epics/EPIC-01-editorial-publishing.md` |
| FR6.4 | Open. ✅ Done is set in the stories and `docs/FEATURES.md`; 🚀 Deployed follows the release |
| NFR1, NFR2 | `cypress/e2e/search.cy.ts` |
| NFR3 | `.github/workflows/ci.yml` |
| NFR4 | `supabase/tests/reader_discovery.test.sql` |
| NFR5 | `src/resources/useArticle.test.tsx` |
| NFR6 | `supabase/migrations/20261215150000_reader_discovery.sql` |
| NFR7 | `.github/workflows/monitor.yml` |

**Uncovered:** FR6.4, until the release.
