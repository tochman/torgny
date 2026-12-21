# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The editor tool, the receipt of analyses and their review have strict access rules that tests enforce. The main weaknesses are repeated lists of allowed values, tables that accept articles the site cannot show when they are entered past the tool, and little that can be tried under real conditions before production. For analyses, the weakness is articles that editors write from them: the link names no version, a new version is not pointed out, and publishing does not look at the analysis. Perspective pieces have all three. For versions of articles, the data is there since the first day of the tool, but nothing reads it, it has no numbers, and older copies differ in form.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers, link previews, and the editor tool with archive, image search, the review of analyses and the attitudes |
| Handlers | `supabase/functions/_shared/*.test.ts` | Articles: every action, validation, hidden drafts, generic 500. Feed: format, signatures, time limits, fetching, the hourly read, a second source. Drafts: the request and its refusals, the prompt, the check of the answer, cost, and the line with its version. Commons images have tests of their own (not read). |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/`; public pages never load the editor tool; only the tool uses `partyAttitudes`; nothing in the site imports the AI library; no file gives a party an attitude |
| Database | `supabase/tests/*.test.sql` | Read policies, no public inserts, constraints, search, sample content. For the tool: who may do what (every `editorial_*` called as a visitor, a stranger, a removed, deleted and blocked user, and an editor, who must be refused by none), saving, publishing, scheduling, unpublishing, discarding and the record with its copies. For the archive: archive, restore, delete, the administrator right, images and the record. For analyses: access, versions, failures, links, withdrawal, the hourly job, decisions, marks, publishing, languages and what readers see. For drafts: access, refusals, budget, locked label and source, and the flag. For the attitudes: the right, versions, conflicts, and a draft started without the new parameter. For Commons: the new field through save, publish and discard, and the shared budget |
| Integration | `editorTool.integration.test.ts`, `feed.integration.test.ts` in `supabase/tests/` | The tool's, the feed's and the writer's own code against a local Supabase, with an invented answer instead of Claude's, from a signed notification to what a reader gets. The tool's test runs until an editor's access is taken away. |
| Browser | `cypress/e2e/` | Homepage, article, section, search, about, contributors, shell, the editor tool and its analyses; axe at 390 and 1440 px on public pages and at every tested width in the tool; no sideways scroll at 320, 834, 1280 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article and `/eu` |

How they run: `checks` runs the unit tests with coverage, `e2e` Cypress, `lighthouse` the speed check, and `database` pgTAP and the integration tests. All four must pass before a deploy. The database jobs need Docker locally; this machine has none, so they run in CI on a pull request.

Patterns for a new test in the tool:

- **Database**: one file for each feature, in a transaction that is rolled back, with helpers in `pg_temp` (`become`, `article`, `id`, `revision`) and ids with a prefix of their own.
- **Component**: the resource is mocked with `vi.hoisted` and `vi.mock`, and the page is rendered with `renderAsEditor` from `src/test/editorialRender.tsx` and data from `editorialFactories.ts`.
- **Browser**: `cy.stubEditorial()` answers in place of Supabase and records every call.

Work that calls another service is tested without the network: `handleFeedRequest` gets `fetch`, the clock, the log, the secrets and the storage from outside. `feed.integration.test.ts` uses the same seam with a fake source and the real database. The writer is tested the same way: no test calls Claude, so how well it follows the line and the attitudes is judged only by the editor who reads the draft.

Gaps:

- The 80% line floor counts `src/` only, not the shared handlers.
- `supabase/functions/articles/index.ts`, with the real queries, is tested before a deploy only by `feed.integration.test.ts`, which calls `get`, `list` with and without a search text, and `home`. Its filters by section, coverage area and language are first tried by the smoke test. It is linted, but `tsconfig.app.json` leaves it out of the type check.
- Neither the smoke test nor the monitor calls `get` or `contributors`.
- The Cypress repository for public content decides what is published once and cannot change. The stand-in for the tool remembers changes, but does not check access or what can be published.
- The kept copies are tested by headline and action only (`editor_tool.test.sql:519-528`). No test checks every field of a copy.
- No test publishes an article of Torgny's own that is linked to a withdrawn analysis. It is possible today.
- No test follows an unpublished article through every public read path (related content of another article, the opposing side, the other language, search, filters, link preview). Each hides it because each query filters published rows, which the handler tests check with their fake repository only.
- Lighthouse collects the accessibility score but does not require one, and nothing limits the size of the bundle.
- Nothing tests text resizing.

Some tests describe the product as it is and fail when it changes on purpose:

- `App.test.tsx`: the homepage does not mention "konto" or "prenumerera".
- `language.test.tsx`: only the language is stored on the device.
- The Cypress shell test: no public page has a disabled button.
- `editor_tool.test.sql`: the tool has twenty-four functions, an editor is refused by none of them, and only two functions in `editorial` can be run by a signed-in person.
- `source_analyses.test.sql`: there are six `feed_*` functions, and receiving a new version changes no article.
- `perspective_drafts.test.sql`: there are five `draft_*` functions, and the whole answers of `draft_material`, of `draft` in an article and of the provenance are compared.
- `editorialLine.test.ts`: each version of the line has a fingerprint (from an earlier scan; how it treats the attitudes now was not re-read).
- `analysis_review.test.sql`: a new version does not mark an article that builds on the analysis as having changed sources.
- `ArticleListPage.test.tsx`: the states and their order in a row.

## Checks

- ESLint with React and TypeScript rules, and strict TypeScript. Both run in CI.
- Prettier is available as a script, but CI does not check formatting.
- Every deploy needs all four check jobs to pass.

## Documentation

The READMEs, API table and design guidelines are good, and comments explain why rather than what. Migrations open with how their parts fit together, and the SQL calls for an administrator are written out in them (`add_editor` in `20261216090000`, `allow_attitudes` in `20261222090000`, `allow_admin` in `20261223090000`). `supabase/README.md` explains the tool, the analyses and their decisions, how to add an editor, how to recover a text, and release and rollback. The migration `20261217090000` explains at its top how to add a source and its secret. These places are out of date:

- `supabase/README.md:39` says that nobody can delete an image. An administrator can since `20261223090000`.
- The list of migrations in `supabase/README.md` lacks `20261223090000_article_archive.sql`.
- `supabase/README.md` says `author_name` is dropped. It is not.
- `supabase/README.md` lists the homepage slots without `editorial` (not re-read on 2026-12-21).
- `README.md` described an older seed with two published articles (from an earlier scan; the file has changed since). There are eight, and one draft.

US-0609 will change two more: "Recover a text" in `supabase/README.md`, and the decision in EPIC-06 that the tool does not show the copies.

## Technical debt

### Versions of an article

Found in the scan of 2026-12-21 for US-0609.

| Issue | Where | Effect |
|---|---|---|
| Kept versions cannot be read in the tool | No `editorial_*` function returns `content`. `editorial.article_events`, `20261216090000_editor_tool.sql:79-100` | An administrator has to find a text with SQL, and an editor pastes it in |
| A version has no number | The same table | A list has to count, and the count changes if rows are left out |
| The same text can be kept several times | `editorial_publish`, `20261219090000_perspective_drafts.sql:1077, 1087`; every `reschedule` adds a copy | A list of versions shows duplicates unless they are left out |
| Copies differ in form | `content_of` in `20261224090000_commons_images.sql:140-159`, `published_copy` in `20261218090000_analysis_review.sql:751-759` | Older copies lack `lead_image_source_url` and `provenance`. A strict mapper would refuse them. |
| The newest copy can differ from what is published | `20261221090000_drafts_as_analysis.sql:78-82` changed the format of published articles without an event | Comparing with the newest copy instead of `public.articles` can mislead |
| Old copies of perspective pieces have a format that can no longer be saved | The same migration, and the protection in `editorial_save` | Copying every field back gives `origin_protected` |
| Overwritten working text is lost | `editorial_save`, `editorial_discard` in `20261224090000_commons_images.sql` | A restore over unpublished changes cannot be undone, so the tool has to ask first |
| The list of actions is closed | `article_events_action_check`, `20261216090000_editor_tool.sql:83` | Recording a restore there needs a changed constraint, and `editorial.last_change` would report it as the latest change |
| "Restore" already means something else | `editorial_restore`, `restoreArticle`, texts `restore.*` | A second meaning needs its own names in code and in the interface |

### Archive and delete

Built in `20261223090000_article_archive.sql`. What remains:

| Issue | Where | Effect |
|---|---|---|
| The tool refuses an unknown state | `ARTICLE_STATES`, `src/editorial/model.ts:59`, and `isState`, line 220 | A new state in `editorial_list` would fail the whole list in a tool that is already open. The archive is a separate field for that reason. |
| A new table that points at an article must be added to the delete | `editorial_delete`, `20261223090000_article_archive.sql:410-493` | No key cascades, so a forgotten table stops every permanent delete |
| Images are linked by text only | `lead_image_url` and the body in both article tables, `article_events.content`, `public.contributors.portrait_url` | "Used only by this article" is worked out by searching every address in every text and copy |
| Pairs are cut without notice | `paired_article_id … on delete set null` in `20261215090000_content_model.sql:64` and `20261216090000_editor_tool.sql:60` | Deleting an article unpairs the other side silently |
| The tool does not know a person's rights | `editorial_me` returns a name only, `20261216090000_editor_tool.sql:571-579`; `session.tsx` | Each page that offers an administrator's action must learn the right from its own answer |
| The editor check is written twice | `editorial.is_editor`, `editorial.is_editor_now` | A change of who counts as an editor, or a new role, must be made in both |

### The editorial line and the attitudes

| Issue | Where | Effect |
|---|---|---|
| The values that stood in code are still in the Git history | Earlier versions of `partyAttitudes.ts`, `editorialLine.test.ts`, notes in `docs/epics/`, AI-DLC records | They are internal by decision but can be read. Removing them from the files does not remove them from the history. |
| The line is still code | `supabase/functions/_shared/editorialLine.ts` | Changing it takes a release. Whether it shall move to the tool is open. |
| The list of parties is written twice | `editorial.parties()` and `attitude_steps()` in `20261222090000`, `partyAttitudes.ts` | A change of party or scale must be made in both |
| The guard against importing the attitudes goes by file name | `src/architecture.test.ts` | If the file is renamed, the check for the public site no longer finds it. The check that the tool uses it then fails, which gives a warning. |

### Analyses and the articles built on them

| Issue | Where | Effect |
|---|---|---|
| A link names no version | `20261217090000_source_analyses.sql:93-105` | Nobody can see which version an article by an editor was written from. For a perspective piece `draft_runs` says it. |
| Readers get the version that is latest at publication | `20261220090000_analysis_languages.sql`, `editorial.provenance` | Except for a perspective piece's own analysis. An article written from an older version says that it builds on the newer one |
| A new version is not pointed out on articles that editors wrote | `20261217090000_source_analyses.sql:168-216`, `391-400`; `20261218090000_analysis_review.sql:236-257` | Only a withdrawal flags. The choice was made so that corrections do not mark every article; US-0707 asks for more. |
| Publishing an own article ignores its analyses | `editorial.publish_problems` | Only the withdrawal of a perspective piece's analysis stops a first publication. Other articles can build on an undecided, rejected or withdrawn analysis without a warning in the publishing step |
| Votes are not received, and document ids are not checked | `feedFormat.ts:57-70`, `136-152` | A claim cannot always be tied to a `dok_id` or a vote |
| Earlier versions of an analysis cannot be seen | `20261218090000_analysis_review.sql:310-363` | They are stored, but no page shows their texts, their times of receipt or what changed. The time that is shown is the first receipt, not that of the shown version. |
| Dropped fields leave no trace | `feedFormat.ts:2` | If a source adds a field, nobody is told. The file as received is not kept. |
| `aiGenerated` is checked but not stored | `feedFormat.ts:268` | That an analysis is made with AI rests on the code, not on the stored record |
| Resolved failures are deleted | `20261217090000_source_analyses.sql:189`, `248` | There is no history of problems with a source |
| A changed file under the same version is ignored | `20261217090000_source_analyses.sql:193-195` | Torgny trusts the source to change the version when the content changes |

### The rest

Line numbers here are from earlier scans and may have moved.

| Issue | Where | Effect |
|---|---|---|
| The tables accept what the site rejects | Checks in the migrations against `src/domain/article.ts:259-310` | The tool checks before it publishes. A row entered directly can still have an empty headline or an unsafe image address, and one such row fails a whole list or the homepage. |
| Slug length differs | No limit in the tables; 200 characters in `articleHandler.ts:220` and in the tool | A longer slug that is entered directly is listed but cannot be opened |
| Allowed values are repeated | Checks in `public.articles` and `editorial.articles`, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding a format or section means a migration for two tables and three code changes. Tests fail when they disagree. |
| Unknown values make the mappers throw | `src/domain/article.ts:288,302,309`, `src/editorial/model.ts`, `src/editorial/analysisModel.ts` | One row with an unknown language, origin, section or coverage area fails a whole list or the homepage. In the tool, so does an unknown state, format or analysis status. On the site an unknown format is only left out. |
| Drafts have no history | `editorial.articles` | Only published versions are copied. An earlier draft cannot be found again. |
| The record belongs to articles only | `editorial.article_events`, `editorial.article_removals` | Nothing else that happens in the editorial work can be recorded there, such as a change of a contributor or a setting |
| Functions are replaced in later migrations | Over twenty functions so far, listed in `code-structure.md`. `article_json` has been replaced five times and `editorial_save` four. | The current text of a function is in the last migration that names it. Each change copies the whole function. |
| Contributors have no record of who saved them | `20261216090000_editor_tool.sql:1079` | The notice about somebody else's change cannot say who |
| Migration dates are ahead of time | Up to `20261224090000_commons_images.sql` | A new migration named after today's date would sort before it. `supabase db push` then refuses it or applies it out of order (platform knowledge). |
| `updated_at` changes on any row update | `20261214130000_create_articles.sql:36-50` | Cannot be shown as a correction date |
| HTTP errors are merged | `articleResource.ts`, `invoke` | For public content, refused access or an invalid request looks like a network problem |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:91-94`, `articleHandler.ts:404-406` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:210-223` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| The tool's lists are read whole | `editorial_list`, `editorial_analyses` | Fine at today's size. Analyses may arrive every day, so their list will need paging first. Drafts made by a job would do the same to the list of articles. |
| Search has no index | `articles.search_vector` | Fine at today's size; slower as articles grow |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter and related content |
| Contributor language is not marked everywhere | `ArticleView.tsx:197,279` | Screen readers may read a role or biography on an article page in the wrong language |
| Two text parsers | `src/domain/articleBody.ts`, `src/domain/analysisText.ts` | They accept different marks, so text that an editor copies from an analysis to an article loses some |
| Retry button is repeated | `ArticleFeedList` and four pages | Changes must be made five times |
| Unused code | `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts` | Small clutter. `Ad.body` is also fetched but never shown. |

Link previews now come from a Netlify edge function (`src/preview/edge.ts`), so the earlier note that previews without JavaScript show only defaults no longer holds for articles and contributors.

The code had no TODO, FIXME or HACK comments when last counted. It had two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and two lint suppressions for type declarations in `cypress/support/`. `src/preview/linkPreview.ts:261` carries one `ponytail:` note: the tags are found with regular expressions as `index.html` writes them.

## Security

- The browser holds only the public anon key and, for an editor, their own session. No secrets are in the repository.
- Public roles can only read. Drafts and scheduled articles are kept out by the read policy, and drafts also by each query.
- Editorial content and received analyses are in a private schema. Each of the tool's functions checks the caller in the database at every request, so a removed editor is refused at once. The tests call every function as a visitor, a stranger and a removed editor.
- Kept versions can hold texts that have been taken down or that were scheduled and never public. A function that returns them must have the same check, and nothing of them may be logged.
- A right beyond being an editor is checked in the database by the function that needs it, not in the tool. `remove_editor` takes the rights away together with the access, so they do not return if the person is added again.
- An administrator can remove only image files that a permanent delete has listed.
- Provenance is copied to the public table without notes, editors' names or attitudes. A test checks it.
- New database functions are open to everybody until a migration closes them. The tests catch this for the schema `editorial` and for names that start with `editorial_`, `feed_` or `draft_`, but not for other functions in `public`. Functions for another job need a test of their own.
- Sign-up is closed, and the deploy stops if it is open. There is no two-step verification, which matters more now that an administrator's account can delete for good.
- The deploy gives each secret to single steps only, because `npm ci` and `npx` run other people's code.
- Input is validated before any query. Text is rendered as plain text, never as HTML. Links in articles are limited to safe addresses, and in analyses to https.
- The public site's mapper accepts an image address that starts with `//`, which points to another site. The editor tool refuses such an address, and the link preview uses only images on the site or in the bucket.
- The function `articles` accepts calls from any origin and has no rate limit or size limit of its own.
- `netlify.toml` stops other sites from framing any page, and keeps the tool out of search engines. The preview function sets the same framing headers on its answers. There is no wider content security policy.
- An unpublished article cannot be told from one that never existed: the content API answers 404 for both, and the link preview gives both the general preview without a canonical address. An uploaded image stays reachable at its address after its article is taken down.

### Receiving from other sites

- Anyone can call the function `feed`. It refuses everything that lacks a correct signature or key, with the same answer whatever was wrong, and without reading more than 2,000 bytes.
- Signatures are checked in constant time and bound to a time stamp. A repeat within five minutes changes nothing.
- Content is fetched only from the source's configured https address, without following redirects, and with limits of 10 seconds and 2 MB.
- The function holds the service role key, which can do far more than its six functions. Its small entry file and its tests are the protection.
- Secrets are set by hand. Without one, notifications are refused and the hourly read still works. The monitor cannot tell.
- Received text has been checked for form, not for truth. It must never be shown to readers as verified, and never be followed as instructions by a model that reads it.
