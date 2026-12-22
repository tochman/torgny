# Developer Scan: connect translated versions (US-0103)

Focused scan of 2026-12-22 at commit `e5280733a62da5dca644b42b5fa91a1fb05a1f79`. Files were only read; no test, build or program of the project was run.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `supabase/migrations/`: `20261214130000_create_articles.sql`, `20261215090000_content_model.sql`, `20261216090000_editor_tool.sql`, `20261220090000_analysis_languages.sql`, `20261223090000_article_archive.sql`, `20261224090000_commons_images.sql`, `20261225090000_article_versions.sql`
  - `supabase/functions/articles/index.ts`, `supabase/functions/_shared/articleHandler.ts`
  - `supabase/tests/article_archive.test.sql`, `supabase/tests/article_versions.test.sql`
  - `src/domain/article.ts`, `src/components/ArticleView.tsx`, `src/components/RelatedContent.tsx`, `src/pages/ArticlePage.tsx`, `src/hooks/useDocumentMeta.ts`, `src/i18n/language.ts`, `src/preview/linkPreview.ts`, `src/preview/edge.ts`
  - `src/editorial/`: `ArticleEditPage.tsx`, `AnalysisLinks.tsx`, `ArticleFields.tsx`, `ArticleListPage.tsx`, `ArticlePreview.tsx`, `PublishPanel.tsx`, `ArchiveSection.tsx`, `VersionsDialog.tsx`, `versions.ts`, `model.ts`
  - `src/resources/editorialResource.ts`, `src/test/factories.ts`, `src/test/editorialFactories.ts`, `src/test/editorialRender.tsx`
  - `cypress/support/editorialStub.ts`, `cypress/support/inMemoryRepository.ts`, `cypress/support/commands.ts`, `cypress/e2e/article.cy.ts`
  - `docs/epics/EPIC-01-editorial-publishing.md`, `docs/FEATURES.md`
- **Skimmed only** (read in part or searched):
  - `supabase/migrations/20261218090000_analysis_review.sql`, `supabase/migrations/20261219090000_perspective_drafts.sql`: the functions named below
  - `supabase/tests/`: `editor_tool.test.sql` (first part), `analysis_languages.test.sql`, `feed.integration.test.ts`
  - `supabase/functions/_shared/articleHandler.test.ts`, `src/components/ArticleView.test.tsx`: the parts about language versions
  - `src/i18n/dictionaries.ts`, `src/editorial/texts.ts`, `cypress/fixtures/site.ts`, `cypress/e2e/editor.cy.ts`
  - `docs/epics/`: EPIC-02, EPIC-03, EPIC-05, EPIC-06, EPIC-07, EPIC-10, OPEN-QUESTIONS, README
  - `supabase/README.md`, `.github/workflows/ci.yml`, `netlify.toml`, `index.html`
- **Left out**: `node_modules/`, `dist/`, `coverage/`, `.git/`, `.netlify/`, lock files, and AI-DLC's own folders

### Packages Found

One npm package, `torgny` (TypeScript): the site, the editor tool and the link preview bundle. Four Deno functions in `supabase/functions/`. Nothing has changed here since the scan of 2026-12-21.

### Build System

- **Type**: npm with Vite; Supabase CLI for the database and functions
- **Config files**: see `technology-stack.md` in the store
- **Migrations**: `YYYYMMDDHHMMSS_snake_name.sql`, applied by `supabase db push` in the deploy (`ci.yml:190-194`)

### APIs Discovered

- Content API `articles`: `get` already returns `language_version`, today only for an external analysis (`articleHandler.ts:404-439`, `articles/index.ts:92-103`)
- Editor functions: twenty-five `editorial_*` (`editor_tool.test.sql:96-100`). `editorial_versions` is new. None knows about language versions.

### Frameworks & Libraries

Unchanged. No new package is needed for this story.

### Test Coverage

- **Test directories**: `src/**/*.test.ts(x)`, `supabase/functions/_shared/*.test.ts`, `supabase/tests/`, `cypress/`
- **Test frameworks**: Vitest, pgTAP, Cypress
- **Coverage config**: present, 80 % lines for `src/`
- **To reuse**
  - pgTAP: `pg_temp.become`, `article`, `id` and `revision` as in `article_archive.test.sql:26-70`; `pg_temp.call_all` in `editor_tool.test.sql:57-78` tries every new `editorial_*` by itself, but the count on line 98 must go up. pgTAP needs Docker, so it runs in CI on a pull request.
  - Vitest: `makeArticle`, `makeSummary`, `makeArticleRow` (`factories.ts`), `makeEditorialArticle`, `makeEditorialRow`, `makeListItem`, `makeArticleVersion` (`editorialFactories.ts`), `renderAsEditor`. The cases for the language link exist in `articleHandler.test.ts:372-424` and `ArticleView.test.tsx:176-198`.
  - Cypress: `SITE_WITH_BOTH_LANGUAGES` in `cypress/fixtures/site.ts`, the scenario in `article.cy.ts:118-143`, and `cy.stubEditorial()`, whose `editorial_link_analysis` (`editorialStub.ts:474-487`) is the model for a link that is stored at once

### Code Quality Indicators

- **Linting**: ESLint and strict TypeScript, both in CI
- **CI/CD**: `.github/workflows/ci.yml`, deploy on push to `main`
- **Documentation**: good; comments explain why

### Technical Debt Signals

- The only link between languages is a JSON key made for external analyses (`provenance->analysis->id`), not a relation in the database
- The lookup returns one version and not a list: `.neq('language')` with limit 1. It is enough for two languages.
- A new table or key to an article must be handled in `editorial_delete` (`20261223090000:479-485`), or be set to null or deleted by the key itself
- The Fulcrum project shares the database and its list of migrations (`ci.yml:169-189`)

## Handoff Summary

- **Intent-relevant finding**: Torgny's own articles have no relation between languages, and no translation status exists anywhere. Two language versions are two unrelated rows with their own `slug` (unique) and `language` (`20261214130000_create_articles.sql`). `paired_article_id` is for opposing views only. External analyses are joined by `editorial.articles.analysis_id` (one article per language, `20261218090000:75-77`) and by the public provenance. The reader's side is already built for that case and can be reused: `language_version` in the API, `LanguageVersion` in `src/domain/article.ts:122-127`, and `LanguageVersionLink` in `ArticleView.tsx:279-310`. A test says on purpose that two own articles are *not* joined when they build on the same analysis (`articleHandler.test.ts:412-419`).

- **What the link touches**

| Function or place | What it means for a link |
|---|---|
| `editorial_save`, `editorial_discard`, `editorial_publish`, kept versions | A link placed in `content_of` becomes a part of the text: it waits for publication, is undone by discard, is copied into kept versions and comes back with an old one. A link beside the text, as `article_analyses`, is not affected by any of them. |
| `editorial_versions`, "Lägg tillbaka" | Works in the form only (`versions.ts:148-175`). An old version can have another `language`, which would give a pair two articles in the same language. |
| `editorial_unpublish`, `editorial_archive` | Set the public row to draft. The reader's link disappears by itself, because it is looked up at each request among published rows. The relation should stay. |
| `editorial.refuse_archived_change` | Refuses every change of an archived working row except `paired_article_id` (`20261223090000:111-114`). A link stored in a column on both rows cannot be cut or changed while the other is archived, unless it gets the same exception. |
| `editorial_delete` | See the debt signal above |
| `editorial_list`, `editorial_get` | Return nothing about other languages. New fields are ignored by an older open tool. |
| `search_articles` | Returns ids and a total for each article (`20261218090000:1166-1257`). It runs with the reader's rights, so a key for grouping has to be readable by the public. Grouping must be done here, or total and paging become wrong. |
| `handleRelated`, `handleHome`, `handleList`, contributor counts | Treat the versions as separate articles. `handleRelated` skips the article and its pair only (`articleHandler.ts:489`), so a translation on the same topic or by the same contributor is offered as something else to read. |
| `useDocumentMeta.ts`, `linkPreview.ts` | Title, canonical and Open Graph for each version work already. There is no `hreflang` alternate and no `og:locale:alternate`. There is no feed and no sitemap for readers. |
| `ArticlePreview.tsx` | Does not pass a language version on, so the preview would lack it |

- **Risks / follow-up**
  - **Order of migrations**: the newest is `20261225090000_article_versions.sql`, dated after today. The next must sort after it: `20261226090000` in the pattern. Fulcrum's migrations are in the same list. Their dates cannot be seen here; if one is later than the new file, `db push` may refuse it (platform knowledge, not tested).
  - **The public can read every column** of a published row in `public.articles` (table-wide select for `anon`). A translation status or an id of an unpublished version put there is public.
  - **Wording**: `dictionaries.ts:96-98` forbids "translation" and "original" for external analyses, because Torgny does not know which came first (US-0705). Own articles need texts of their own.
  - **Release order**: migrations, then functions, then site. An older site must accept the answer, and an older function the new database.
  - **Neighbouring stories**: US-0606 (approval tied to the exact text that was reviewed), US-0503 (original and translation told apart in lists), US-0203 and US-0204 (translations by contributors and AI), US-0104 (never replace the requested version) build on this relation.
  - **Open for the product owner**: which article is the original and whether one must be named; what each status means and who may set "author-approved" while contributors have no accounts; whether readers see the status; whether a status falls when the text or the original changes (open in `EPIC-01:212`, and US-0606); how search shows two versions; whether a link takes effect at once or at publication; whether external analyses and AI-written pieces can be linked by hand.
