# Developer Code Scan: article archive and delete (US-0612)

Focused scan for US-0612 at commit `f50b69d6307ee75ffaa7a86148097c72c02fdd9b`. Project files were read only; nothing was run.

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - supabase/migrations/20261214130000_create_articles.sql
  - supabase/migrations/20261215090000_content_model.sql
  - supabase/migrations/20261215120000_finish_partial_stories.sql
  - supabase/migrations/20261215150000_reader_discovery.sql
  - supabase/migrations/20261216090000_editor_tool.sql
  - supabase/migrations/20261222090000_party_attitudes.sql
  - supabase/functions/articles/index.ts
  - src/preview/linkPreview.ts
  - src/preview/edge.ts
  - src/pages/ArticlePage.tsx
  - src/resources/editorialResource.ts
  - src/editorial/ArticleListPage.tsx
- **Skimmed only** (targeted sections or grep, not read end to end):
  - supabase/migrations/20261217090000_source_analyses.sql (tables, `article_analyses`, function list)
  - supabase/migrations/20261218090000_analysis_review.sql (article columns for analyses, `has_changes`, `article_json`, `publish_problems`, `release`, `published_copy`, `editorial_list`)
  - supabase/migrations/20261219090000_perspective_drafts.sql (`draft_runs`, newest `editorial_list`, `publish_problems`, `editorial_publish`, `editorial_link_analysis`, grants)
  - supabase/migrations/20261220090000_analysis_languages.sql, 20261221090000_drafts_as_analysis.sql (function list only)
  - supabase/functions/_shared/articleHandler.ts (repository calls and 404 paths)
  - supabase/tests/editor_tool.test.sql (access section, function count, unpublish and discard cases)
  - supabase/tests/ (file list and sizes; test names of editorTool.integration.test.ts)
  - src/editorial/model.ts (states and outcome types), src/editorial/session.tsx, src/editorial/sessionContext.ts, src/editorial/PublishPanel.tsx, src/editorial/EditorialApp.tsx (routes), src/editorial/paths.ts
  - src/editorial/ArticleListPage.test.tsx, src/editorial/PublishPanel.test.tsx, src/preview/edge.test.ts (test names)
  - src/pages/ (file list)
- **Left out**: none inside the focus paths. Outside the focus and not opened this run: `cypress/`, `scripts/`, `src/components/`, `src/domain/`, `src/app/`, `.github/`, `docs/` (only the US-0612 and US-0605 text in `docs/epics/EPIC-06-editorial-operations-and-moderation.md` was read for context). `node_modules/`, `dist/` and other build output were skipped per "What to Skip".

### Packages Found
- torgny (site and editor tool) — Vite app — TypeScript/React — unchanged since the last scan, see codekb `technology-stack.md`
- supabase/functions/{articles, feed, write-draft} — Deno edge functions — TypeScript
- supabase/migrations — PostgreSQL schema and PL/pgSQL functions, twelve migrations, newest `20261222090000_party_attitudes.sql`

### Build System
- **Type**: npm + Vite; Supabase CLI for migrations and functions
- **Config Files**: unchanged; not re-read this run
- **Build Dependencies**: `src/preview/` is bundled separately into a Netlify edge function and calls the `articles` function over HTTP

### APIs Discovered
- Content API — `supabase/functions/articles/index.ts` — one POST endpoint, eight actions; every article query filters `status = 'published'` on top of RLS
- Editor tool RPC — `public.editorial_*` — 21 functions (19 before, plus `editorial_attitudes` and `editorial_save_attitudes` from `20261222090000`)
- Admin SQL — `editorial.add_editor`, `editorial.remove_editor`, `editorial.allow_attitudes`, `editorial.import_articles` — run in Supabase's SQL editor
- Netlify edge function — `src/preview/edge.ts` — link previews for every public path except `/redaktion`

### Frameworks & Libraries
- No change observed in the focus area. See codekb `technology-stack.md`.

### Test Coverage
- **Test Directories**: `supabase/tests/` (10 pgTAP files, 2 integration tests), `src/**/*.test.ts(x)`, `supabase/functions/_shared/*.test.ts`
- **Test Frameworks**: pgTAP, Vitest, Cypress (not opened)
- **Coverage Config**: present (not re-read)

### Code Quality Indicators
- **Linting**: ESLint (not re-read)
- **CI/CD**: `.github/workflows/` (not opened this run)
- **Documentation**: migrations open with a "how it fits together" comment; admin SQL calls are documented inline

### Technical Debt Signals
- Status of an article is split over two tables and computed: `editorial.state_of(public.articles)` gives `draft`, `scheduled` or `published`; there is no stored state on `editorial.articles` (`20261216090000_editor_tool.sql:283-294`).
- `public.articles.status` allows only `draft` and `published` (`20261214130000_create_articles.sql:13-14`).
- `editorial.article_events.article_id` is `not null references editorial.articles (id)`, and its `content` holds a full copy of every published version (`20261216090000_editor_tool.sql:79-92`; `published_copy` in `20261218090000_analysis_review.sql:751-759`).
- No table records which images an article uses; image addresses live in `lead_image_url` and inside `body` text, in both tables and in every `article_events.content` copy.
- `editorial.slug_taken` checks only the two live tables (`20261216090000_editor_tool.sql:449-457`).
- The editor tool's mappers reject unknown states (`ARTICLE_STATES` in `src/editorial/model.ts:56`).

## Handoff Summary
- **Intent-relevant finding**: Every public read path already hides anything whose `public.articles` row is not `status = 'published'` with `published_at <= now()`: the RLS policy (`20261216090000_editor_tool.sql:1140-1142`) plus an explicit `.eq('status', 'published')` on every article query in `supabase/functions/articles/index.ts:53-58, 68-121, 210-216`, `status = 'published'` in `search_articles` and `article_filter_options`, and `handleGet`/`handleRelated` returning 404 (`articleHandler.ts:410-413, 467-469`). The link preview (`src/preview/linkPreview.ts:127-158, 207-209`) and `ArticlePage.tsx:45-47` turn that 404 into the general preview and the ordinary not-found page. There is no RSS feed and no sitemap. So archiving can hide an article from readers by doing what `editorial_unpublish` does to the public row (`status = 'draft', published_at = null`, `20261216090000_editor_tool.sql:909`) or by deleting that row; the archived flag itself belongs in `editorial.articles`. The closest precedent for an administrator role is `editorial.editors.may_change_attitudes` with `editorial.allow_attitudes` and the `not_allowed` outcome (`20261222090000_party_attitudes.sql:84-119, 193-206`).
- **Risks / follow-up**:
  - Hard delete is blocked by foreign keys without cascade: `article_events.article_id` (not null), `article_analyses.article_id` (not null), `draft_runs.article_id` with the check `(status = 'finished') = (article_id is not null)` (`20261219090000_perspective_drafts.sql:58, 67-68`). `draft_runs` is also the proof that AI wrote a piece and the month's cost (`editorial.draft_cost`); deleting runs would lower the counted spend.
  - The audit record must outlive the article, but `article_events` is tied to it by a not-null FK and carries full text copies. A separate audit table without an FK (or with a nullable one), holding no article text, is needed.
  - Slug reuse: after a hard delete `editorial.slug_taken` would free the address. A tombstone of deleted slugs must be checked there, and `editorial_save`'s `-2` numbering goes through the same function.
  - Images: uploads get random names in the public bucket `images`; there is no delete policy on `storage.objects` (`20261216090000_editor_tool.sql:1156-1166`). The same address can be pasted into several articles or used as a contributor portrait, and published copies in `article_events.content` also hold it. "Used only by this article" must be computed across `editorial.articles`, `public.articles`, `public.contributors.portrait_url` and any kept copy. Platform knowledge, not verified here: deleting a row from `storage.objects` in SQL does not remove the stored file; removal goes through the Storage API.
  - `paired_article_id` in both tables is `on delete set null` towards `public.articles`, so deleting the public row unpairs silently; the working copy of the other side then has `has_changes`. An opposing view whose pair is archived: the public pair lookup already filters published.
  - Backward compatibility: an older open tool fails the whole list on an unknown state (`isState` in `src/editorial/model.ts:211`), so a new `archived` state in `editorial_list` needs the expand-then-use order, or a separate field.
  - Editors are identified only by `auth.uid()` against `editorial.editors` at every call (`is_editor`, `require_editor`); `editorial_me` returns only the name, so the tool does not know today whether the user is an administrator. `pg_temp.call_all` in `editor_tool.test.sql:57-129` expects an editor to be refused by no `editorial_*` function, so an administrator-only function should answer an outcome such as `not_allowed`, as `editorial_save_attitudes` does, rather than raise 42501. The test also counts the functions (21 today).
  - Every `editorial_*` that writes (`save`, `publish`, `unpublish`, `discard`, `link_analysis`, `prepare_analysis`, drafts) must refuse an archived article; none knows the state today.
