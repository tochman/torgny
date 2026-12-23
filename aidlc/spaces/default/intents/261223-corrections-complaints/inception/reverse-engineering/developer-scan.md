## Developer Code Scan Results

Focused scan for US-0607 (manage corrections and complaints), 2026-12-23, commit e7714735ece5d416c42b065d36bd9067a7952924. Project files were read only; nothing was run. Findings are ordered by the eight questions in the brief. Migrations are named by their number: `20261216` means `supabase/migrations/20261216090000_editor_tool.sql`, and so on.

### Scan Coverage

- **Analyzed deeply**:
  - Reader side: `src/pages/ArticlePage.tsx`, `src/pages/AboutPage.tsx`, `src/pages/AboutPage.test.tsx`, `src/components/ArticleView.tsx`, `src/components/ArticleMeta.tsx`, `src/components/ArticleLabels.tsx`, `src/components/ArticleSources.tsx`, `src/components/RelatedContent.tsx`, `src/domain/article.ts`, `src/resources/articleResource.ts`, `src/resources/useArticle.ts`, `src/app/contact.ts`, `src/app/navigation.ts`, `src/app/SiteFooter.tsx`, `src/i18n/dictionaries.ts`, `src/i18n/language.ts`, `src/i18n/LanguageProvider.tsx`
  - Editor tool: in `src/editorial/`: `ArticleEditPage.tsx`, `TranslationLink.tsx`, `ArchiveSection.tsx`, `Dialog.tsx`, `ui.tsx`, `fieldProblems.ts`, `stockholmTime.ts`, `useLoaded.ts`, `unsaved.ts`, `paths.ts`, `sessionContext.ts`, `EditorialApp.tsx`, `VersionsDialog.tsx`, `versions.ts`, `model.ts`, `PublishPanel.tsx`, `ArticlePreview.tsx`; `src/resources/editorialResource.ts`, `src/resources/editorialClient.ts`, `src/resources/supabaseClient.ts`
  - Backend: `supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`, `supabase/functions/feed/index.ts`, `supabase/functions/write-draft/index.ts`, `supabase/functions/commons-images/index.ts`, `supabase/README.md`, and the migrations `20261216090000_editor_tool.sql`, `20261223090000_article_archive.sql`, `20261225090000_article_versions.sql`, `20261226090000_article_translations.sql`, `20261227090000_reader_language.sql`
  - Tests and stand-ins: `supabase/tests/editor_tool.test.sql`, `supabase/tests/article_translations.test.sql`, `supabase/tests/article_versions.test.sql`, `supabase/tests/reader_language.test.sql`, `src/architecture.test.ts`, `src/test/factories.ts`, `src/test/editorialFactories.ts`, `src/test/editorialRender.tsx`, `src/test/render.tsx`, `src/test/setup.ts`, `cypress/support/editorialStub.ts`, `cypress/support/commands.ts`, `cypress/support/e2e.ts`, `cypress/e2e/about.cy.ts`
  - Documents: `docs/FEATURES.md`, `docs/epics/EPIC-01-editorial-publishing.md`, `docs/epics/EPIC-06-editorial-operations-and-moderation.md`, `docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md`, `docs/epics/OPEN-QUESTIONS.md`
- **Skimmed only** (`docs/legal/ansvarig-utgivare.md` was read whole, but is listed as shallow in the store): `docs/legal/ansvarig-utgivare.md`, `src/editorial/texts.ts`, `src/components/ArticleView.test.tsx`, `src/i18n/language.test.tsx`, `src/resources/useArticle.test.tsx`, `src/preview/linkPreview.ts`, `src/components/home/`, `supabase/functions/_shared/feedHandler.ts`, `draftHandler.ts` and `commonsHandler.ts` in the same folder, migrations `20261214130000`, `20261217090000`, `20261218090000`, `20261219090000`, `20261224090000`, `supabase/tests/article_archive.test.sql`, `supabase/config.jsonc`, `cypress/support/inMemoryRepository.ts`, `cypress/e2e/home.cy.ts`, `docs/epics/EPIC-02-contributor-publishing.md`, `docs/epics/EPIC-05-discovery-and-personalization.md`, `docs/epics/EPIC-07-political-intelligence-and-analysis.md`, `.github/workflows/ci.yml`
- **Left out**: `node_modules/`, `dist/`, AI-DLC's own install (`.claude/`, `aidlc/`), `.thadeus/`

### 1. The reader's article page

- **Path of the data**: `public.articles` -> `findPublishedBySlug` with `ARTICLE_COLUMNS` (`supabase/functions/articles/index.ts:26-29`) -> `handleGet` (`articleHandler.ts:459-503`) -> `getArticleBySlug` -> `toArticle` (`src/domain/article.ts:544`) -> `useArticle` -> `ArticlePage.tsx` -> `ArticleView`. The function reads with the anon key, so it cannot reach the schema `editorial`.
- **One request, four lookups in parallel**: contributor, opposing side, the same external analysis in the other language, and the translation link. 404 is the same for unknown and unpublished.
- **Dates**: one is shown, `published_at`, in the byline (`ArticleView.tsx:230-238`, test id `article-date`), as a long Swedish-time date. `updated_at` is fetched and mapped as a required field (`article.ts:164, 555`), but `ViewedArticle` leaves it out (`ArticleView.tsx:23-29`) and nothing shows it. It changes on every row update (`20261214130000_create_articles.sql:36-50`), so it does not say when the content was corrected.
- **Updates and corrections**: the page has nothing about either. The only related words are the source's own published and changed dates in the box on an external analysis (`ArticleSources.tsx`, `sources.changedOn`). Riksdagsmonitor's reasons for its corrections are shown in the tool only (`AnalysisPage.tsx:273-276`).
- **Order on the page** (`ArticleView.tsx:405-443`): hero, byline, opposing side, other language of an analysis, translation line, statement (analysis or AI), body, sources, author box. `RelatedContent` stands outside the `<article>` (`ArticlePage.tsx:24-30`).
- **Language versions** are separate articles with their own id, address, text and dates. `translation` (own articles) and `language_version` (external analyses) come with `get`. `get` ignores the reader's language.
- **External analyses** are rows with origin `external_analysis`, no contributor, and `provenance.analysis`. Their text is locked in the tool: `editorial_save` refuses changes to headline, standfirst, body, language, format, contributor and origin (`20261224090000:343-350`). A corrected text can only come as a newer version from the source.
- A field that an older function lacks is treated as absent (`toTranslation`, `toLanguageVersion`, `toProvenance`).

### 2. Publishing and versions

- **Save** changes only the working version and keeps no copy. **Publish** has four actions (`20261219090000_perspective_drafts.sql:1012-1102`):

| What the editor does | `published_at` | Record in `article_events` |
|---|---|---|
| Publish a draft, also one that was published before | now | `published` with a copy |
| Publish changes (`update`) | unchanged | `changes_published` with a copy |
| Schedule, change the time | the chosen time | `scheduled` with a copy |
| Unpublish, archive | null | `unpublished` or `unscheduled`, no copy |
| Discard | unchanged | `changes_discarded`, no copy |
| Delete (administrator, archived only) | row gone | all events and copies deleted |

- **The original date is lost to readers after a republish.** `first_published_at` is kept in `editorial.articles` only (`20261216:67`, set at `20261219090000:1099`). EPIC-06 decided it: "Publishing again after unpublishing counts as a new publication with a new date."
- **What the history can tell**: each publication has its copy, but the tool compares a chosen copy only with the text in the form (`VersionsDialog.tsx`, `Comparison` with `current={content}`), not two copies with each other. Nothing tells why, or whether a change was material: `article_events` has no reason or note, and its list of actions is closed by a check (`20261216:79-92`). `editorial.last_change` reports every event except `imported` as the latest change, so a new kind of event there would show in the tool.
- **What the history does not prove**: a scheduled copy may never have been public, a changed time makes a duplicate, and one migration changed published rows without an event (`20261221090000:78-82`).
- **Who can read it**: signed-in editors only, through `editorial_versions` (`20261225:17-51`). Readers get nothing.
- **Unpublish asks for no reason**; archive, restore and delete have an optional one in `editorial.article_removals`, which has no foreign key and outlives the article.

### 3. The pattern for new editor data

`article_translations` (`20261226`) is the closest model for something beside an article; the archive (`20261223`) for reasons and rights.

- **Table** in `editorial`, row security on, no policies. It either cascades from `editorial.articles` or must be named in `editorial_delete`, which names each table it clears (`20261223:410-498`). Records are add-only elsewhere.
- **Rights**: each `public.editorial_*` function is `security definer`, has `search_path = ''` and starts with `editorial.require_editor()` (42501, which the tool shows as "no access"). A further right answers `not_allowed` (`is_admin_now`, `20261223:206`).
- **Conflicts**: functions that change the article take `p_revision`, lock with `editorial.lock_article` and answer `editorial.conflict(w)`. Things beside the article (translations, links to analyses) apply at once without a revision. `editorial_decide` compares the version read instead, and stores an identical decision sent twice only once (`20261218090000:387-438`).
- **Validation**: field problems as `{field, reason, detail}` in `problems`, with texts `problem.<field>.<reason>`; impossible values raise 22023. Free text: `editorial.removal_reason` is one line of at most 1,000 characters; the note in `editorial_decide` keeps line breaks and is at most 2,000.
- **Who and when**: `marked_by`/`marked_at`, `decided_by`/`decided_at`, `actor`/`at`, always from `require_editor()` and `now()`. The record cannot name a person who is not an editor: the columns refer to `editorial.editors`.
- **Archived articles**: a trigger refuses changes on three named tables only (`20261223:104-142`). A new table needs its own check, as `editorial_set_translation` has.
- **Grants**: the end of each migration revokes from `public, anon` and grants to `authenticated`.
- **Two ways out to readers**:
  - *At once*: `public.article_translations(p_ids)` (`20261226:273-298`), `security definer`, open to `anon`. Its own check that the article is public is the only guard.
  - *At publication*: `editorial.release` copies `editorial.provenance(...)` to `public.articles.provenance`. A change there marks the article as changed until it is published again.
- Every column of a published row in `public.articles` is readable with the anon key.

### 4. The editor tool's screens

- **Edit page** (`ArticleEditPage.tsx:701-890`): two columns. Right column, from the top: `PublishPanel` (sticky), then folding `Collapsible` sections: details (748), AI draft (760), source analysis (780), language versions with `TranslationLink` (796-806), history with the record and the button to `VersionsDialog` (808-862). Last, apart from the rest, `ArchivedPanel` or `ArchiveSection` (864-885).
- `TranslationLink` is not shown before the first save or on an external analysis (`linkable`, 373). It stays visible but locked on an archived article.
- **Publish panel**: "Publicera ändringar" sends `update` directly, without a question. Discard, unpublish and publish-again ask through `ConfirmDialog`.
- **Menu** (`EditorialApp.tsx:77-97`): Articles, Analyses, Contributors, Attitudes. Routes at 188-196. The article list has the filter "Behöver åtgärd" for things that need attention.
- **To reuse**: `Dialog`, `ConfirmDialog` (takes extra fields as children), `ReasonField`; from `ui.tsx` `Button`, `Field`, `ProblemList`, `Message`, `LoadError`, `Loading`, `ListPage`, `AttentionLabel`, `Collapsible`; `useFieldErrors`; `useTexts()` with `text`, `moment` and `problem`; `useLoaded` (`replace` takes over an answer); `session.run`; `readOutcome` in `model.ts`; `fromSwedishTime`. `useUnsavedWarning` is held by the page for the article's form; a dialog must ask by itself, as `ContributorDialog` does.
- **Words already taken**: "Rättad" and "Rättelser" (`src/editorial/texts.ts:586, 630-631`) stand for changes that a source made to an analysis it sent, not for Torgny's own articles.
- **Preview**: `ArticlePreview.tsx` builds a `ViewedArticle` itself, so a new thing on the reader's page is missing there until it is passed on.

### 5. Contact today

- **One address**: `CONTACT_EMAIL` in `src/app/contact.ts:5`. The deploy stops only on a placeholder.
- **The way there**: "Kontakt" / "Contact" in the footer -> `/om-torgny#kontakt` -> a `mailto:` link without subject (`AboutPage.tsx:64-77`). Nothing on an article page leads there except the common footer, and the message does not say which article it is about.
- **The text** (`dictionaries.ts:204, 406`): "Har du en fråga, ett tips eller en rättelse? Skriv till oss." / "Do you have a question, a tip or a correction? Write to us." The About texts are marked as approved wording that only the product owner may change. `AboutPage.test.tsx` repeats them and forbids words such as "anonym" and "källskydd".
- **Not found anywhere in the site, functions or migrations**: a form for readers other than search, sending of e-mail, writing to the database without sign-in, rate limit, captcha, honeypot. `supabase/config.jsonc` only has the CLI's commented examples for sign-in mail.
- **What a person who is not signed in can call**:

| Entry | Guard |
|---|---|
| Function `articles` | Read only, with the public key. Input is validated. No limit of rate or size, any origin. |
| Function `feed` | Signature with a time stamp, or a key; reads at most 2,000 bytes (`feedHandler.ts:19, 142-187`); 401 for everything else |
| Functions `write-draft`, `commons-images` | Reachable, but each asks Supabase Auth and the database for an editor first: 401 or 403; at most 1,000 and 2,000 bytes |
| Database functions for `anon` | `search_articles`, `article_filter_options`, `search_contributors`, `search_words`, `article_translations`, `language_versions`, `articles_for_reader`. All read. |
| Tables | `select` on `articles`, `contributors` and `ads` through read policies. No write policy exists. |

- **Errors on the public site**: `invoke` in `src/resources/articleResource.ts:76-93` turns every error status but 404 into `network`. A form that the server refused would look like a network failure. The tool's `editorialResource.ts` tells `invalid`, `no_access` and `session_ended` apart.
- The limits that do exist per editor or per month (one draft at a time, the AI budget) are for signed-in work.

### 6. Limits already decided

| Source | What it says |
|---|---|
| EPIC-06, US-0607 | "A complaint is not automatically treated as proof of an error, and the editorial outcome is recorded." |
| EPIC-06, open | "Which editorial changes require a visible correction notice rather than a routine update?" |
| EPIC-01, open | "What exact editorial policy governs source citations, links and correction notices?" |
| EPIC-01, US-0108 (planned, depends on US-0607) | A material correction "can be distinguished from a minor editorial or typographical update"; readers reach it "from the article itself"; kept for each language version "without implying that one version was updated when only another was changed" |
| EPIC-06, US-0603 (ticked) | "Updates and corrections can be distinguished from original publication." Met in the tool; readers cannot see it. |
| EPIC-06, US-0605, US-0606 | Only one role, editor, is live beside the administrator right. Approval is per language version and exact text; planned. |
| EPIC-06, US-0608, US-0610, US-0611 | Appeals, planning and restrictions; all planned. US-0608: no "unnecessary exposure of reporter identity". |
| EPIC-01, US-0107 | References "remain associated with the correct language version"; depends on US-0607 |
| EPIC-02, US-0202, US-0211 | Contributors choose a language, and edit after publication; planned. Contributors have no accounts, so only editors can correct their articles. |
| EPIC-07, US-0709, US-0711 | "Material corrections are visible to readers in accordance with the correction policy." A perspective piece is Torgny's own content and is flagged, never rewritten, when its analysis changes. |
| EPIC-10, US-1007 (planned, depends on US-0607) | Contact routes "distinguish general enquiries, privacy requests, complaints"; the page "does not promise source protection or anonymity"; open: "Which contact addresses will be used, and who answers them?" |
| EPIC-10, US-1002, US-1005, US-1006 | The privacy policy must name controller, purposes, legal basis and retention. "Retention is not defined as indefinite by default". None of it exists. Open: "Which legal entity will operate Torgny and act as data controller?" |
| OPEN-QUESTIONS.md | "Define consistent rules for archive, withdrawal, deletion, correction, account closure and retention"; what readers are told after a correction is open |
| docs/legal/ansvarig-utgivare.md | With a certificate: "Document what is published at any given time, and keep it for at least six months after it is removed". For content older than a year the publisher avoids liability by removing it within two weeks of a notice from the injured party. No decision to apply is recorded. |

- **No document mentions a right of reply** (genmäle, beriktigande) or press ethics.
- **A conflict to note**: a permanent delete removes every kept version at once, with no waiting period. The six-month rule would not allow it if Torgny gets a certificate.

### 7. Tests and stand-ins to reuse

- **Vitest**: `makeArticle`, `makeArticleRow`, `makeExternalArticle` (`src/test/factories.ts`); `makeEditorialArticle`, `makeEditorialRow`, `makeArticleVersion`, `makeTranslationLink` (`editorialFactories.ts`); `renderWithProviders`, `renderAsEditor`, `answered`, `failed`. `setup.ts` makes the browser Swedish.
- **Cypress**: `cy.stubArticlesApi({ site, failing })` runs the real handler over `cypress/fixtures/site.ts`; `cy.stubEditorial()` holds the tool's functions in one record and answers 404 for a missing one; `signInAsEditor`, `assertNoHorizontalScroll`, `checkSeriousA11y`.
- **pgTAP**: `pg_temp.become`, `id`, `article`, `revision`, `save`, `publish`, `archive`; one file for each feature with ids of its own (`b3…`, `b4…` taken). They run in CI only: this machine has no Docker.
- **Will fail when something is added**:
  - `editor_tool.test.sql:96-100`: exactly 28 functions named `editorial_*`. Lines 101-131 call each with nulls as five kinds of refused people and as an editor, who must never be refused.
  - `editor_tool.test.sql:133-168`: no role may touch a table in `editorial`; row security on all; only `is_editor` and `may_remove_image` runnable there; no `editorial_*` open to `anon`.
  - `editor_tool.test.sql:171-206`: a visitor writes to nothing. It names `articles`, `contributors` and `editors`, so another table or function is not covered by itself.
  - `source_analyses.test.sql` (six `feed_*`), `perspective_drafts.test.sql` (five `draft_*`)
  - `AboutPage.test.tsx` and `about.cy.ts` for the contact text; `App.test.tsx` mocks every data hook
  - `src/architecture.test.ts`: only `src/resources/` imports Supabase, and no public page imports the tool or the full client

### 8. What changed since the last scan (0f77aea to e771473)

US-0104 was built and deployed 2026-12-23. The store described the state before it.

- **The language of the site**: without a stored choice, English when the browser asks for English and not Swedish and is no robot; otherwise Swedish. The guess is not stored (`language.ts:45-74`). The store said that the browser's language is not used.
- **The reader's language in requests**: `reader_language` on every action except `get` and `filters`; wrong value gives 400 (`articleHandler.ts:384-388`). Hooks ask again on a switch (`useArticle.ts`).
- **Two published versions count as one** on the homepage, in lists, counts, related content and search. In search the two languages of an external analysis are still two hits. A `language` filter goes first.
- **New in the database** (`20261227090000_reader_language.sql`): `language_versions`, `articles_for_reader`, and a ninth parameter of `search_articles`, which was dropped and made again. All run with the caller's rights.
- **New in the interface to storage**: `findLanguageVersions` and a second parameter of `countPublishedByContributor`, in three implementations.
- Homepage cards name an article's language when it is not the reader's (`ArticleLabels`).
- The next free migration name in the pattern is `20261228090000`.
- `docs/FEATURES.md` and EPIC-06 have uncommitted changes that mark US-0607 as in progress.

### Packages, build and quality

No package, build or tool was added since the last scan; see `technology-stack.md` and `dependencies.md` in the store. No e-mail or form library is installed.

### Technical Debt Signals

- `supabase/README.md`: the list of migrations still lacks `20261223090000_article_archive.sql`, and "nobody can list, replace or delete" images is no longer true for an administrator.
- The function `articles` has no limit of rate or size.
- A new thing on the article page must be added in `ArticlePreview.tsx` by hand.

## Handoff Summary

- **Intent-relevant finding**: nothing today records or shows a correction. Readers see only `published_at` (`ArticleView.tsx:230-238`). The history keeps copies of every publication, but no reason, no mark for a material change, and only editors can read it (`20261216:79-92`, `20261225:17-51`). The only way to report an error is an e-mail address behind the footer link.
- **Risks / follow-up**:
  - A form for readers would be Torgny's first write from people who are not signed in. No spam protection, rate limit, privacy policy, controller or retention period exists to lean on.
  - Republishing after an unpublish gives a new date, and readers cannot see the original one.
  - The text of an external analysis cannot be corrected in the tool.
  - A permanent delete removes everything that cascades or is named in `editorial_delete`. Whether a record of corrections and complaints shall outlive the article is not decided anywhere.
  - Which changes need a visible notice is an open question for the product owner. So are who answers reports, and US-0607's border with US-0108 and US-1007.
  - Function count, access tests, approved contact texts and the preview must follow any change here.
