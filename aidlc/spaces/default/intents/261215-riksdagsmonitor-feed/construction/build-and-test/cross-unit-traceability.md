# Requirement coverage

**Verdict: pass. All 45 requirements are covered.**

Coverage here means that a file builds or tests the requirement. Whether the tests have run is in `test-results.md`. This work has no units. Everything was built in Code Generation.

| Requirement | File |
|---|---|
| FR1.1, FR1.2, FR1.3, FR1.4, FR1.5, FR2.1, FR2.2, FR2.3, FR2.5, FR2.6, FR7.1, NFR2, NFR3, NFR4, NFR8 | `supabase/functions/_shared/feedHandler.test.ts` |
| FR2.4, FR3.2 | `supabase/functions/_shared/feedFormat.test.ts` |
| FR3.1, FR3.3, FR3.4, FR3.5, FR6.4, FR6.5, FR6.6, NFR1 | `supabase/tests/source_analyses.test.sql` |
| FR4.1, FR4.2, FR4.3, FR4.4, FR4.5, FR4.6 | `src/editorial/AnalysesPage.test.tsx` |
| FR5.1, FR5.2, FR5.3, FR5.4 | `src/editorial/AnalysisPage.test.tsx` |
| FR5.5 | `src/editorial/analysisText.test.ts` |
| FR6.1, FR6.2 | `src/editorial/AnalysisLinks.test.tsx` |
| FR6.3 | `src/editorial/ArticleListPage.test.tsx` |
| FR8.1, FR8.2 | `docs/epics/EPIC-07-political-intelligence-and-analysis.md` |
| NFR5 | `cypress/e2e/analyses.cy.ts` |
| NFR6 | `src/architecture.test.ts` |
| NFR7 | `supabase/migrations/20261217090000_source_analyses.sql` |
| NFR9 | `.github/workflows/monitor.yml` |

**Uncovered:** none. One part of US-0710 is not met: the feed does not list cited votes.
