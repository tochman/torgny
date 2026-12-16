# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The editor tool and the receipt of analyses have strict access rules that tests enforce. The main weaknesses are repeated lists of allowed values, tables that accept articles the site cannot show when they are entered past the tool, and edge functions whose entry files meet real conditions only in production. For analyses, the weakness is what happens after receipt: no decision can be recorded, and publishing does not look at them.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers, and the editor tool with its analysis pages |
| Handlers | `supabase/functions/_shared/*.test.ts` | Articles: every action, validation, hidden drafts, generic 500. Feed: format, signatures, time limits, fetching, the hourly read, a second source |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/`; public pages never load the editor tool |
| Database | `supabase/tests/*.test.sql` | Read policies, no public inserts, constraints, search, sample content. For the tool: who may do what, saving, publishing, scheduling and the record. For analyses: access, versions, failures, links, withdrawal and the hourly job |
| Integration | `editorTool.integration.test.ts`, `feed.integration.test.ts` in `supabase/tests/` | The tool's and the feed's own code against a local Supabase |
| Browser | `cypress/e2e/` | Homepage, article, section, search, about, contributors, shell, the editor tool and its analyses; axe at 390 and 1440 px on public pages and at every tested width in the tool; no sideways scroll at 320, 834, 1280 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article and `/eu` |

How they run: `checks` runs the unit tests with coverage, `e2e` Cypress, `lighthouse` the speed check, and `database` pgTAP and the integration tests. All four must pass before a deploy. The database jobs need Docker locally.

Gaps:

- The 80% line floor counts `src/` only, not the shared handlers.
- `supabase/functions/articles/index.ts`, with the real queries, has no automated test before the smoke test after a deploy. It is linted, but `tsconfig.app.json` leaves it out of the type check. The entry file of `feed` is in the same position, but holds almost nothing.
- No test calls an edge function over HTTP, though the local stack in CI could run one.
- Neither the smoke test nor the monitor calls `get` or `contributors`.
- The Cypress repository for public content decides what is published once and cannot change. The stand-in for the tool remembers changes, but does not check access or what can be published.
- No test publishes an article that is linked to a withdrawn analysis. It is possible today.
- Lighthouse collects the accessibility score but does not require one, and nothing limits the size of the bundle.
- Nothing tests text resizing.

Some tests describe the product as it is and fail when it changes on purpose:

- `App.test.tsx`: the homepage does not mention "konto" or "prenumerera".
- `language.test.tsx`: only the language is stored on the device.
- The Cypress shell test: no public page has a disabled button.
- `editor_tool.test.sql`: the tool has fourteen functions.
- `AnalysisPage.test.tsx` and `AnalysesPage.test.tsx`: Torgny has neither approved nor published an analysis. An editorial decision makes that sentence untrue for some.
- `feedFormat.test.ts`: one wrong document refuses the whole analysis.

## Checks

- ESLint with React and TypeScript rules, and strict TypeScript. Both run in CI.
- Prettier is available as a script, but CI does not check formatting.
- Every deploy needs all four check jobs to pass.

## Documentation

The READMEs, API table and design guidelines are good, and comments explain why rather than what. `supabase/README.md` explains the tool, how to add an editor, how to recover a text, and release and rollback. The migration `20261217090000` explains at its top how to add a source and its secret. These places are out of date:

- `supabase/README.md` says that one edge function serves all content. It mentions neither the function `feed` nor the tables for analyses.
- `supabase/README.md` says `author_name` is dropped. It is not.
- `README.md` describes an older seed with two published articles. There are now eight, and one draft.

## Technical debt

### Analyses, provenance and review

| Issue | Where | Effect |
|---|---|---|
| No editorial decision | `20261217090000_source_analyses.sql:350-364`, `src/editorial/analysisModel.ts:18` | Editors cannot hold, select, reject or ask for further review. The status says only what the source did. |
| Publishing ignores analyses | `20261216090000_editor_tool.sql:461-496`, `804-880` | An article that builds on a withdrawn analysis can be published without a warning in the publishing step |
| A link names no version | `20261217090000_source_analyses.sql:93-105` | When the source corrects an analysis, nobody can see which version an article built on |
| Links change outside the article's revision | `20261217090000_source_analyses.sql:524-550` | Fine while they are private. Not a basis for what readers see. |
| Earlier versions cannot be seen | `20261217090000_source_analyses.sql:472-506` | They are stored, but no page shows them, their times of receipt or what changed. The time that is shown is the first receipt, not that of the shown version. |
| One bad reference refuses the analysis | `feedFormat.ts:270-277`, `feedHandler.ts:275-299` | Editors see a failed fetch with a field name, and cannot judge the rest |
| Unusable addresses are not explained | `src/editorial/AnalysisText.tsx:24`, `feedFormat.ts:9` | A missing address and an `http:` address both show as plain words. The second was accepted at receipt. |
| Dropped fields leave no trace | `feedFormat.ts:2` | If a source adds a field, nobody is told. The file as received is not kept. |
| `aiGenerated` is checked but not stored | `feedFormat.ts:251-252` | That an analysis is made with AI rests on the code, not on the stored record |
| Resolved failures are deleted | `20261217090000_source_analyses.sql:189`, `248` | There is no history of problems with a source |
| A changed file under the same version is ignored | `20261217090000_source_analyses.sql:193-195` | Torgny trusts the source to change the version when the content changes |
| Only the general label for readers | `src/components/ArticleLabels.tsx`, `articles/index.ts:23-30` | A published external analysis would not name its source |

### The rest

| Issue | Where | Effect |
|---|---|---|
| The tables accept what the site rejects | Checks in the migrations against `src/domain/article.ts:200-260` | The tool checks before it publishes. A row entered directly can still have an empty headline or an unsafe image address, and one such row fails a whole list or the homepage. |
| Slug length differs | No limit in the tables; 200 characters in `articleHandler.ts:209` and in the tool | A longer slug that is entered directly is listed but cannot be opened |
| Allowed values are repeated | Checks in `public.articles` and `editorial.articles`, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding a format or section means a migration for two tables and three code changes. Tests fail when they disagree. |
| Unknown values make the mappers throw | `src/domain/article.ts:236,250,257`, `src/editorial/model.ts`, `src/editorial/analysisModel.ts` | One row with an unknown language, origin, section or coverage area fails a whole list or the homepage. In the tool, so does an unknown state, format or analysis status. On the site an unknown format is only left out. |
| Drafts have no history | `editorial.articles` | Only published versions are copied. An earlier draft cannot be found again. |
| The record belongs to articles only | `editorial.article_events`, `20261216090000_editor_tool.sql:79-94` | Nothing else that happens in the editorial work can be recorded there |
| Migration dates are ahead of time | `20261217090000_source_analyses.sql`, made 2026-12-15 | A new migration named after today's date would sort before it. `supabase db push` then refuses it or applies it out of order (platform knowledge). |
| `updated_at` changes on any row update | `20261214130000_create_articles.sql:36-50` | Cannot be shown as a correction date |
| HTTP errors are merged | `articleResource.ts`, `invoke` | For public content, refused access or an invalid request looks like a network problem |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:91-94`, `articleHandler.ts:394-395` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:195-208` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| The tool's lists are read whole | `editorial_list`, `editorial_analyses` | Fine at today's size. Analyses may arrive every day, so their list will need paging first. |
| Search has no index | `articles.search_vector` | Fine at today's size; slower as articles grow |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter and related content |
| Contributor language is not marked everywhere | `ArticleView.tsx:193,269` | Screen readers may read a role or biography on an article page in the wrong language |
| Metadata is set in the browser | `src/hooks/useDocumentMeta.ts` | Link previews without JavaScript show only defaults; there is no preview image |
| Two text parsers | `src/domain/articleBody.ts`, `src/editorial/analysisText.ts` | They accept different marks, so text cannot move from an analysis to an article unchanged |
| Retry button is repeated | `ArticleFeedList` and four pages | Changes must be made five times |
| Unused code | `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts` | Small clutter. `Ad.body` is also fetched but never shown. |

The code has no TODO, FIXME or HACK comments. It has two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and two lint suppressions for type declarations in `cypress/support/`.

## Security

- The browser holds only the public anon key and, for an editor, their own session. No secrets are in the repository.
- Public roles can only read. Drafts and scheduled articles are kept out by the read policy, and drafts also by each query.
- Editorial content and received analyses are in a private schema. Each of the tool's functions checks the caller in the database at every request, so a removed editor is refused at once. The tests call every function as a visitor, a stranger and a removed editor.
- New database functions are open to everybody until a migration closes them. The tests catch this for the schema `editorial` and for names that start with `editorial_` or `feed_`, but not for other functions in `public`. A function that gives readers provenance needs its own test.
- Sign-up is closed, and the deploy stops if it is open. There is no two-step verification.
- The deploy gives each secret to single steps only, because `npm ci` and `npx` run other people's code.
- Input is validated before any query. Text is rendered as plain text, never as HTML. Links in articles are limited to safe addresses, and in analyses to https.
- The public site's mapper accepts an image address that starts with `//`, which points to another site. The editor tool refuses such an address.
- The function `articles` accepts calls from any origin and has no rate limit or size limit of its own.
- `netlify.toml` stops other sites from framing any page, and keeps the tool out of search engines. There is no wider content security policy.

### Receiving from other sites

- Anyone can call the function `feed`. It refuses everything that lacks a correct signature or key, with the same answer whatever was wrong, and without reading more than 2,000 bytes.
- Signatures are checked in constant time and bound to a time stamp. A repeat within five minutes changes nothing.
- Content is fetched only from the source's configured https address, without following redirects, and with limits of 10 seconds and 2 MB.
- The function holds the service role key, which can do far more than its six functions. Its small entry file and its tests are the protection.
- Secrets are set by hand. Without one, notifications are refused and the hourly read still works. The monitor cannot tell.
- Received text has been checked for form, not for truth. It must never be shown to readers as verified.
