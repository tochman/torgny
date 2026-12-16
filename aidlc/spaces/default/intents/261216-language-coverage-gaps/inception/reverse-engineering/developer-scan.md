# Developer Code Scan

Repository: `torgny`, commit `58bbb2031faf6765e50bd57171c19d87d452d9d2`. Focused scan for US-0705 (publish an analysis in one or both languages) and US-0706 (browse Swedish and European coverage). Project files were read only. No test, build or program was run, and the live database was not looked at.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `supabase/migrations/20261215090000_content_model.sql`
  - `supabase/migrations/20261215120000_finish_partial_stories.sql`
  - `supabase/migrations/20261215150000_reader_discovery.sql`
  - `supabase/migrations/20261217090000_source_analyses.sql`
  - `supabase/migrations/20261218090000_analysis_review.sql`
  - `supabase/functions/_shared/feedFormat.ts`
  - `supabase/functions/_shared/articleHandler.ts`
  - `supabase/functions/articles/index.ts`
  - `supabase/tests/analysis_review.test.sql`
  - `supabase/tests/reader_discovery.test.sql`
  - `supabase/tests/feed.integration.test.ts`
  - `src/domain/article.ts`
  - `src/components/ArticleSources.tsx`
  - `src/components/ArticleSources.test.tsx`
  - `src/components/ArticleView.tsx`
  - `src/components/ArticleFilters.tsx`
  - `src/components/ArticleMeta.tsx`
  - `src/components/ArticleCard.tsx`
  - `src/components/ArticleLabels.tsx`
  - `src/hooks/useArticleFilters.ts`
  - `src/pages/ArticlePage.tsx`
  - `src/pages/SectionPage.tsx`
  - `src/pages/SectionPage.test.tsx`
  - `src/pages/SearchPage.tsx`
  - `src/editorial/AnalysisPublishing.tsx`
  - `src/editorial/AnalysisPublishing.test.tsx`
  - `src/editorial/AnalysesPage.tsx`
  - `src/editorial/AnalysisPage.tsx`
  - `src/editorial/AnalysisParts.tsx`
  - `src/editorial/analysisModel.ts`
  - `src/editorial/model.ts`
  - `src/editorial/ArticleFields.tsx`
  - `src/editorial/ArticleEditPage.tsx`
  - `src/editorial/ArticlePreview.tsx`
  - `src/editorial/publishCheck.ts`
  - `docs/epics/EPIC-01-editorial-publishing.md`
  - `docs/epics/EPIC-05-discovery-and-personalization.md`
  - `docs/epics/EPIC-07-political-intelligence-and-analysis.md`
  - `docs/FEATURES.md`
- **Skimmed only**: the rest of `src/editorial/`, `src/components/`, `src/pages/`, `src/hooks/`, `src/resources/`, `src/i18n/` and `supabase/`; `src/app/`, `src/preview/`, `cypress/`, `.github/workflows/`, `netlify.toml`, `vite.edge.config.ts`, `package.json`, `docs/epics/OPEN-QUESTIONS.md`
- **Left out**: `node_modules/`, `dist/`, `netlify/edge-functions/` (build output), `.claude/`, `aidlc/`, `.thadeus/`

### Criterion by Criterion

#### US-0705: Publish an analysis in one or both languages

| # | Criterion | Verdict | Evidence | Smallest change that closes the gap |
|---|---|---|---|---|
| 1 | One language can be published without the other | **Met** | One article per analysis and language: `20261218090000_analysis_review.sql:76-77`, `487-565`. Nothing in the publication check asks for the other language: `:657-711`. Each language has its own button: `AnalysisPublishing.tsx:76-119`. Tests: `AnalysisPublishing.test.tsx:38-66`, `analysis_review.test.sql:230-243`, and one language published to a reader in `feed.integration.test.ts:168-204`. | None |
| 2 | Language versions are linked and can be switched | **Not met for readers.** Partly met in the editor tool. | Readers: `get` returns `contributor` and `pair` only (`articleHandler.ts:388-417`), the article page has no such link (`ArticleView.tsx:296-334`), and the public row does not hold the analysis's id (`20261218090000:154-190`), so the other article cannot be found. Tool: the analysis page lists both articles with their state (`AnalysisPublishing.tsx:76-101`), and the text can be switched when reading (`AnalysisPage.tsx:49-82`). An article leads back to its analysis, not directly to the other language. | See "The link between languages" below |
| 3 | Original source language, translated language and translation status are retained | **Not met, and cannot be met from today's data** | Only the language of each article is kept. The feed does not give the rest, see "What the feed says" below. | Ask Riksdagsmonitor for an optional field, and store and show it when it comes. Until then record the criterion as waiting for the source. Never infer it. |
| 4 | Provenance is kept in every language version | **Met** | Built for each article from the version it publishes, with the source's page in the article's own language: `20261218090000:147-190` (page at `:188`). Copied at publication: `:714-748`. Shown before and after the text: `ArticleView.tsx:309-324`. Tests: `analysis_review.test.sql:285-297`, `ArticleSources.test.tsx:10-61`. | None. No test publishes both languages of one analysis; add one with criterion 2. |
| 5 | Translation does not imply independent reproduction or verification | **Met today, by saying nothing about translation** | Every version says that it is written with AI by the source and chosen by an editor: `dictionaries.ts:99-100`, test `ArticleSources.test.tsx:10`. No text claims verification. | None in itself. The new link must be worded as the same analysis in another language, not as "translation" or "original", which Torgny does not know. |
| 6 | Each language version keeps the same source identity, and a translation is not shown as a separate analysis | **Partly met** | Inside the tool both articles point to the same `analysis_id` (`20261218090000:64-77`). Readers see the same source and perhaps the same version, but nothing says that the two belong together. In lists, search and related articles they look like two analyses. | The same change as criterion 2. Grouping them in search is US-0103 and US-0503. |

#### US-0706: Browse Swedish and European political coverage

| # | Criterion | Verdict | Evidence | Smallest change that closes the gap |
|---|---|---|---|---|
| 1 | Readers can browse both coverage areas | **Partly met** | `/sverige` lists by coverage area (`SectionPage.tsx:23-28`). `/eu` lists by the section tag `eu`, not by coverage area `europa` (`navigation.ts:12-14`). European coverage by area is reached through the filter "Område" on a section page or in a search (`ArticleFilters.tsx:37-47`). No page lists all of it. US-0501 accepted this solution and is deployed. | Either accept `/eu` with the filter as the European entry and tick the criterion, with no code, or add a page for coverage area `europa` beside Sverige. `SectionPage` already handles a coverage page; a new route also touches the menu, texts, link previews and the page lists in the release checks. A product choice. |
| 2 | Coverage area is structured metadata, independent of language | **Met as a field. Gap in how analyses get it.** | A checked column apart from `language`: `20261215090000_content_model.sql:60-62`. Chosen on its own: `ArticleFields.tsx:290-298`. Test: `analysis_review.test.sql:252-254`. Gap: preparing an analysis sets neither area nor section (`20261218090000:551-557`), and publication requires a section but no area (`:694`, `publishCheck.ts:56-58`). `feed.integration.test.ts:181-188` publishes an analysis without an area. It is then missing on `/sverige` and under the filter, and nobody is told. | A column for coverage area on `editorial.sources`, `sverige` for Riksdagsmonitor, which `editorial_prepare_analysis` copies to a new article. The editor can still change it. Alternative: require the area when an analysis is published, in the database and in `publishCheck.ts`. |
| 3 | Neither area is limited to one language | **Met** | No rule, form or filter ties the two together. Sample: English articles with coverage area Sweden in `cypress/fixtures/site.ts:243-247`. | None |
| 4 | Area and language can be filtered independently, and combined | **Met** | `articleHandler.ts:289-323`, `419-437`; `articles/index.ts:94-97`, `113-116`; search `20261218090000:1166-1212`; `useArticleFilters.ts:41-67`. `/sverige` keeps the language filter. Tests: Swedish coverage in English in `section.cy.ts:86-101`, `articleHandler.test.ts:444-455` and `SectionPage.test.tsx:62-74`, `111-119`; both filters in search in `reader_discovery.test.sql:102-111`. | None in code. No test has European coverage in Swedish by name; one more case in an existing test is enough. |

### What the Feed Says About Language

Certain, from `supabase/functions/_shared/feedFormat.ts:57-70` and `229-237`: an analysis has `languages.sv` and `languages.en`. Each is null or has `title`, `summary`, `pageUrl` and `body`. There is **no** field for the original language, for what a text was translated from, or for the status of a translation.

A field that Torgny does not know is dropped without a trace (`feedFormat.ts:2`, `273-302`; test `feedFormat.test.ts:95-97`), and the file as received is not kept. If Riksdagsmonitor does send such a field, Torgny cannot see it. Storing a new optional field needs no migration, since the content is one JSON value, but versions received earlier will lack it.

The specialists' findings are shown as English in the tool (`AnalysisPage.tsx:100-112`). That is a fact about those notes, not evidence of the original language of the article text.

### The Link Between Languages

The smallest change that closes US-0705 criteria 2 and 6:

1. **Database**: a new migration adds the analysis's `id` to `provenance.analysis` in `editorial.provenance`. The links of `built_on` already have one (`20261218090000:195`), so publishing the id is not a new kind of exposure.
2. **Backfill in the same migration**: add the id to rows of `public.articles` that already publish an analysis. Without it, `sources_changed` (`:244-245`) compares the whole value and marks them as changed, and their other language is not found. The epic says that no analysis was published on 2026-12-16; the live database was not checked.
3. **Handler**: `get` looks up the published article with the same id in the other language. That is one method in `ArticleRepository`, with its three implementations: `articles/index.ts`, `cypress/support/inMemoryRepository.ts` and `fakeRepository` in `articleHandler.test.ts`. Asking at each request means that an unpublished version disappears from the link at once.
4. **Site**: map the field in `src/domain/article.ts` and show a link in `ArticleView.tsx`, modelled on `PairLink` (`:229-254`), with `lang` and `hrefLang` of the other language, and texts in both dictionaries.
5. **Tool**: optional. The analysis page already leads to both articles.

The two versions can publish different versions of the analysis, because each article is moved by itself (`:526-539`). The link must not promise the same text. Each page already shows its own version.

### Where Another Story Takes Over

| Subject | Story |
|---|---|
| Linking translations of Torgny's own articles; marking a translation as machine-produced, reviewed or approved; search that does not show translations as unrelated hits | US-0103 |
| A reader's preferred language | US-0104 |
| Discovery that tells originals from translations | US-0503 |
| Following an institution or a topic | US-0504, US-0507 |
| Analyses from EU Parliament Monitor, the first external ones with European coverage | US-0702 |
| Comparing versions of an analysis | US-0707 |

There is no coverage value for the European Parliament. `europa` covers all of Europe.

### Packages Found

- `torgny` — application — TypeScript — the public site and the editor tool
- `supabase/functions/articles` — edge function — TypeScript on Deno — content for readers
- `supabase/functions/feed` — edge function — TypeScript on Deno — receives analyses
- `src/preview` — Netlify edge function — TypeScript — title, text and image of shared links, written by the server

### Build System

- **Type**: npm and Vite; Supabase CLI for the database and functions
- **Config Files**: `package.json`, `vite.config.ts`, `vite.edge.config.ts`, `tsconfig*.json`, `netlify.toml`, `supabase/config.jsonc`
- **Build Dependencies**: `npm run build` checks types, builds the site and then bundles the Netlify edge function from `src/preview/edge.ts`

### APIs Discovered

- HTTP with JSON — `supabase/functions/articles/` — one endpoint, eight actions. `list` and `filters` take coverage and language.
- HTTP with signed notifications — `supabase/functions/feed/` — one endpoint
- Database functions — `public.editorial_*` — seventeen (`editor_tool.test.sql:97-99`). New since the last scan: `editorial_decide`, `editorial_mark_reference`, `editorial_prepare_analysis`

### Frameworks & Libraries

- No change of version was looked for in this scan. See `technology-stack.md` in the code knowledge base.

### Test Coverage

- **Test Directories**: beside the code in `src/` and `supabase/functions/_shared/`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest, pgTAP, Cypress
- **Coverage Config**: present, 80% of lines in `src/`
- **Missing for this work**: both languages of one analysis prepared and published; coverage area of a prepared analysis; European coverage in Swedish

### Code Quality Indicators

- **Linting**: ESLint and strict TypeScript, both in CI
- **CI/CD**: `.github/workflows/ci.yml` and `monitor.yml`. A push with changes only under `docs/`, `aidlc/` or `.thadeus/` starts neither checks nor deploy (`ci.yml:9`). The monitor runs twice a day (`monitor.yml:14`).
- **Documentation**: good. `supabase/README.md` describes the analyses, decisions and provenance.

### Technical Debt Signals

- An analysis can be published without a coverage area — `20261218090000_analysis_review.sql:551-557`, `694`
- Two language versions of one analysis cannot be recognised as such by readers or by the content API — `articleHandler.ts:388-417`
- Unknown fields in the feed are dropped without a trace — `feedFormat.ts:2`
- The stored provenance is compared as a whole, so any new field in it marks published analyses as changed unless they are backfilled — `20261218090000_analysis_review.sql:244-245`

## Handoff Summary

- **Intent-relevant finding**: most of both stories is built. Three gaps remain. Readers cannot go between the language versions of an analysis (US-0705 criteria 2 and 6; `articleHandler.ts:388-417`, `20261218090000_analysis_review.sql:154-190`). A prepared analysis has no coverage area and can be published without one (US-0706 criterion 2; `:551-557`, `:694`). Original language and translation status do not exist in the source's data (US-0705 criterion 3; `feedFormat.ts:57-70`).
- **Risks / follow-up**:
  - Decide whether `/eu` with the coverage filter is enough for US-0706 criterion 1, or if Europe needs a page of its own.
  - US-0705 criterion 3 cannot be ticked by work in Torgny alone. It needs an agreement with Riksdagsmonitor, or a decision to change the criterion.
  - Released in the order database, function, site: each step must work with the older version of the next.
  - The file name of a new migration must sort after `20261218090000`.
  - Database tests run only where Docker is available, in CI.
