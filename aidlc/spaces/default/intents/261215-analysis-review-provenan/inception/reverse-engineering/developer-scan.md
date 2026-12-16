## Developer Code Scan Results

Focused scan of the repository `torgny` at commit `ca23a9cf2a9908a3fe32a2918ad7cb88714273b6`, for US-0703 (provenance and evidence) and US-0704 (editorial review of an external analysis). `docs/FEATURES.md` and EPIC-07 were read with their uncommitted status edits. Files were only read. No test, build or program of the project was run.

### Scan Coverage

**Analyzed deeply**

- Receiving: `supabase/functions/feed/`, and in `supabase/functions/_shared/`: `feedFormat.ts`, `feedFormat.test.ts`, `feedHandler.ts`, `feedRepository.ts`
- Storage and rules: the migrations `20261214130000`, `20261215090000`, `20261215120000`, `20261216090000` and `20261217090000`; `supabase/config.jsonc`, `supabase/README.md`
- Content for readers: `supabase/functions/articles/index.ts`, `_shared/articleHandler.ts`, `src/domain/article.ts`, `src/domain/articleBody.ts`, `src/components/ArticleView.tsx`, `src/components/ArticleLabels.tsx`, `src/pages/ArticlePage.tsx`
- Editor tool: the analysis pages, model, links and text; `EditorialApp.tsx`, `paths.ts`, `useLoaded.ts`, `model.ts`, `session.tsx`, `ArticleEditPage.tsx`, `ArticlePreview.tsx`, `PublishPanel.tsx`, `publishCheck.ts`; `src/resources/editorialResource.ts`
- Tests: `supabase/tests/source_analyses.test.sql`, `supabase/tests/feed.integration.test.ts`, `src/editorial/AnalysisPage.test.tsx`, `cypress/e2e/analyses.cy.ts`, `cypress/support/editorialStub.ts`
- Release and plans: `.github/workflows/`, `package.json`, `docs/FEATURES.md`, EPIC-06, EPIC-07, `OPEN-QUESTIONS.md`

**Skimmed only**

- `supabase/tests/editor_tool.test.sql` (access and first saving tests), `src/test/editorialFactories.ts`, `src/editorial/texts.ts` and `src/i18n/dictionaries.ts` (texts about analyses and origin)
- Test names in `feedHandler.test.ts` and in the component and resource tests
- `ArticleFields.tsx`, `ArticleListPage.tsx`, `src/pages/AboutPage.tsx`, `src/components/home/OpposingViewsCard.tsx`, `cypress/fixtures/site.ts` (only where they use the origin)

**Left out**

- Pages, hooks, image treatment and styles that neither story touches
- The sample content and search migrations, apart from a search for origin values
- AI-DLC's own files and `.thadeus/`

### Packages Found

One npm package, `torgny`, with two Deno functions that have their own `deno.json` (`articles`, `feed`). There are no workspaces. Since the stored scan (commit `b13ef53`) no package was added or upgraded; 41 project files changed, nearly all for receiving analyses.

### Build System

Vite builds the site, and npm scripts run the checks. GitHub Actions runs four jobs: `checks`, `e2e`, `lighthouse` and `database`. A push to `main` then deploys, in this order (`.github/workflows/ci.yml`): migrations with `supabase db push`, the functions `articles` and `feed`, the address of the hourly read, the site, and a smoke test. There is no staging environment.

### APIs Discovered

| API | Called by | Protection |
|---|---|---|
| `POST /functions/v1/articles` | Readers' pages | Public anon key; only published rows |
| `POST /functions/v1/feed`, notification | The source system | HMAC-SHA256 with that source's secret; timestamp within five minutes |
| `POST /functions/v1/feed`, hourly read | `pg_cron` in the database | A key in Vault, sent as `X-Feed-Read-Key` |
| `public.feed_*`, six functions | The feed function | `service_role` only |
| `public.editorial_*`, fourteen functions | The editor tool | Signed-in users; each function checks that the caller is an editor |

Five of the fourteen are about analyses: `editorial_analyses`, `editorial_analysis`, `editorial_article_analyses`, `editorial_link_analysis` and `editorial_handle_withdrawal`. None records a decision about an analysis.

### What Is Kept of an Analysis

| Kept, for every version | Where |
|---|---|
| Source, the source's id, version, published or withdrawn | `editorial.analyses`, `editorial.analysis_versions` |
| Type, date published, date changed, period covered | `content` (dates without time) |
| Swedish and English title, summary, address at the source, and text | `content.languages` |
| Documents: id, title or null, address or null | `content.documents` |
| Evidence: specialists with role, summary, confidence, findings, open questions; each finding with its confidence and its sources (name, excerpt or null, address or null) | `content.evidence` |
| Corrections and withdrawals: date, kind, reason | `content.changes` |
| When Torgny received the analysis, and each version | `received_at` in both tables |

| Dropped or changed | Where |
|---|---|
| Fields that the format does not know: dropped without a trace | `feedFormat.ts:2` |
| Blank optional text becomes null | `feedFormat.ts:129-132` |
| `aiGenerated` must be true, but is not stored | `feedFormat.ts:251-252` |
| The file as received is not kept | `feedHandler.ts`, `receive` |
| Cited votes: not in the source's feed | EPIC-07, line 164 |

Versions are only added, and no function deletes an analysis (`20261217090000_source_analyses.sql:64-76`).

### Frameworks & Libraries

React 19, react-router-dom, Tailwind CSS 4, Supabase (Postgres 17, Auth, Storage, Deno functions), and in the database `pg_cron`, `pg_net` and Vault. Locked versions are in `package-lock.json`.

### Test Coverage

| Area | Tests |
|---|---|
| Format of the feed | Unit tests, with 13 refused fields and what happens to missing values |
| Notifications, fetching, hourly read | Unit tests with a fake source and storage |
| Storage, links, withdrawal, access | 61 pgTAP tests, and an integration test against a local Supabase |
| The tool's analysis pages | Component tests, and a Cypress run with axe |
| Reader's article page | Component tests for the origin label; nothing about a source, because the page shows none |

Two tests assert today's behaviour and must change with these stories: the number of `editorial_*` functions (14, in `supabase/tests/editor_tool.test.sql`), and the sentence that Torgny has neither approved nor published an analysis (`AnalysisPage.test.tsx:22-27`, `AnalysesPage.test.tsx:61`).

### Code Quality Indicators

- The layers are consistent: database function, resource, validating model, page. The analysis pages follow the pattern of the article pages.
- Every new `editorial_*` function is tested automatically as a visitor, a stranger and a removed editor.
- What the source did not give is null and is never filled in. The tool says so for the lists of documents and evidence, and for the period.

### Technical Debt Signals

- `supabase/README.md` still says that one edge function serves all content, and describes neither the feed function nor its tables.
- The two parsers for text differ: `articleBody.ts` has no tables or lower headings, while `analysisText.ts` has.
- Addresses are judged by two rules: http and https when received, only https when shown.
- Failures are deleted when they are resolved, so there is no history of them.

## Handoff Summary

**Intent-relevant finding**

1. **No editorial decision exists.** An analysis has only the source's status: new, corrected or withdrawn (`20261217090000_source_analyses.sql:350-364`, `src/editorial/analysisModel.ts:18`). `editorial.article_events` cannot hold a decision, because every row belongs to an article and the actions are a fixed list (`20261216090000_editor_tool.sql:79-94`). US-0704 needs a new record.
2. **A decision must name a version.** A new version can arrive after the decision. The tool shows only the latest version with text (`source_analyses.sql:486-503`). All versions are stored, but earlier ones, their times of receipt and the id of a withdrawn version reach no page.
3. **Publishing does not look at analyses.** `publish_problems` and `editorial_publish` (`editor_tool.sql:461-496`, `804-880`) ignore links. An article linked to a withdrawn analysis can be published. "Not published merely because it was received" holds today only because nothing turns an analysis into an article.
4. **An external analysis cannot be published through the tool.** It can neither set nor remove the origin `external_analysis` (`editor_tool.sql:740-744`, `src/editorial/ArticleFields.tsx:27`). An article also needs a contributor, and its text format lacks the tables and lower headings that analyses use.
5. **Readers see no source.** The article page shows a general label, "Extern analys" (`src/components/ArticleLabels.tsx`, `src/components/ArticleView.tsx:121`). `public.articles`, the `articles` function (`articles/index.ts:23-30`) and the domain type have no field for the source system, its link, version, dates or references.
6. **The link between an article and an analysis is private and names no version.** It changes at once, apart from the article's revision and publication (`source_analyses.sql:93-107`, `524-550`). Provenance read live from it would change for readers without a publication.
7. **One malformed reference refuses the whole analysis.** Editors then see a failed fetch with a field name, not the analysis with that reference marked (`feedFormat.ts:270-277`, `feedHandler.ts:275-299`). `feedFormat.test.ts:113-135` asserts this strictness.
8. **A reference without a usable address is not explained.** A missing address and an `http:` address both show as plain words (`src/editorial/AnalysisText.tsx:24`, `src/editorial/AnalysisPage.tsx:101,266`).

**Risks / follow-up**

- **Open policy**: whether every analysis needs manual approval, what source information is required, and the wording of an AI label are undecided (EPIC-07:75, 226-231; `OPEN-QUESTIONS.md`, "Political intelligence"). US-0704 requires the first to be resolved before release. A person has to decide.
- **Homepage**: the lead is the newest article with the format `analysis`, whatever its origin (`articleHandler.ts:505-513`). A published external analysis could become the lead story with only the general label.
- **Roles**: there is one role, editor. "Who is qualified to review" cannot be expressed yet.
- **Neighbouring stories**: comparing versions (US-0707), currency (US-0708) and source problems (US-0709) border on this work. US-0711 and US-0712 need both the provenance and the decision.
- **Release**: a new migration must sort after `20261217090000` and work with the site version that is live when it runs. A new `editorial_*` function also needs its grants, the test count, a call in `editorialResource.ts` and a stand-in in `cypress/support/editorialStub.ts`.
- **Real data**: the list is empty until Riksdagsmonitor's feed is live (EPIC-07:20), so both stories can only be tried on test data before that.
