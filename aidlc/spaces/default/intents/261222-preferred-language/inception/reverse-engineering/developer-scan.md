## Developer Code Scan Results

Focused scan for US-0104 (read content in a preferred language), at commit 0f77aea346322fa8dbd6f9f70d569990478052dd. It reports what exists and proposes nothing. Files were read only; no test, build or program was run, and the live site and database were not looked at.

### Scan Coverage
- **Analyzed deeply**:
  - src/i18n/language.ts
  - src/i18n/LanguageProvider.tsx
  - src/i18n/language.test.tsx
  - src/app/App.tsx
  - src/app/App.test.tsx
  - src/app/Layout.tsx
  - src/app/LanguageSwitch.tsx
  - src/app/SiteHeader.tsx
  - src/app/SiteFooter.tsx
  - src/app/SiteMenu.tsx
  - src/app/navigation.ts
  - src/main.tsx
  - src/domain/article.ts
  - src/resources/articleResource.ts
  - src/resources/useArticle.ts
  - src/resources/useArticle.test.tsx
  - src/hooks/useArticleFilters.ts
  - src/hooks/useDocumentMeta.ts
  - src/pages/HomePage.tsx
  - src/pages/HomePage.test.tsx
  - src/pages/ArticlePage.tsx
  - src/pages/SectionPage.tsx
  - src/pages/SectionPage.test.tsx
  - src/pages/SearchPage.tsx
  - src/pages/SearchPage.test.tsx
  - src/pages/ContributorPage.tsx
  - src/pages/ContributorPage.test.tsx
  - src/pages/ContributorsPage.tsx
  - src/components/ArticleView.tsx
  - src/components/ArticleCard.tsx
  - src/components/ArticleFeedList.tsx
  - src/components/ArticleFilters.tsx
  - src/components/ArticleLabels.tsx
  - src/components/ArticleMeta.tsx
  - src/components/RelatedContent.tsx
  - src/components/RelatedContent.test.tsx
  - src/components/SelectFilter.tsx
  - src/components/home/LeadStory.tsx
  - src/components/home/NewsCard.tsx
  - src/components/home/OpposingViewsCard.tsx
  - src/components/home/ContributorCard.tsx
  - src/components/home/BigQuestionCard.tsx
  - src/preview/linkPreview.ts
  - src/preview/edge.ts
  - src/test/factories.ts
  - src/test/render.tsx
  - src/test/setup.ts
  - supabase/functions/_shared/articleHandler.ts
  - supabase/functions/articles/index.ts
  - supabase/migrations/20261215120000_finish_partial_stories.sql
  - supabase/migrations/20261215150000_reader_discovery.sql
  - supabase/migrations/20261226090000_article_translations.sql
  - cypress/fixtures/site.ts
  - cypress/support/commands.ts
  - cypress/support/inMemoryRepository.ts
  - cypress/e2e/home.cy.ts
  - cypress/e2e/section.cy.ts
  - cypress/e2e/search.cy.ts
  - cypress/e2e/article.cy.ts
  - cypress/e2e/shell.cy.ts
  - cypress/e2e/contributor.cy.ts
  - docs/epics/EPIC-01-editorial-publishing.md
  - docs/epics/EPIC-04-accounts-profiles-and-identity.md
  - docs/epics/EPIC-05-discovery-and-personalization.md
  - docs/epics/OPEN-QUESTIONS.md
- **Skimmed only**: supabase/functions/_shared/articleHandler.test.ts; src/i18n/dictionaries.ts (language keys); src/components/ArticleView.test.tsx, src/components/components.test.tsx, src/pages/ArticlePage.test.tsx, src/hooks/useDocumentMeta.test.tsx and src/preview/linkPreview.test.ts (test names and language assertions); src/editorial/ (US-0103's change list only); supabase/tests/ (search calls and the function count); docs/FEATURES.md; docs/epics/README.md, EPIC-08 and EPIC-10 (language and storage lines); README.md; index.html; package.json
- **Left out**: .claude/, aidlc/, .thadeus/, node_modules/, dist/ and everything else that .gitignore ignores

### Packages Found
- torgny — web application — TypeScript — one package: React site, editor tool, Supabase functions and Netlify edge function

### Build System
- **Type**: npm with Vite (unchanged since the last scan)
- **Config Files**: package.json, vite.config.ts, vite.edge.config.ts, vitest.config.ts, cypress.config.ts
- **Build Dependencies**: none between packages

### APIs Discovered
- Edge function `articles` — supabase/functions/articles/index.ts, supabase/functions/_shared/articleHandler.ts:340-385 — one POST endpoint, 8 actions: get, list, filters, home, contributor, contributors, search_contributors, related. Only `list` takes a language.
- Database functions for readers — search_articles, search_contributors, article_filter_options, article_translations (new in US-0103)
- Editor tool — 28 `public.editorial_*` functions (supabase/tests/editor_tool.test.sql:98), three of them new in US-0103

### Frameworks & Libraries
- React 19.3, react-router-dom 7.18, @supabase/supabase-js 2.120, Vite 8.4, Vitest 5.1, Cypress 15.21, TypeScript 6.0, Tailwind 4.3 (ranges from package.json). No i18n library: two dictionaries in src/i18n/dictionaries.ts.

### Intent findings

**1. Interface language**
- Decided once at start from localStorage key `torgny.interfaceLanguage`; anything missing, unknown or blocked gives Swedish (src/i18n/language.ts:10-11,51-59; src/i18n/LanguageProvider.tsx:17).
- The browser's language is read nowhere: no `navigator.language` or `Accept-Language` in src, supabase/functions, cypress, netlify.toml or index.html.
- Only `setLanguage` writes the key (LanguageProvider.tsx:24-28), so a missing key means that no choice has been made. `readStoredLanguage` returns `sv` both for that and for a chosen Swedish.
- A choice survives a reload through localStorage only. It is not in the address or a cookie, the server never learns it, and other open tabs do not follow. If storing fails it lasts for the visit.
- Controls: `LanguageSwitch` in the header, the menu and the footer, and in the editor tool, which shares the key.
- `<html lang>` follows the interface (LanguageProvider.tsx:20-22). index.html says `sv` until JavaScript runs.
- It controls texts, dates and labels only. No request carries it, and switching refetches nothing: the keys `home` (src/resources/useArticle.ts:81-83) and of the feed (:179) do not hold it.
- Article, card and contributor texts carry their own `lang`. List cards name the article's language in words (src/components/ArticleMeta.tsx:46). The homepage cards do not; they only set `lang` (src/components/home/).

**2. Choice and order of articles**

| Place | Choice and order | Language |
|---|---|---|
| Homepage slots (articleHandler.ts:558-616) | Newest of each format; the lead leaves out external analyses; the opposing pair is the newest and its other side | Not considered. `home` takes no parameters (:365-366) |
| Homepage contributor (:575-586) | The lead's contributor, or the newest piece of origin contributor | Follows the lead |
| Section pages and Sverige (articles/index.ts:111-127) | `published_at` descending, then `id`; 9 per page, 24 at most, exact total | Only as an exact filter from `?language=` |
| Search (20261226090000_article_translations.sql:304-407) | Score, `published_at` descending, `id` | Exact filter; linked pairs merged |
| Related (articleHandler.ts:509-552) | Up to 3: newest on exactly the same topic, then newest by the same contributor | Not considered. Topics are free text, so two languages often have different ones |
| Contributor page | The contributor's articles, newest first, no filters | Not considered |
| Contributor list | By name | Not considered |
| Filter options (20261215120000_finish_partial_stories.sql:58-77) | Languages that the page's published articles have | Independent of chosen filters |

- Filters live in the address only (src/hooks/useArticleFilters.ts). They are not remembered, and the navigation links carry none (src/app/navigation.ts:17-24).
- Paging is by offset, and the total is part of the answer, so order and count belong to the server.

**3. Shared addresses**
- `/articles/:slug` loads exactly that slug (src/pages/ArticlePage.tsx:33-36; articleHandler.ts:428-472). Nothing redirects or swaps by language, and tests assert it (ArticlePage.test.tsx:127; article.cy.ts:152-179).
- The interface keeps the device's language: a first visitor to an English article gets a Swedish interface (article.cy.ts:98-106).
- Section, search and contributor addresses are the same in both languages; `?language=en` in an address is a strict filter.
- Link previews of articles and contributors use the content's language. Fixed pages are always Swedish, because the server cannot see the choice (src/preview/linkPreview.ts:102-115). `hreflang` alternates exist for linked own articles only, not for external analyses, and there is no `x-default` (:86-98).
- The preview's request is pinned to region eu-central-1 without failover, within 1.5 s (:24-30,167).

**4. What translations give readers**
- Article page: `translation` gives the mark and the other version when that is public, for own articles; `language_version` does the same for external analyses, without a mark. Following the link does not change the interface language.
- Search: a linked pair is one hit, the better match or the original when equal, with `other_language` and a link under the card (migration :385-396; articleHandler.ts:493-505; ArticleCard.tsx:72-90). The two languages of an external analysis stay two hits.
- Section pages, homepage, contributor pages and counts never ask for translations: both versions appear and count separately. A translation published after its original takes its slot on the homepage, as it is the newest.
- Related leaves out the article's own linked version (articleHandler.ts:533). It does not leave out the other language of an external analysis, and both versions of a third article can appear.
- `public.article_translations(p_ids)` is callable by anon and gives every public link when called without ids (migration :273-298).

**5. Tests and stand-ins**
- Reuse: `makeSummary`, `makeHomeSlots`, `makeArticle`, `makeFilterOptions` (src/test/factories.ts), `renderWithProviders` (src/test/render.tsx), `setup.ts`, which clears localStorage after each test; `cy.stubArticlesApi`, which runs the real handler over `SITE`, `SITE_WITH_TRANSLATION` or `SITE_WITH_BOTH_LANGUAGES` (cypress/fixtures/site.ts:460-467); `fakeRepository` and `linked` (articleHandler.test.ts:92-254).
- `ArticleRepository` has three implementations to keep in step: articles/index.ts, cypress/support/inMemoryRepository.ts and `fakeRepository`. scripts/articles-stub-server.ts uses the second.
- Tests that assert today's behaviour:
  - Swedish by default, and exactly one stored item: src/i18n/language.test.tsx:38-43,56-77
  - "filters on no language by itself": src/pages/SectionPage.test.tsx:81-88
  - Exact feed arguments without a language: SectionPage.test.tsx:139, SearchPage.test.tsx:99, ContributorPage.test.tsx:53
  - Newest per slot: articleHandler.test.ts:694-761, cypress/e2e/home.cy.ts:7-26
  - Exact related order: articleHandler.test.ts:1015-1031, article.cy.ts:55-75
  - Numbers of cards and hits with mixed languages: section.cy.ts:85-101, search.cy.ts:11-46,103-122, contributor.cy.ts:8-15
  - `getHome` is called without arguments: src/resources/useArticle.test.tsx:25
- The site data is mostly Swedish: two English articles in `ARTICLES`, one of them the external analysis on the Sverige page.
- Database tests run in CI only, since this machine has no Docker.

**6. Stories and decisions**
- US-0104: a preference is not a restriction; an explicit choice beats an inferred browser preference; a shared address is not silently replaced (EPIC-01:75-90).
- US-0103, decided 2026-12-22: lists, homepage and counts show versions separately, left to US-0503; external analyses keep their own link (EPIC-01:67-72).
- US-0503 (planned) overlaps: the default experience prioritizes the preferred language, a strict filter exists, originals and translations are told apart, no two isolated editions (EPIC-05:49-65).
- US-0403 (deployed): interface language; content language and interface language are separate values; a preference does not prevent access (EPIC-04:49-63). US-0402 (planned) keeps the preference in account settings.
- US-0102: a missing language is never inferred from the coverage area. US-0106, US-0405, US-0505, US-0508 and US-0805 (all planned) also lean on a language preference.
- US-1003 and US-1004 (planned) need an inventory of what is stored on the device. language.ts:7 says that the key is the only thing stored for readers.
- No document says whether the preferred content language is the same choice as the interface language. OPEN-QUESTIONS.md has no entry about it.

### Test Coverage
- **Test Directories**: beside the source in src/ and supabase/functions/_shared/, supabase/tests/, cypress/e2e/
- **Test Frameworks**: Vitest with Testing Library, pgTAP, Cypress with axe
- **Coverage Config**: not read again

### Code Quality Indicators
- **Linting**: eslint.config.js (not read again)
- **CI/CD**: .github/workflows/ci.yml and monitor.yml (not read again)
- **Documentation**: README.md and docs/epics; comments cite requirement ids

### Technical Debt Signals
- Both language versions of an article in lists, homepage slots, counts and related content (finding 4)
- Two ways to connect languages: `article_translations` for own articles, a shared analysis id for external analyses
- docs/epics/README.md says 10 stories in EPIC-01; the epic has 11

## Handoff Summary
- **Intent-relevant finding**: Language influences no choice or order of articles today except as an exact filter. The interface language is known only in the browser, is never sent, and defaults to Swedish without looking at the browser's language (src/i18n/language.ts:51-59; supabase/functions/_shared/articleHandler.ts:558-616; supabase/functions/articles/index.ts:111-127).
- **Risks / follow-up**:
  - "No choice made" and "chose Swedish" look the same to the code, though the stored key tells them apart.
  - Order, paging and totals are decided on the server, in three repository implementations and in SQL for search.
  - The scope against US-0503, and whether interface and content preference are one choice, are not decided in any document.
  - Not verified: behaviour in a running site, the live database, and how many articles exist in each language.
