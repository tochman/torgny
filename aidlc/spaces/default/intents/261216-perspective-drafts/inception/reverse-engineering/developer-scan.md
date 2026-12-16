## Developer Code Scan Results

Focused scan for US-0711 (a background job writes a draft opinion piece from a stored Riksdagsmonitor analysis). Read at commit `36cd3138ba0e1f4e6ffa5e5dd54ec9d7d882f830`, plus uncommitted status edits in `docs/FEATURES.md` and EPIC-07. Files were only read. No test, build or program was run.

Short names below: `editor_tool`, `source_analyses` and `analysis_review` are the migrations `20261216090000_editor_tool.sql`, `20261217090000_source_analyses.sql` and `20261218090000_analysis_review.sql` in `supabase/migrations/`.

### Scan Coverage

**Analyzed deeply**

- `supabase/functions/articles/index.ts`, `supabase/functions/feed/`, and in `supabase/functions/_shared/`: `articleHandler.ts`, `feedFormat.ts`, `feedHandler.ts`, `feedRepository.ts`
- The three migrations named above
- `supabase/tests/`: `source_analyses.test.sql`, `analysis_review.test.sql`, `feed.integration.test.ts`
- `supabase/config.jsonc` (active settings), `supabase/README.md`
- `src/domain/`: `article.ts`, `articleBody.ts`, `analysisText.ts`
- `src/components/`: `ArticleView.tsx`, `ArticleSources.tsx`, `ArticleLabels.tsx`, `ArticleMeta.tsx`, `ArticleCard.tsx`, `AnalysisText.tsx`
- `src/editorial/`: every `Analysis*` and `Analyses*` page and `analysisModel.ts`, `ArticleEditPage.tsx`, `ArticleFields.tsx`, `ArticleListPage.tsx`, `ArticlePreview.tsx`, `PublishPanel.tsx`, `EditorialApp.tsx`, `session.tsx`, `model.ts`, `publishCheck.ts`, `paths.ts`, `useLoaded.ts`
- `src/resources/editorialResource.ts`, `src/architecture.test.ts`
- `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`, `package.json`
- `docs/epics/EPIC-07-political-intelligence-and-analysis.md`, `docs/epics/OPEN-QUESTIONS.md`, `docs/FEATURES.md`

**Skimmed only**

- Access and function-count part of `supabase/tests/editor_tool.test.sql`; test names in the other test files; `cypress/`
- `src/i18n/dictionaries.ts` (source, About and AI texts), `src/editorial/texts.ts`
- `README.md`, `docs/epics/README.md`, EPIC-01, EPIC-06, EPIC-10, `docs/legal/` (searched for editorial line, outlook and AI)

**Left out**: AI-DLC's own files, everything git ignores, secret files, lock file content, images.

### Packages Found

One npm package at the root (`package.json`): the React site, the editor tool and all tests. Two Deno edge functions, `articles` and `feed`, each with its own `deno.json`. No workspace or monorepo tool.

### Build System

- **Type**: npm with Vite (site), Supabase CLI (database and functions), Deno 2 (edge runtime)
- **Config Files**: `package.json`, `vite.config.ts`, `vitest.config.ts`, `supabase/config.jsonc`, `supabase/functions/*/deno.json`, `netlify.toml`
- **Build Dependencies**: unchanged since the earlier scan. The functions pin `npm:@supabase/supabase-js@2` by major version only.

### APIs Discovered

| API | Where | Caller |
|---|---|---|
| Edge function `articles`, 8 read actions | `_shared/articleHandler.ts:331-356` | Anyone, anon key |
| Edge function `feed` | `_shared/feedHandler.ts:381-391` | Sources (signature) and the hourly job (key from Vault) |
| 17 `public.editorial_*` database functions | the three migrations | `authenticated`, then checked by `editorial.require_editor()` |
| 6 `public.feed_*` database functions | `source_analyses:125-269` | `service_role` only |

New since the earlier scan: `editorial_decide` (`analysis_review:387-438`), `editorial_mark_reference` (443-478), `editorial_prepare_analysis` (487-565).

### Frameworks & Libraries

React 19, react-router-dom 7, Tailwind 4, `@supabase/supabase-js` 2, TypeScript 6 strict, Vitest 5, Cypress 15, pgTAP. `pg_cron`, `pg_net` and Vault in the database (`source_analyses:280-282`).

**AI**: none. No model API, SDK, prompt, key, token count or cost record exists in code, functions, migrations, workflows or dependencies. The only hit is Supabase Studio's local default `openai_api_key` in `supabase/config.jsonc:117`.

### Test Coverage

- **Test Directories**: `src/**/*.test.ts(x)`, `supabase/functions/_shared/*.test.ts`, `supabase/tests/`, `cypress/e2e/`
- **Frameworks**: Vitest with Testing Library, pgTAP (`editor_tool` 104, `analysis_review` 75 and `source_analyses` 61 planned assertions), Vitest integration tests against a local Supabase, Cypress with axe
- **Coverage Config**: `vitest.config.ts:10-18`: 80% of lines, counted for `src/` only. Tests in `supabase/functions/_shared/` run but do not count.

The pattern for a function that calls another service is in `feedHandler.test.ts` and `feed.integration.test.ts`: `fetch`, clock, log, secrets and storage are passed in, so no test reaches the network.

### Code Quality Indicators

- **Linting**: ESLint and strict TypeScript in CI. Prettier is not checked.
- **CI/CD**: `ci.yml` runs `checks`, `e2e`, `lighthouse` and `database`, then deploys from `main`: migrations (166-170), functions by name (171-178), the address of `feed` (181-194), site, smoke test (218-297). No staging. Function secrets are set by hand in Supabase.
- **Documentation**: `supabase/README.md` now describes decisions, marks, provenance and the tables for analyses. It still says that one edge function serves all content (line 128), and that `author_name` is dropped (116).

### Technical Debt Signals

- The earlier store describes the state before US-0703 and US-0704: decisions, reader provenance and publishing of external analyses now exist.
- `built_on` names the version that is newest at publication, not the one an article was written from (`analysis_review:207`).
- Own articles that build on an analysis are published without any check of the analysis (`analysis_review:664-678`).
- Analyses and articles are listed whole, without paging.

## Handoff Summary

**Intent-relevant finding**

*The source record*

1. Everything a version holds is one JSON value in `editorial.analysis_versions.content` (`source_analyses:64-74`). A job can read language texts, `documents[]` (id, title, url) and `evidence.specialists[]` with findings, confidence, sources and open questions (`feedFormat.ts:57-70`). Evidence can be `not-available` (line 68).
2. **Votes are not stored**: the feed does not list them, and EPIC-07:169 says so. **No field is guaranteed to be a `dok_id`**: `documents[].id` is the source's id, kept also when empty or malformed (`feedFormat.ts:136-152`, `287`). Sources behind findings have only a name, an excerpt and an address, such as "Riksdagen" or "imf". US-0711 asks for a `dok_id` or vote for every factual claim (EPIC-07:200).
3. `analyses.current_version` is what the source says now; `text_version` is the newest with text (`source_analyses:47-60`).

*New version or withdrawal*

4. A new version is only stored (`feed_store`, `source_analyses:168-216`). Linked articles are not flagged, and no event is made. `sources_changed` leaves new versions out on purpose (`analysis_review:232-257`, test at `analysis_review.test.sql:382-385`).
5. The only flag is for withdrawal (`is_flagged`, `source_analyses:391-400`), shown in the article list, on the analysis and in the article's panel (`AnalysisLinks.tsx:53-82`). The flag US-0711 needs does not exist.

*Drafts and links*

6. A draft lives only in `editorial.articles` (`editor_tool:32-75`). `created_by`, `saved_by` and `contributor_id` may be null, so a draft without an editor can be stored; the tool then shows "unknown person" (`ArticleEditPage.tsx:424-450`, `person` at 330). There is no draft history and no mark for machine-written text.
7. `editorial_save` requires an editor and accepts only the origins editorial and contributor (`analysis_review:810-983`). A job cannot use it.
8. A link needs an editor: `article_analyses.linked_by` is `not null` (`source_analyses:93-112`). It names no version.
9. Provenance for an own article is built from its links at publication: title, language, source, version and page address (`analysis_review:190-221`). The version is `text_version` at that moment, so a draft written from version 1 and published after version 2 would claim version 2.
10. `article_events` has a fixed list of actions without one for a generated draft (`editor_tool:79-96`).
11. `editorial_prepare_analysis` is the closest pattern for making a draft in the database: idempotent by id, finds a free address under a lock, and links (`analysis_review:487-565`).

*Publishing*

12. Publishing always takes a signed-in editor. A recorded decision on the analysis is checked only when the article publishes the analysis itself (`publish_problems`, `analysis_review:664-678`). For an own article, an undecided, rejected or withdrawn analysis stops nothing.
13. Publishing also needs a language, a section and a contributor (`analysis_review:689-695`). The editorial desk is the contributor `torgnys-redaktion` (`articleHandler.ts:45`).
14. An own article with format `analysis` becomes the homepage lead as soon as it is the newest (`articleHandler.ts:519-522`). Only external analyses are kept out.
15. Readers are told "Artikeln är Torgnys egen. Den bygger på analys som är skriven med AI utanför redaktionen" (`dictionaries.ts:116-121`, `ArticleSources.tsx:157-193`). Nothing says that the article itself is written by AI.

*Functions and jobs*

16. `feed` is the pattern to follow: a thin `index.ts` (38 lines), logic in `_shared/` without Deno or Supabase imports, work after the answer with `EdgeRuntime.waitUntil` (`feed/index.ts:36`), logs without texts or secrets.
17. The only scheduled job is `feed-read`, at 17 minutes past every hour (`source_analyses:345`). It calls the function through `pg_net` with a key from Vault and a 140 second limit (`298-318`). There is no queue, no job table and no retry record other than `feed_failures`.
18. A new function must be added by name in `ci.yml:171-178`, in `config.jsonc` if its callers have no Supabase key (`470-475`), in the smoke test and in `monitor.yml`. A new secret must be set by hand before it works.

*Access*

19. No role, `service_role` included, can touch tables in `editorial`; tests enforce it (`editor_tool.test.sql:130-139`). A job needs its own `security definer` functions in `public`, granted to `service_role` only, as for `feed_*` (`source_analyses:630-664`).
20. `editor_tool.test.sql:95-99` expects exactly 17 `editorial_*` functions, and `source_analyses.test.sql:84-93` exactly six `feed_*`.
21. There is one role, editor. Every editor can do everything.

*Editorial UI*

22. `AnalysisPage.tsx` has the sections Decision (349-351) and Publishing (353-355), and lists articles that build on the analysis (287-307). `AnalysisPublishing.tsx` is the model for a button that makes an article and then opens it. The article list shows state and flag only (`ArticleListPage.tsx`).
23. Nothing in the tool polls or shows the progress of background work. `useLoaded` loads once and on request.

*Editorial line*

24. No written editorial line exists, and no matrix of attitudes to parties. The outlook is stated only in short: `README.md:5`, `docs/epics/README.md:11`, and the About page (`dictionaries.ts:173-175`, `362-364`).
25. EPIC-07:210 gives the product owner's example: SD very negative, C negative, S neutral leaning negative, L negative, V neutral, MP neutral. M and KD are not set. The final matrix waits for the editorial line.

**Risks / follow-up**

- The criterion on `dok_id` or vote cannot be met from the data as it is. It needs a product decision or a change in the feed.
- Undecided in EPIC-07:238-240: who writes and owns the editorial line, whether the piece is labelled as AI-made (AI Act, Article 50(4)), and which types of analysis get a piece and how many.
- The meaning of "editorial decision (US-0704)" for a perspective draft is unclear: a decision on the analysis, or the editor's act of publishing. The code only knows the first, and does not check it here.
- US-0711 asks that published articles are flagged when a new version arrives. That meets US-0707, which is only planned, and goes against the choice in finding 4.
- The text of an analysis comes from outside and would be sent to a model. It must be treated as data, not as instructions, and the answer checked before it is stored.
- Article text has no tables or lower headings, and only known marks work (`articleBody.ts:1-9`). A draft must keep to them.
- A new migration must have a name that sorts after `20261218090000`, which is later than today.
- A key for a model, a budget and a place for tokens and cost are all new. There is no staging environment to try them in.
