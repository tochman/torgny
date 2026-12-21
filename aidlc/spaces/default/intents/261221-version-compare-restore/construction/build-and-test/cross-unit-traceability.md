# Cross-Unit Traceability: compare and restore article versions (US-0609)

**Verdict: pass.** All 22 requirements are built, and none is uncovered or handed off. This is about what is built; what is tested is in test-results.md. Every ID is owned by the stage-level Code Generation.

| ID | Built in |
|---|---|
| FR1.1 | supabase/migrations/20261225090000_article_versions.sql |
| FR1.2, FR2.3, FR2.4, FR2.6, FR3.2, FR3.5, FR4.1, NFR2 | src/editorial/VersionsDialog.tsx |
| FR1.3, NFR1 | supabase/tests/article_versions.test.sql |
| FR2.1, FR3.1 | src/editorial/ArticleEditPage.tsx |
| FR2.2, FR3.3, FR3.4 | src/editorial/versions.ts |
| FR2.5 | src/editorial/model.ts |
| FR3.6 | src/editorial/ArticleEditPage.test.tsx |
| FR5.1 | supabase/README.md |
| NFR3, NFR4 | cypress/e2e/editor.cy.ts |
| NFR5 | src/resources/editorialResource.test.ts |

Uncovered: none.
