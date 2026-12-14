# Cross-Unit Traceability — final coverage gate

**Verdict: PASS.** All 24 requirement IDs are covered, and none are uncovered or handed off. This is zero-Unit work, so every ID is built in stage `code-generation`.

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | src/app/App.tsx |
| FR1.2 | yes | code-generation | src/components/ArticleView.tsx |
| FR1.3 | yes | code-generation | src/components/OriginLabel.tsx |
| FR1.4 | yes | code-generation | src/hooks/useDocumentMeta.ts |
| FR1.5 | yes | code-generation | src/components/ArticleView.test.tsx |
| FR1.6 | yes | code-generation | src/pages/NotFoundPage.tsx |
| FR2.1 | yes | code-generation | supabase/migrations/20261214130000_create_articles.sql |
| FR2.2 | yes | code-generation | supabase/seed.sql |
| FR2.3 | yes | code-generation | supabase/functions/_shared/articleHandler.ts |
| FR3.1 | yes | code-generation | vite.config.ts |
| FR3.2 | yes | code-generation | supabase/functions/articles/index.ts |
| FR3.3 | yes | code-generation | src/resources/articleResource.ts |
| FR3.4 | yes | code-generation | src/architecture.test.ts |
| FR4.1 | yes | code-generation | .github/workflows/ci.yml |
| FR4.2 | yes | code-generation | netlify.toml |
| FR4.3 | yes | code-generation | .github/workflows/ci.yml |
| FR4.4 | yes | code-generation | README.md |
| NFR1 | yes | code-generation | vitest.config.ts |
| NFR2 | yes | code-generation | cypress/e2e/article.cy.ts |
| NFR3 | yes | code-generation | src/styles/global.css |
| NFR4 | yes | code-generation | src/app/Layout.tsx |
| NFR5 | yes | code-generation | .env.example |
| NFR6 | yes | code-generation | tsconfig.app.json |
| NFR7 | yes | code-generation | src/components/StatusMessage.tsx |

Uncovered elements: none.

Note: FR2.1 and FR2.3 are also checked at the database level by `supabase/tests/articles.test.sql`, which has not run here (no Docker). Their behaviour is verified now by the edge-function handler tests, and the pgTAP tests run in CI.
