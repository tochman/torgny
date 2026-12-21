# Developer Scan: compare and restore article versions (US-0609)

## Developer Code Scan Results

Focused scan at commit `f2597576883b844ff22cf1764cc83f4ac5b4420f`. Project files were read only. No test, build or linter was run.

File names below are shortened: `20261216` means `supabase/migrations/20261216090000_editor_tool.sql`, `20261218` `…_analysis_review.sql`, `20261219` `…_perspective_drafts.sql`, `20261221` `…_drafts_as_analysis.sql`, `20261223` `…_article_archive.sql` and `20261224` `…_commons_images.sql`.

### Scan Coverage

**Analyzed deeply** (read in full):

- `supabase/migrations/`: `20261216090000_editor_tool.sql`, `20261223090000_article_archive.sql`, `20261224090000_commons_images.sql`
- `supabase/tests/`: `editor_tool.test.sql`, `article_archive.test.sql`, `commons_images.test.sql`
- `src/editorial/`: `ArticleEditPage.tsx`, `PublishPanel.tsx`, `ArchiveSection.tsx`, `ArchiveSection.test.tsx`, `Dialog.tsx`, `ArticlePreview.tsx`, `stockholmTime.ts`, `ui.tsx`, `paths.ts`, `useLoaded.ts`, `unsaved.ts`, `EditorialApp.tsx`, `session.tsx`, `model.ts`, `AttitudesPage.tsx`
- `src/resources/`: `editorialResource.ts`, `editorialClient.ts`
- `src/test/`: `editorialFactories.ts`, `editorialRender.tsx`
- `src/domain/articleBody.ts`
- `cypress/e2e/editor.cy.ts`
- `docs/epics/EPIC-06-editorial-operations-and-moderation.md`

**Skimmed only** (parts read, or searched):

- `20261218090000_analysis_review.sql`, `20261219090000_perspective_drafts.sql`: the functions that make, compare and publish versions
- `20261220090000_analysis_languages.sql`, `20261221090000_drafts_as_analysis.sql`, `20261222090000_party_attitudes.sql`, `20261217090000_source_analyses.sql`
- `src/editorial/`: `ArticleFields.tsx`, `publishCheck.ts`, `texts.ts`, `ArticleListPage.tsx`, `ArticleEditPage.test.tsx`
- `src/resources/editorialResource.test.ts`, `src/architecture.test.ts`, `src/i18n/`
- `cypress/support/editorialStub.ts`, `package.json`, `package-lock.json`, `vitest.config.ts`, `.github/workflows/`, `docs/FEATURES.md`, `supabase/README.md`

**Left out**: the public pages, the functions `articles`, `feed`, `write-draft` and `commons-images`, the analysis pages, CI details. Their text in the knowledge documents is kept from earlier scans.

### Packages Found

One npm package at the root (`package.json`), private. Runtime packages: two Fontsource fonts, `@supabase/functions-js`, `@supabase/supabase-js`, `react`, `react-dom`, `react-router-dom`. **There is no text comparison (diff) library**, neither as a direct package nor under the name `diff` in `package-lock.json`, and the code has no comparison helper of its own.

### Build System

npm, Node 22, Vite 8, TypeScript 6. CI is `.github/workflows/ci.yml`. A push to `main` deploys, except when only `docs/`, `aidlc/` or `.thadeus/` changed. Database tests run only in the CI job `database`, because this machine has no Docker.

Migrations are named `YYYYMMDDHHMMSS_snake_name.sql`. The newest is `20261224090000_commons_images.sql`, so **the next must sort after it**, for example `20261225090000_…`.

### APIs Discovered

The tool calls `public.editorial_*` with the editor's sign-in. There are twenty-four (`supabase/tests/editor_tool.test.sql:96-100` counts them). None returns a kept version.

| Function | Newest body | What matters here |
|---|---|---|
| `editorial_get` | `20261223:262` | The working version, not the public text or the copies |
| `editorial_save` | `20261224:293-477` | Saves the working version with a revision check |
| `editorial_publish` | `20261219:1012-1103` | Makes the copies (inserts at 1077 and 1087) |
| `editorial_unpublish` | `20261216:884-915` | Records the event without a copy |
| `editorial_discard` | `20261224:480-529` | Replaces the working version with the public one |
| `editorial_archive`, `editorial_restore`, `editorial_delete` | `20261223:332`, `374`, `410` | `restore` here means taking an article out of the archive |

### Frameworks & Libraries

React 19, react-router 7, Tailwind 4, Supabase (Postgres, Auth, Storage, edge functions), Vitest 5 with Testing Library, pgTAP, Cypress 15 with axe.

### Test Coverage

| Kind | Pattern to follow | Must change with a new function |
|---|---|---|
| pgTAP | One file per feature in `supabase/tests/`, in a transaction that is rolled back. Helpers in `pg_temp`: `become`, `article`, `id`, `revision`. | The number twenty-four in `editor_tool.test.sql:98-99`. The access tests (102-130) call every `editorial_*` with nulls by themselves: an editor must be refused by none. |
| Component | Test beside the source, `vi.hoisted` mocks of `editorialResource`, `renderAsEditor`, factories in `src/test/` | The list of mocked functions in `ArticleEditPage.test.tsx:16-34` |
| Resource | `src/resources/editorialResource.test.ts`: exact arguments, mapping, and that no text is logged | A case for each new call |
| Browser | `cypress/e2e/editor.cy.ts`: four widths, both languages, axe | An entry in `functions` in `cypress/support/editorialStub.ts:347-553`. An unknown name answers 404. |

`editor_tool.test.sql:519-528` already checks which copies are kept through a whole life of an article. Coverage floor: 80% of lines in `src/`.

### Code Quality Indicators

- Strict access rules, enforced by tests that find new functions by themselves.
- Every answer from the database is checked field by field in `src/editorial/model.ts`.
- Results are typed outcomes, never exceptions, and nothing an editor writes is logged.
- Shared parts exist for dialogs, confirmation, folding sections, messages, errors and dates.

### Technical Debt Signals

- `editorial_save` and `article_json` have been copied whole into four and five migrations. Changing them again adds one more copy; a separate function avoids it.
- `supabase/README.md:39` still says that nobody can delete an image, and the list of migrations lacks `20261223090000`.
- `src/editorial/texts.ts` holds all texts in both languages in one file of about 1,350 lines.

## Handoff Summary

### Intent-relevant finding

**1. Where versions are stored**

- Table `editorial.article_events` (`20261216:79-96`): `id`, `article_id`, `action`, `actor`, `at`, `publish_at`, `content` (jsonb). Rows are only added.
- `editorial_publish` writes the copies; no trigger does. `editorial.import_articles()` (`20261216:537-566`) wrote the first one for older articles, with the action `imported` and no person.
- A row has a copy when the action is `imported`, `published`, `scheduled` or `changes_published`. It has none for `unscheduled`, `unpublished` and `changes_discarded`.
- **There is no version number.** Only `id` gives the order. A number must be counted among the rows with a copy.
- Who and when: `actor` (name in `editorial.editors`) and `at`. `publish_at` is the date the version was given.
- Changing the time of a scheduled article adds another copy of the same text. A `scheduled` copy may never have been public.
- Ordinary saves keep nothing. A working text that is overwritten is gone.
- All copies are removed when the article is deleted permanently (`20261223:483`).

**2. What a copy contains**

`editorial.content_of` (`20261224:140-159`) gives sixteen fields: `slug`, `language`, `headline`, `standfirst`, `body`, `format`, `sections`, `coverage_area`, `topic`, `contributor_id`, `origin`, `paired_article_id`, `lead_image_url`, `lead_image_alt`, `lead_image_credit`, `lead_image_source_url`. `editorial.published_copy` (`20261218:751-759`) adds `provenance` when there is one.

| Asked about | In the copy? |
|---|---|
| Images | The address, alt text, credit and Commons page. Images in the text, with caption and credit, are part of `body`. The files are not copied, but `editorial_delete` never removes a file that a kept copy of another article uses (`20261223:459-466`). |
| Sources and analysis links | Only as they were shown to readers, in `provenance`. The links in `editorial.article_analyses` and the claims of a draft are not copied. |
| Tags | Sections, topic and coverage area |
| Language, address | Yes, both |
| Contributor, other side of a pair | Only the id, not the name |
| Status, dates, revision | No. The row has `at` and `publish_at`. |

Copies from before `20261224` lack `lead_image_source_url`, and from before `20261218` `provenance`. A missing key means empty.

**3. Who can read it**

The schema `editorial` is closed to the API, with row level security and no policies (`20261216:98-100`). **Editors cannot read kept versions today**; no function returns `content`. An administrator can, in Supabase's SQL editor (`supabase/README.md:213-225`). A new function must start with `editorial.require_editor()`, be `security definer` with an empty `search_path`, be revoked from `public` and `anon`, and be granted to `authenticated`.

**4. Saving and publishing**

- Saving compares `revision` under a row lock (`lock_article`, `20261216:413`). A different revision gives `conflict` with who and when. Other outcomes: `saved`, `problems`, `slug_taken`, `slug_locked`, `origin_protected`, `not_found`.
- Publishing checks the article (`publish_problems`, `20261219:768-827`), keeps the copy, and writes the text to `public.articles`. Changes to a published article reach readers only then.
- Unpublishing sets the public row to draft and leaves the working version as it is.
- An archived article cannot be changed: a trigger refuses it with 22023 (`20261223:104-141`). Its versions can still be read.

**5. The tool**

- Page: `/redaktion/artiklar/:id`, `src/editorial/ArticleEditPage.tsx`. The section "Historik" (`section-history`, lines 685-719) is the natural place. It is shown for archived articles too.
- Resource: a call in `src/resources/editorialResource.ts` through `call()` (line 129), with a mapper in `src/editorial/model.ts`.
- Texts: `src/editorial/texts.ts`, Swedish from line 7 and English from about line 651. Field names exist as `edit.*`; formats, sections, origins and areas in `src/i18n/dictionaries.ts`.
- To reuse: `Dialog` and `ConfirmDialog` (`Dialog.tsx:36, 101`), `Collapsible`, `Message`, `Loading`, `LoadError`, `StateBadge` (`ui.tsx`), `useLoaded`, `ArticlePreview` (shows any content), `moment()` for dates in Swedish time, `parseArticleBody` for the blocks of a text. The list of earlier attitudes (`AttitudesPage.tsx:291-319`) is a model for a list of versions.

**6. Two ways to restore**

| | In the form | In the database |
|---|---|---|
| How | The tool puts the old text in the form as unsaved text. The editor reads it and saves as usual. | A new function replaces the working version, as `editorial_discard` does |
| Gives | The existing revision check, limits, protections and messages. Only a function for reading is new. Nothing is lost until the editor saves. | One step, and the restore can be recorded |
| Costs | The database does not record that a restore was made | Repeats rules from `editorial_save`, and a new action in `article_events_action_check` |

The requirements step should choose. The first needs less.

### Risks / follow-up

1. **The address.** It is locked after the first publication, and an older copy may have another. Keep the current one.
2. **Format and label.** A piece written with AI must keep its format and origin. Its copies from before `20261221` say `editorial`, and saving them gives `origin_protected`. Protected labels must also stay.
3. **External analyses.** Their text cannot be changed by saving, and an old version cannot be published. Restoring should not be offered; comparing can be.
4. **The pair.** `paired_article_id` can point at an article that is gone or not public.
5. **The current version is not always the newest copy.** `20261221:78-82` changed the format of published articles without an event. Compare with `public.articles` or the working version.
6. **Unsaved and unpublished text** is overwritten by a restore, and no copy of it exists. Ask first.
7. **Names already taken**: `editorial_restore`, `restoreArticle`, `ArchiveOutcome` and the texts `restore.*` belong to the archive.
8. **During a deploy** the database is changed before the site, and an older open tool must keep working. A new function and new fields are safe; a changed answer is not.
9. **An earlier decision is reversed**: "the tool does not show the copies" (EPIC-06, Decisions). Update it, the story's status in three places, and `supabase/README.md`, "Recover a text".
10. **The story stays partly open**: linked language versions wait for US-0103.
