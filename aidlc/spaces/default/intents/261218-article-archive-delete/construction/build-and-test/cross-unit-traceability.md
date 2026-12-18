# Cross-Unit Traceability: archive, restore and permanent delete (US-0612)

**Verdict: PASS.** All 28 requirements are built. This is zero-Unit work, so everything was built in the stage-level Code Generation.

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR1.2 | yes | code-generation | src/editorial/PublishPanel.tsx |
| FR1.3 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR1.4 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR1.5 | yes | code-generation | src/editorial/Dialog.tsx |
| FR2.1 | yes | code-generation | src/editorial/ArticleListPage.tsx |
| FR2.2 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR2.3 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR2.4 | yes | code-generation | src/editorial/ArticleEditPage.tsx |
| FR3.1 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR3.2 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR3.3 | yes | code-generation | src/editorial/ArticleEditPage.tsx |
| FR4.1 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR4.2 | yes | code-generation | src/editorial/ArticleEditPage.tsx |
| FR4.3 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR4.4 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR4.5 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR4.6 | yes | code-generation | src/resources/editorialResource.ts |
| FR4.7 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR4.8 | yes | code-generation | src/editorial/ArticleEditPage.tsx |
| FR5.1 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR5.2 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| FR5.3 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| NFR1 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| NFR2 | yes | code-generation | src/resources/editorialResource.ts |
| NFR3 | yes | code-generation | supabase/migrations/20261223090000_article_archive.sql |
| NFR4 | yes | code-generation | src/editorial/model.ts |
| NFR5 | yes | code-generation | src/editorial/texts.ts |

**Uncovered:** none. No requirement is handed off.

**Note:** the database requirements are built and tested in `supabase/tests/article_archive.test.sql`, and those tests pass in CI on pull request #27 (target T5 in `build-and-test-summary.md`).
