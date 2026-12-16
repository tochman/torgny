# Developer Scan: attitudes to the parties (US-0713)

Focused scan at commit d66acdebd4e5beb21b049ba1b091d0c81d567650. Project files were read only, and nothing was run. The attitudes themselves are not repeated here: they stand in `supabase/functions/_shared/partyAttitudes.ts`.

Short names for migrations: `1216` = `20261216090000_editor_tool.sql`, `1218` = `20261218090000_analysis_review.sql`, `1219` = `20261219090000_perspective_drafts.sql`, `1220` = `20261220090000_analysis_languages.sql`, `1221` = `20261221090000_drafts_as_analysis.sql`. Functions for the writer are in `supabase/functions/_shared/`, the tool in `src/editorial/`.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply** (read in full):
  - `supabase/functions/_shared/editorialLine.ts`
  - `supabase/functions/_shared/partyAttitudes.ts`
  - `supabase/functions/_shared/draftPrompt.ts`
  - `supabase/functions/_shared/draftHandler.ts`
  - `supabase/functions/write-draft/`
  - `supabase/migrations/20261216090000_editor_tool.sql`
  - `supabase/migrations/20261219090000_perspective_drafts.sql`
  - `supabase/migrations/20261220090000_analysis_languages.sql`
  - `supabase/migrations/20261221090000_drafts_as_analysis.sql`
  - `supabase/tests/editor_tool.test.sql`
  - `supabase/tests/perspective_drafts.test.sql`
  - `supabase/tests/analysis_languages.test.sql`
  - `src/editorial/`: `EditorialApp.tsx`, `paths.ts`, `useLoaded.ts`, `unsaved.ts`, `session.tsx`, `sessionContext.ts`, `ui.tsx`, `Dialog.tsx`, `fieldProblems.ts`, `model.ts`, `ContributorsPage.tsx`, `ContributorsPage.test.tsx`, `ContributorDialog.tsx`, `ArticleEditPage.tsx`, `DraftPanel.tsx`, `AnalysisDraft.tsx`
  - `src/resources/editorialResource.ts`
  - `src/resources/editorialClient.ts`
  - `src/domain/editorialLine.ts`
  - `src/pages/EditorialLinePage.tsx`
  - `src/architecture.test.ts`
- **Skimmed only**:
  - `supabase/functions/_shared/`: `draftRepository.ts`, `claudeWriter.ts`, `draftFormat.ts`, `draftTestData.ts` and the tests `editorialLine`, `draftPrompt` and `draftHandler`
  - `supabase/migrations/20261217090000_source_analyses.sql` and `20261218090000_analysis_review.sql`
  - the other files in `supabase/tests/`
  - the rest of `src/editorial/` (`texts.ts`, `analysisModel.ts`) and of `src/resources/`
  - `src/domain/article.ts`, `src/components/ArticleSources.tsx`, `src/pages/EditorialLinePage.test.tsx`, `src/i18n/dictionaries.ts`, `src/test/`
  - `cypress/support/editorialStub.ts`, `cypress/e2e/editor.cy.ts`
  - `.github/workflows/`, `supabase/README.md`, `supabase/config.jsonc`, `docs/epics/`, `docs/FEATURES.md`, `package.json`, `package-lock.json`
- **Left out**: `node_modules/`, `dist/`, coverage reports, and AI-DLC's own install

### Packages Found

- `torgny` — one npm package — TypeScript — site, editor tool, tests
- `supabase/functions/{articles,feed,write-draft}` — three edge functions — TypeScript on Deno — each with its own `deno.json`

### Build System

- **Type**: npm with Vite; Supabase CLI for database and functions
- **Config Files**: `package.json`, `vite.config.ts`, `vitest.config.ts`, `tsconfig*.json`, `supabase/config.jsonc`
- **Build Dependencies**: `src/domain/editorialLine.ts` re-exports the line from `supabase/functions/_shared/editorialLine.ts`, so that file is in the site's bundle

### APIs Discovered

- Database functions for the tool — `public.editorial_*` — 19
- Database functions for the writer — `public.draft_*` — 5, for the service role alone
- Edge function `write-draft` — `POST`, with the editor's sign-in

### 1. How the line and the attitudes travel to the writer

| Step | Where |
|---|---|
| The line: one constant with `version` 2 and `approvedOn` | `editorialLine.ts:34-36`. Readers get the whole file, so the attitudes must never be in it (`:3-7`). |
| The attitudes: one constant with a list of finished lines for each language, without a version of its own | `partyAttitudes.ts:9` |
| The entry gives the handler the line | `write-draft/index.ts:54` |
| The handler does not know of the attitudes. The prompt imports them itself. | `draftPrompt.ts:8`, used in `:112` inside `<party_attitudes>` |
| Order of one request: sign-in, `draft_material`, key, approved line, **prompt made**, size, highest cost, `draft_start`, answer, then writing in the background | `draftHandler.ts:133-172` |
| The background work gets the finished prompt and never reads anything again | `draftHandler.ts:170`, `:175-214` |
| The line's version is sent to `draft_start` and stored | `draftHandler.ts:161`, `draftRepository.ts:34`, `1219:33`, `1219:261` |

- **Moment**: the text is fixed at the request, **before** `draft_start`. So a draft that is being written already keeps what it started with. To keep that, a stored attitude must be read before `writingRequest` and its version given to `draft_start`.
- It cannot be read after `draft_start` as the code stands: the highest cost, which `draft_start` checks against the budget, is counted from the finished prompt (`draftHandler.ts:163`).
- `draft_material` (`1219:190-216`) is the natural carrier: it is called first, checks the editor, stores nothing, and is the only read before the prompt. A change between it and `draft_start` is harmless if the version that is recorded is the one that came with the text.
- **Where the version is seen today**:
  - `editorial.draft_runs.line_version`, required (`1219:33`)
  - `editorial.article_json` gives it to the tool as `draft.line_version` (`1219:687`), but `toWrittenDraft` in `model.ts:259-285` drops it. **No page shows it**, not even `DraftPanel.tsx`.
  - `editorial.provenance` copies it to `public.articles.provenance` as `ai.line_version` at publication (`1220:108`). Anybody can read that column through the API. The site turns it into "Written with the help of AI" only (`src/domain/article.ts:492`).
- The line's version covers the attitudes too (the comment in `partyAttitudes.ts:4-6`). With attitudes in the database, the two need versions of their own.
- The list of texts is per language. The prompt shows one line for each party in the language of the draft.

### 2. The private schema and its functions

**Protection**

- Schema `editorial` is not exposed, its tables have row security without policies, and no role has rights on them (`1216:4-10`, `:98-100`; new tables `1219:93-94`). Not even `service_role` can read a table.
- `editorial.require_editor()` (`1216:127`) is the first thing in every function. It raises 42501, which becomes HTTP 403 (401 without sign-in). `editorial.is_editor()` (`1216:106`) looks at `editors` and `auth.users` at each request.
- For the service role `auth.uid()` says nothing, so the editor's id is a parameter that is checked with `editorial.is_editor_now(p_user)` (`1219:100`).

**A function for the tool** (model: `editorial_save_contributor`, `1216:994-1093`)

- `security definer`, `set search_path = ''`, one JSON value as answer, `stable` when it only reads
- Results are `{"outcome": …}` with status 200: `saved` with the row, `conflict`, `problems` (a list of `field`, `reason`, `detail`), `not_found`
- `raise … errcode '22023'` or `'22004'` is for what the tool can never send
- `editorial.line()` (`1216:202`) cleans a one-line field
- A refused check constraint is caught and raised again without the row, since Postgres writes the whole row to its log (`1216:789-792`). The same would apply to attitudes.
- Grants: `revoke execute on all functions in schema editorial from public` again in each migration (`1216:1109`, `1219:1153`), then `revoke … from public, anon` and `grant … to authenticated` by name (`1216:1113-1135`, `1219:1171-1179`)

**A function for the writer** (model: `draft_*`)

- The same form, but `revoke … from public, anon, authenticated` and `grant … to service_role` (`1219:1155-1169`)

**Locking and sending again**

- The row is taken `for update` before it is compared (`1216:1011`, `lock_article` `1216:413`). `draft_start` locks the analysis and then the budget (`1219:241`, `:247`). `pg_advisory_xact_lock` guards addresses (`1216:656`). With a first version there is no row to lock: use the one-row table as in `draft_budget` (`1219:81-87`) or an advisory lock.
- The same save sent again after a lost answer is `saved`, not a conflict: for contributors when the content is the same (`1216:1073-1078`), for articles when the same editor saved last and the content is the same (`1219:916-921`, `:941-946`)
- `article_events` (`1216:79-94`) is the model for a record where rows are only added. It belongs to articles and cannot be used here.

**Newest definitions that this work could have to change**

| Function | Newest | Change |
|---|---|---|
| `public.draft_material` | `1219:190`, the only one | To carry the attitudes and their version |
| `public.draft_start` | `1219:223`, the only one | To record the version |
| `editorial.article_json` | `1219:632`, the third | To show which version a piece was written from |
| `editorial.provenance` | `1220:31`, the third | None is needed |
| `public.draft_finish` | `1221:6`, the third | None is needed |

Others that were replaced: `publish_problems` `1219:768`, `editorial_list` `1219:717`, `editorial_save` `1219:831`, `editorial_publish` `1219:1012`, `editorial_link_analysis` `1219:1107`, `editorial_prepare_analysis` `1220:136`.

- `create or replace` with one more parameter makes a **second** function beside the old one. A call that fits both then fails. Drop `draft_start` first and give the new parameter a default, so that the `write-draft` that is live until the functions are deployed, with its seven arguments, still works. The grants must be given again.
- Existing rows in `draft_runs` have no version of the attitudes. A new column must allow that. Version 1 of the line had the attitudes in its text, and version 2 is the first with the separate file (`editorialLine.test.ts:6-13`).

### 3. How the tool finds out that somebody else has changed something

| What | Articles | Contributors |
|---|---|---|
| Marker | `revision`, a number that goes up (`1216:65`) | `updated_at`, from a trigger. Kept as text in the browser, since a `Date` loses decimals (`model.ts:143`). |
| Answer | `editorial.conflict` (`1216:438`): `outcome`, `changed_at`, `changed_by` | The same form, but `changed_by` is always null (`1216:1079`): nobody records who saved |
| On the page | `ConflictNotice` (`ArticleEditPage.tsx:45-94`): who and when, "Copy my text", "Load the newer version" after a question. What is written stays. | A line of text in the dialog (`ContributorDialog.tsx:81`). The form stays open; closing it loads the list again (`ContributorsPage.tsx:66-70`). |

The type `Conflict` (`model.ts:154`) and `readOutcome` (`model.ts:421`) fit a third kind. US-0713 also asks who changed it last and when on the page itself, so the article way, with a version number and the editor's id, is the closer model. `ConflictNotice` is not exported and takes an article's content.

### 4. How a page is added to the tool

1. `paths.ts`: an address under `/redaktion`
2. `EditorialApp.tsx:68-78` a `NavLink`, and `:158-165` a `Route`. Addresses are Swedish.
3. `texts.ts`: every key in both `sv` (from line 7) and `en` (from line 527); the type checker requires both. Fill-in values are written `{name}`. Public dictionaries are not touched.
4. `editorialResource.ts`: one function for each call through `call(name, args, map)` (`:111`). It gives a typed `Result` and logs only status and code.
5. `model.ts`: types and a mapper that throws `InvalidAnswerError` with the field's name and never its content
6. The page: `useLoaded(request)` with a function that never changes, `LoadError`, `Loading`, `PageTitle`, `Button`, `Field`, `Message`, `ProblemList` from `ui.tsx`. Every request goes through `useSession().run`.
7. Unsaved changes: a page uses `useUnsavedWarning(hasUnsaved)` (`unsaved.ts:26`), which covers links, back and forward, signing out, reloading and closing. A dialog asks by itself with `tool.leave` (`ContributorDialog.tsx:51-53`).

- `ContributorsPage` with `ContributorDialog` is the nearest list with a form. `ArticleEditPage` is the nearest with everything on one page, "unsaved" state and a conflict notice.
- `ContributorsPage` ignores a 403 itself: `session.tsx:84-95` shows the page for accounts without access.
- Nothing polls except `AnalysisDraft.tsx:119-123`, every 5 seconds while a draft is being written.
- The frame's menu wraps on narrow screens (`EditorialApp.tsx:68`). `cypress/e2e/editor.cy.ts` checks widths and accessibility.

### 5. Tests that count or list, and the stand-ins

| Test | What it fixes |
|---|---|
| `editor_tool.test.sql:96-100` | Exactly **19** functions named `editorial_*` |
| `editor_tool.test.sql:54-129` | Calls each with only nulls, as six kinds of people. Everybody but an editor must be refused, so the editor check must come before every other check. New ones are included by themselves. |
| `editor_tool.test.sql:132-165` | No role can use a table in `editorial`; row security is on; `is_editor` is the only function there that can be run; fixed search path, and nothing for `anon` |
| `editor_tool.test.sql:11` | `plan(104)`; a new test changes the number. Also `perspective_drafts` 63, `analysis_languages` 13. |
| `perspective_drafts.test.sql:171-179` | The exact **five** `draft_*` functions and their role. A sixth fails it. |
| `perspective_drafts.test.sql:103`, `:191`; `analysis_languages.test.sql:64-65` | Call `draft_start` with seven arguments by position |
| `perspective_drafts.test.sql:218-222` | The exact answer of `draft_material`. One more field fails it. |
| `perspective_drafts.test.sql:280-284` | The exact fields of `draft` in an article, without `claims` and `analysis` |
| `perspective_drafts.test.sql:329-335` | The exact provenance that readers get |
| `draftHandler.test.ts:60-64`, `:86-90` | What `material` gives and what `start` is called with |
| `draftPrompt.test.ts:32-37` | Reads the constant `PARTY_ATTITUDES` |
| `feed.integration.test.ts:164-182`, `:233` | Runs the handler against the real local database. If a draft needs stored attitudes, this test must first store invented ones. So must `perspective_drafts` and `analysis_languages` if the database refuses without them. |

Not covered by a test of its own: a new name in `public` that starts with neither `editorial_` nor `draft_` nor `feed_`.

Stand-ins: `cypress/support/editorialStub.ts:330` has one entry for each `editorial_*` function. An unknown name answers 404 (`:559`), so a new page needs an entry. `write-draft` is at `:565` and always starts. Component tests replace `editorialResource` with `vi.mock` and use `src/test/editorialRender.tsx` and `editorialFactories.ts`.

### 6. Constraints

- `src/architecture.test.ts:78-83`: nothing in `src/` may import a file named `partyAttitudes`. If the file is removed, the test passes without checking anything.
- `src/architecture.test.ts:40`, `:61`: Supabase only in `src/resources/`; nothing public imports the tool. The tool's code is loaded on demand but is still a public file: names of parties and of the steps on a scale may stand in it, the attitudes may not.
- `editorialLine.test.ts:22-26`: a fingerprint of the line **and** the attitudes for each version. Without the constant, what is hashed changes, so version 2 needs a new fingerprint or the test a new form. `:32-55` has every attitude in clear text and must go. `:57-63` takes the names of the parties from the constant.
- `draftHandler.ts:155`: a line that is not approved stops drafts. A state "no attitudes yet" needs an answer of its own: an unknown `outcome` makes the tool say `invalid_data` (`analysisModel.ts`, `DRAFT_ANSWERS`), so it is added there, in `REFUSED` in `AnalysisDraft.tsx:17-27` and in `texts.ts`.
- **The repository is public.** Values in a migration, a seed, a test or a stand-in are published. So the first values cannot come with the release: somebody has to enter them in the tool or the SQL editor afterwards, and until then the writer has none.
- Migration names must sort after `20261221090000`.
- Order of a release: migrations, then edge functions, then the site (`ci.yml`). The old `write-draft` and the old tool work against the new database for a while.

### Frameworks & Libraries

- React 19, react-router-dom 7, Vite 8, Tailwind 4 — site and tool
- `@supabase/supabase-js` 2 — tool and functions
- `@anthropic-ai/sdk` 1 (1.21.0 locked) — the writer, development dependency in `package.json`, imported by Deno in production
- PostgreSQL 17 with pgTAP

### Test Coverage

- **Test Directories**: `src/`, `supabase/functions/_shared/`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest, Testing Library, pgTAP, Cypress with axe
- **Coverage Config**: 80% of lines in `src/` (`vitest.config.ts`)

### Code Quality Indicators

- **Linting**: ESLint and strict TypeScript, both in CI
- **CI/CD**: `.github/workflows/ci.yml` and `monitor.yml`
- **Documentation**: `supabase/README.md` describes drafts and says how the attitudes are changed today (line 111). That text must follow this work.

### Technical Debt Signals

- The version that a piece was written from is recorded but shown nowhere (`model.ts:259`)
- `is_editor` and `is_editor_now` are the same rule twice (`1216:106`, `1219:100`)
- A function that is replaced is copied whole in a new migration; `article_json` would get its fourth copy

## Handoff Summary

- **Intent-relevant finding**: a draft's prompt is finished before `draft_start` (`draftHandler.ts:157-164`), and the attitudes come from an import in `draftPrompt.ts:8`. If `draft_material` gives the attitudes with a version and `draft_start` records it, most of the story's behaviour follows: a change applies from the next draft, a running draft is not touched, and each piece can be traced. Nothing that readers see needs to change.
- **Risks / follow-up**:
  - The attitudes have been public already: version 1 of the line was shown on the site, and the Git history has both. This story can take them out of the current files only. Besides `partyAttitudes.ts` and `editorialLine.test.ts` they are in the notes of US-0711 in `docs/epics/EPIC-07-political-intelligence-and-analysis.md`, partly in `docs/epics/OPEN-QUESTIONS.md:41`, and in the AI-DLC records of `261216-perspective-drafts` and `261215-analysis-review-provenan`. The product owner should say how far "not in the public source code" goes.
  - New AI-DLC records are committed too. Requirements, plans and tests for this work must name no values.
  - Keep the version of the attitudes out of `public.articles.provenance`.
  - Decide who enters the first values, when, and what `write-draft` answers until then.
  - Open in the story: may every editor change them, or the product owner only? There is one role today, so the second needs something new.
  - If a draft's instructions are ever stored or logged, the attitudes go with them. Today neither happens: logs hold ids and reasons only.
