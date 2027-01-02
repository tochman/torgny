# Code Structure

Line numbers outside the files named in `reverse-engineering-timestamp.md` as analyzed are from earlier scans and may have moved.

## Layout

| Folder | Holds |
|---|---|
| `src/app/` | Routes, header, menu, footer, navigation list, contact address, language switch |
| `src/pages/` | One file per page: home, article, section, search, contributor, the invitation to write (`ContributorsPage`), reading list, about, editorial line, privacy policy, terms for contributors (`ContributorTermsPage`), not found |
| `src/components/` | Shared building blocks; `home/` has the homepage cards |
| `src/editorial/` | The tool for editors and contributors: pages, forms, dialogs, sign-in and passwords, earlier versions, links to translations, archive, image search, review of analyses, drafts, attitudes to the parties, contributors' texts and access, answer checks, its own texts |
| `src/domain/` | Types, allowed values, validating mappers, the parsers for article and analysis text, the privacy policy, the terms for contributors |
| `src/resources/` | The only code that talks to Supabase, and the hooks pages use |
| `src/hooks/` | Title and meta tags, filters in the address, loading near the screen, where a new page starts |
| `src/i18n/` | Swedish and English texts of the public site, language provider, formatting |
| `src/preview/` | The Netlify edge function that writes link previews; bundled by `vite.edge.config.ts` |
| `src/lib/` | Image detection, treatment and sizes, motion, text helpers, a guard for the browser's back button, the reading list, the reader's own claps |
| `src/styles/` | Tailwind setup and design tokens; `editorial.css` belongs to the tool |
| `src/guide/` | One test, which compares the guidebook and the films with the code |
| `src/test/` | Test data, render helpers, test of the sample content migration; `editorial*` files for the tool |
| `supabase/functions/<name>/` | The entry of each of the nine functions: `articles` (with its database queries), `feed`, `write-draft`, `commons-images`, `contact`, `claps`, `access`, `mail`, `pictures` |
| `supabase/functions/_shared/` | The logic of the nine functions, the checks of a contact message and of a password that the site uses too, the words of the e-mails, the editorial line, the list of parties, and their tests |
| `supabase/migrations/`, `supabase/tests/` | Schema, sample content, pgTAP tests and three integration tests |
| `cypress/` | Browser tests, sample site data, in-memory repository, stand-in for the tool's backend |
| `scripts/` | Stand-in for the function `articles`, used by Lighthouse |
| `docs/` | Epics, features, design guidelines, legal note, and `guide/` with the sources of the guidebook and the films |
| `assets/design/` | Design references; not shipped |
| `public/` | Wordmark, sample images with credits, and `guide/` with the guidebook and the films. See "Static Files and a Film" in `architecture.md`. |

## Entry points

- Browser: `index.html`, `src/main.tsx`, `src/app/App.tsx`. The script in `index.html` already asks for the content of the homepage, a section or an article.
- Tool: `src/editorial/EditorialApp.tsx`, loaded on demand by `App.tsx`. It loads `EditorPages.tsx` or `ContributorPages.tsx`, depending on who signs in. The addresses are in `api-documentation.md` under "Browser addresses".
- Backend for readers: `supabase/functions/articles/index.ts`
- Backend for the tool: the `editorial_*` and `contributor_*` functions and `tool_me`, in the migrations from `20261216090000_editor_tool.sql`. The newest migration is `20270102090000_article_claps.sql`. Later ones replace functions of the earlier ones, so read the newest first; see "Newest definitions".
- Link previews: `src/preview/edge.ts`
- Receiving: `supabase/functions/feed/index.ts`, and the job `feed-read` in the database
- Writing drafts: `supabase/functions/write-draft/index.ts`, called by `requestDraft` in `editorialResource.ts`
- Image search: `supabase/functions/commons-images/index.ts`, called by `searchCommons`, `pickCommonsImage` and `suggestCommonsWords` in `editorialResource.ts`
- Contact form: `supabase/functions/contact/index.ts`, called by `sendContactMessage` in `contactResource.ts` and by the job `contact-retry`
- Claps: `supabase/functions/claps/index.ts`, called from `clapsResource.ts`
- Invitations and passwords: `supabase/functions/access/index.ts`, called from `accessResource.ts` and by the job `accounts-clean`
- E-mails about texts: `supabase/functions/mail/index.ts`, called by the database only
- Contributors' pictures: `supabase/functions/pictures/index.ts`, called by Netlify for `/bilder/*` and by the job `pictures-clean`
- Local stand-in for the backend: `scripts/articles-stub-server.ts`

## Patterns

- **Layering**: see `architecture.md`.
- **Results, not exceptions**: the resource layer returns a typed success or error and logs the cause. For public content only 404 is told apart; every other HTTP error becomes `network`. The tool's resources tell five errors apart, see `api-documentation.md`.
- **Optional means absent**: mappers drop empty values, so components only check whether a field exists. In the tool's forms, empty text stands for a missing value.
- **Not given means null**: in an analysis, what the source did not give is null, and the page says so. It is never filled in. A document without an id, or a reference without a name, has empty text there instead.
- **New fields are optional in the mappers**: a field that an older function or database does not send is read as missing (`toLanguageVersion`, `toTranslation`, `toOtherLanguage` and `corrections` in `src/domain/article.ts`, `archived` and `leadImageSourceUrl` in `model.ts`), so the site works before the backend is updated.
- **Texts**: every interface text is a key present in both dictionaries. A test keeps the public ones in step, and the type checker the tool's.
- **Two languages on one page**: an article or analysis carries its own `lang`; interface parts inside it carry the interface language. A link to another language version is written in the language that it leads to.
- **Filters in the address**: `?format=`, `?coverage=`, `?topic=`, `?language=` and, on the search page, `?q=`, so a view can be shared. Unknown values are ignored, and the canonical address leaves the filters out. The tool's lists do the same.
- **Only what exists is shown**: there are no placeholders for coming features. Tests assert that no button on a public page is disabled and that nothing says "kommer snart".
- **Private texts stay private**: search texts are never written to the log on purpose. The tool logs only the status and code of an error, never a text, address or password. The feed function logs a source, an id and a reason, never content or a secret. The writer logs ids and reasons, never the prompt or the answer, and `contact`, `access`, `mail` and `pictures` only ids and codes. Tests check this.
- **Repository interface**: each handler sees only an interface for storage. `ArticleRepository` is implemented for Supabase, for Cypress and in the handler tests; the others in `feedRepository.ts`, `draftRepository.ts`, `contactRepository.ts`, `accessRepository.ts`, `mailRepository.ts` and `picturesRepository.ts`, and in their tests.
- **Safe to try again**: an id for something new is made once in the browser, so a lost answer followed by another try cannot make two.
- **Only added**: records (`article_events`, `article_removals`, `review_records`, decisions, links, marks, draft runs, attitude versions) get new rows; a removal is a date on the row. The exceptions are `editorial_delete`, which removes an archived article with its events and links, the link to a translation, which is one row that is changed or removed, and what goes at night when a contributor's text or person is deleted.
- **A right answers, it does not refuse**: a function that needs more than being an editor answers `not_allowed` (`editorial_save_attitudes`, `editorial_delete`), so that the access test and the tool's "no access" page stay for people who are not editors.
- **Every save says whose it is**: a contributor's functions take the contributor's id and refuse it when somebody else is signed in, so that a tab left open cannot save in another person's name.
- **Rows are locked in one order**: the counter of e-mails, the advisory lock on addresses, the article with its public row, the contributor's text, the person, then account and link, and the queue of e-mails last. A new function that takes more than one must follow it.
- **Comments cite requirements**: `FR`, `NFR` and `BR` ids refer to the requirements of earlier AI-DLC work. The same number means different things in different files; "review FR" means the review of analyses, "drafts FR" perspective pieces, "languages FR" language versions of analyses, "translations FR" the link between own articles (US-0103), "attitudes FR" the attitudes to the parties, "archive FR" archive and delete, "commons FR" the image search, "corrections FR" reports and corrections (US-0607), "versions FR" earlier versions of an article and "US-0613 FR" the redesign. In US-0201 the words are the parts of that work: "writing", "entry", "decisions", "pictures", "after" and "leaving".

### Article body

The body is plain text, parsed by `src/domain/articleBody.ts` and never rendered as HTML. A blank line separates blocks:

| Written | Shown as |
|---|---|
| `## Text` | Subheading |
| `> Text` | Pull quote |
| `- Text`, one per line | Bulleted list |
| `1. Text`, one per line | Numbered list |
| `![alt](address) Caption \| Credit` | Image; the address starts with `/` or `https://`. The credit can be a link. |
| anything else | Paragraph; single line breaks become spaces |

Inside a block, `**bold**`, `*italics*` and `[text](address)` work. A link address is https, http, a page on Torgny or `mailto:`. Other marks, tables and other headings show as typed. Uploaded images therefore appear in the body as `![alt](https://…/storage/v1/object/public/images/<uuid>.jpg)`, or `/bilder/<text>/<file>` for a contributor's, which is the only record that an article uses them.

### Text of an analysis

Received analyses use ordinary Markdown. `src/domain/analysisText.ts` parses them, and `src/components/AnalysisText.tsx` shows them, both in the tool and to readers. It handles headings on every level, tables, lists, quotes, bold, italics and code marks. HTML is shown as text, links inside the page are reduced to their words, and only https links can be followed. An article is shown this way only when it publishes the analysis itself. Text that is copied from an analysis into an ordinary article loses its tables and lower headings.

### The editor tool

- `EditorialApp.tsx` holds the routes for sign-in and password, `Frame.tsx` the bar, and `EditorPages.tsx` and `ContributorPages.tsx` the menu and routes of each kind of person. `paths.ts` has the addresses.
- `session.tsx` signs in and gives the pages `run`, which every request goes through. It shows the sign-in form or the no-access page when an answer calls for it. Its states are `checking`, `signed_out`, `unavailable`, `changed` (somebody else has signed in), `no_access`, `signed_in` and `expired`; in the last one the page stays under the sign-in form. The session holds the person's name, and for a contributor also the id and the byline, but nothing about an editor's rights.
- `model.ts` has the types and checks every answer about articles, their versions and contributors; `contributorModel.ts` those about contributors' texts, decisions and access, `analysisModel.ts` analyses and `attitudesModel.ts` the attitudes. Extra fields are ignored; an unknown state, format, origin, analysis status or outcome fails the whole answer. The article states are `ARTICLE_STATES` in `model.ts`: `draft`, `scheduled`, `published`. Archived is a separate field.
- `useLoaded.ts` loads a list, with an error and a reload. The request it gets must be the same function between renders. Nothing in the tool polls for changes, except that `AnalysisDraft.tsx` asks every five seconds while a draft is being written.
- `ui.tsx` has the shared parts: `Button`, `Field`, `Message`, `ProblemList`, `LoadError`, `Loading`, `PageTitle`, `ListPage` (the frame of a list with filters), `StateBadge`, `AttentionLabel` and `Collapsible` (a folding section with a summary, which remembers in the browser whether it is open).
- `Dialog.tsx` is a modal dialog with focus handling. `ConfirmDialog` asks before something that readers notice, and `ReasonField` is the optional reason for archiving. `PublishPanel.tsx` uses it before discarding and unpublishing.
- `ArchiveSection.tsx` archives, takes out of the archive and deletes. It stands last on the article's page, apart from the ordinary actions.
- `versions.ts` compares two texts by paragraph and word (`diffText`) and decides what an earlier version puts in the form (`restoredContent`). `VersionsDialog.tsx` shows it.
- `publishCheck.ts` repeats the database's publication check for an immediate answer. Its test reads the cases from the database test. Whether an analysis is selected is only for the database to say.
- `unsaved.ts` warns before unsaved text is lost. A page calls `useUnsavedWarning`; a dialog asks by itself, as `ContributorDialog.tsx` does.
- When somebody else has saved, `ConflictNotice` in `ArticleEditPage.tsx` says who and when and keeps what is written. The contributor dialog only says that it happened.
- `AttitudesPage.tsx` shows every version of the attitudes and, for an editor with the right, a form for a new one.
- `stockholmTime.ts` turns Swedish time into a moment and back. Pages show dates with `moment()` from `useTexts()`.

`ArticleListPage.tsx` is the model for a list with states: it loads all rows, filters in the browser and shows 50 at a time. A row shows headline, state, language, format, contributor and labels for what needs attention, and nothing about other languages. The filter `changes` has published articles with changes that are not published. `AttitudesPage.tsx` and `InboxPage.tsx` are simpler pages.

### The article's page

`ArticleEditPage.tsx` keeps two things apart: `stored`, the article as the database has it, and `content`, what is written on the page. They differ when there are unsaved changes.

| Function | Does |
|---|---|
| `show(article)` | Replaces both with an answer from the database: after opening, discarding, or taking out of the archive |
| `accept(article, sent)` | After a save: takes the answer but keeps what was written meanwhile |
| `change(part)` | One field was changed. Clears the problems pointed out on it. |
| `save()` | Saves if anything is unsaved, and handles every outcome. `PublishPanel` and `ArchiveSection` get it and save first. |
| `restoreVersion(version)` | Puts an earlier version in the form, unsaved |

The side column has the publish panel, `SubmissionPanel` for a contributor's text that waits, and then folding sections:

| Section | Near line | Shows |
|---|---|---|
| `section-details` | 922 | The fields that are not the text |
| `section-ai` | 935 | A perspective piece's claims |
| `section-sources` | 955 | `AnalysisLinks`, for a stored article that is not archived |
| `section-translation` | 972 | `TranslationLink`: links to the original, sets the mark, warns when a text has changed, removes the link. Not for an external analysis or before the first save. Loaded again with every revision. |
| `section-corrections` | 990 | `CorrectionsSection`: reports and their outcome, and corrections to readers |
| `section-history` | 1006 | Who created, last saved and last published, and the button for earlier versions. Shown for archived articles too. |

While a contributor's text waits (`isWaiting`, `:276`), the translation (`:346`), the corrections (`:374`) and the archive (`:1083`) are left out. When `editorial_get` does not find an article because its contributor holds it, the page shows `HeldTextPage` or `DeclinedTextPage` instead (`:625-628`).

An archived article's fields are inside a disabled `fieldset`. The list of all articles is loaded only for an opposing view, to choose the other side among those that are not drafts (`choosablePairs`).

`ArticlePreview.tsx` draws any `ArticleContent` as readers would see it, and with `writer` any of a contributor's.

### Where the part for contributors stands

Built in US-0201. What each screen says and does is in `developer-scan.md` of the intent writers-guide.

| Part | Files in `src/editorial/` |
|---|---|
| Choosing a password, asking for a new one | `PasswordPage.tsx`, `AskForPassword.tsx`; the rules in `_shared/passwordRules.ts` |
| The terms | `TermsToAccept.tsx`, text in `src/domain/contributorTerms.ts`, also shown at `/skribentvillkor` |
| The contributor's pages | `ContributorPages.tsx` (menu, routes, footer), `MyTextsPage.tsx`, `WriteTextPage.tsx`, `WritingParts.tsx` (the panel, the states, the comment), `DeleteTextDialog.tsx` |
| Pictures | `ImageUpload.tsx` and `imageFile.ts`, shared with editors; `PrivatePictures.tsx` shows those that are not public |
| The editor's decision | `InboxPage.tsx`, `SubmissionPanel.tsx`, `DecisionDialog.tsx`, `Records.tsx`, `HeldTextPage.tsx`, `DeclinedTextPage.tsx`, `DeleteForGood.tsx` |
| Invitations, profiles and access | `AccessSection.tsx`, `InviteDialog.tsx`, `ProfileChoice.tsx`, `ProfileDialog.tsx`, `RemoveAccessDialog.tsx`, on `ContributorsPage.tsx` |
| Answers and calls | `contributorModel.ts`; `accessResource.ts`, `contributorResource.ts` and `editorialCalls.ts` in `src/resources/` |
| E-mails | `_shared/accessMail.ts`, `_shared/textMail.ts`, sent by `_shared/mailer.ts` |
| All words in the tool | `texts.ts`: `access.*`, `password.*`, `terms.*`, `write.*` and others, in both languages |

Limits on where such code can stand, in `src/architecture.test.ts`: only the delayed import of `'../editorial/EditorialApp'` in `App.tsx` may reach the tool or its resources; a contributor's pages never load the editors', nor the other way round; the terms and the policy come only with their own pages; only `editorialClient.ts` may import the full `supabase-js`. There is no autosave. Every one-part address under `/skribenter/` is read as a contributor, so another public page cannot stand there without a route of its own.

### Where a published text is shown to its writer, and changed by editors

How it works is in `architecture.md` under "A Contributor's Text After Publication". US-0211 added these files, which have been found by name and not read: in `src/editorial/` `ChangeTextPage.tsx` and `KeptChange.tsx` for the writer, `ReviewChangePage.tsx` for the editor, `Comparison.tsx`, `DeleteChangeDialog.tsx` and `changeModel.ts`; `cypress/e2e/published-changes.cy.ts`; `supabase/tests/published_changes.test.sql`. `architecture.test.ts:95-102` says which of them belong to whom.

The table is from the scan before US-0211 was built, so lines may have moved and some of it has been changed by it.

| To change | Places |
|---|---|
| When the writer can write | `isWritable`, `contributorModel.ts:149`, used at `WriteTextPage.tsx:96`; the same rule in `contributor_save`, `contributor_submit`, `contributor_delete`, `editorial.picture_room` and `editorial.may_add_picture` |
| What a published text looks like to its writer | The reading view, `WriteTextPage.tsx:459-517`, with `TextToRead` and, for what cannot be changed, `MailToTorgny` (`:492-496`); the list, `MyTextsPage.tsx:86-122` |
| The writer's states | The check in `20261231090000:102-104`, `editorial.contributor_text_json`, `contributorModel.ts`, `TextState` in `WritingParts.tsx`, the `write.state.*` texts |
| The editors' inbox | `editorial_waiting` and `editorial_past_submissions` in `20261231110000`, `InboxPage.tsx` |
| The decision | `editorial.refuse_text` and `editorial_publish` in `20261231110000`, `SubmissionPanel.tsx`, `DecisionDialog.tsx`, and `PublishPanel.tsx`, which shows other buttons while a text waits |
| A new kind of record | The checks on `editorial.review_records` (`20261231090000:116-130`, `20261231110000:34-50`, `20261231140000:42-48`), `editorial.queue_mail`, `contributorModel.ts`, `Records.tsx` and the `record.*` texts |
| Showing what differs | `diffText` in `versions.ts:122`. `Comparison` was private in `VersionsDialog.tsx`; there is now a file `Comparison.tsx`. |
| Where text or pictures of a change may be kept | Wherever it is, it must be known to `public.pictures_to_delete`, `editorial.may_open_picture`, `editorial.image_is_used`, `editorial.delete_text`, `editorial_delete`, `editorial.text_fate`, `editorial.clean_text` and `editorial.erase_person` |
| Tests | `contributor_decisions.test.sql`, `after_the_decision.test.sql`, `contributorWriting.integration.test.ts`, `contributor-writing.cy.ts`, `contributor-decisions.cy.ts`, `editorialStub.ts` |
| What is said outside the tool | `guide.html:339`, film 4, perhaps the terms and the policy; see "Words that differ" in `business-overview.md` |

### Where the guide and the films are

Built in US-0214, live since 2027-01-01.

| Part | Place |
|---|---|
| Sources | `docs/guide/`: `guide.html` (one `<section class="p">` for each page), `script.md`, `subtitles-en.md`, `voice/` with `timing.json`, `shots/`, `capture.cy.ts`, `films.py`. Its `README.md` says how each is made again. |
| Finished files | `public/guide/`: `skriva-for-torgny.pdf`, and for each film `film-<n>.mp4`, `.webp`, `.sv.vtt`, `.en.vtt` |
| On the invitation page | `GuideFilms.tsx` in `src/components/`, sizes and lengths in `guideFiles.ts`, texts `guide.*` in both dictionaries |
| In the tool | `foot-guide` in `ContributorPages.tsx`, `first-guide` in the empty list of `MyTextsPage.tsx`, both in a new tab |
| In the invitation e-mail | `accessMail.ts`, a line in each version |
| Tests and checks | `src/guide/guide.test.ts` (labels, limits, e-mails, page numbers, sizes), `GuideFilms.test.tsx`, `contributor.cy.ts`, Lighthouse on `/skribenter`, `check_guide` in `monitor.yml` |

A label in the guidebook is marked with `data-t`, a limit with `data-n` and an e-mail with `data-mail`; the test compares only these. Ordinary sentences, the pictures and the films are not checked. The test reads limits from named migration files, so a limit that a later migration changes must also be given a new place there.

### Analyses in the tool

| File | Does |
|---|---|
| `AnalysesPage.tsx` | The list: state of each source, failed fetches, search in titles, filter by status and decision, 50 at a time |
| `AnalysisPage.tsx` | One analysis: notice of withdrawal, AI origin and link to the source, count of faulty references, text in one language at a time, corrections, articles that build on it, documents, evidence, decision, publishing, facts |
| `AnalysisDecision.tsx` | The form for a decision with its note, and the history |
| `AnalysisPublishing.tsx` | A button for each language that makes the article and opens it, or a link to the one that exists |
| `AnalysisDraft.tsx` | Asks for a draft in one language, follows it, links to the finished one, and shows the month's cost and budget |
| `DraftPanel.tsx` | On the page of an article written by the job: the claims with what they rest on, the notice of a newer version, and "I have reviewed it" |
| `AnalysisReferences.tsx` | One reference in one of four states, with a button to mark it as unavailable, and the count |
| `AnalysisParts.tsx` | The line with status, decision, type and source, and the flag; shared by the list, the page and the article's panel |
| `AnalysisLinks.tsx` | The panel on an article's page: link, remove, mark a withdrawal as handled. Shown after the first save. Every change is stored at once. |
| `analysisModel.ts` | Types, statuses, decisions and checks of the answers |

`ArticleEditPage.tsx` shows who created and saved an article. An article without an editor shows "unknown person". `ArticleFields.tsx` shows the text of an external analysis locked, as `ReceivedText`.

### The writer

Here "the writer" is the job that has Claude write drafts. In `supabase/functions/_shared/`:

| File | Does |
|---|---|
| `draftHandler.ts` | The request, its checks and the background work. Gets the line, the writer, the storage, the key and the log from outside. |
| `draftPrompt.ts` | The whole prompt: rules, line, attitudes, material, and the form of the answer |
| `editorialLine.ts` | The line that readers see, in both languages, with version and approval date. `src/domain/editorialLine.ts` passes it to the site. |
| `partyAttitudes.ts` | The parties and the scale, kept in step with `editorial.parties()` and `editorial.attitude_steps()`. On the site's side, only the tool may import it. |
| `draftFormat.ts` | Checks Claude's answer, makes the address and ties claims to documents and findings |
| `claudeWriter.ts` | The call to Claude, its model, prices and time limit |
| `draftRepository.ts` | The five `draft_*` functions |
| `draftTestData.ts` | An invented line, analysis and answer for tests |

`commons.ts` (the calls to Wikimedia Commons), `commonsHandler.ts` (requests, checks and copying an image) and `imageHelp.ts` (Claude's search words and alt text) in the same folder belong to the image search (US-0614). `supabase/README.md` describes the function.

### Newest definitions

Functions that have been replaced. The others stand where they were made. The migrations of US-0201 also change functions in another way: a helper, `pg_temp.change`, replaces a few words in the function that is there. The whole text of such a function is then in no file. Start from the migration in the middle column and apply the changes in the last one, and search all migrations for the function's name.

`20270101090000_published_changes.sql` (US-0211) then changed words in these, on top of what the table says: `editorial.queue_mail`, `mail_next`, `editorial.contributor_text_json`, `editorial_waiting`, `editorial.any_article_json`, `editorial_records`, `editorial.take_down`, `editorial.remove_access`, `editorial_removal_preview`, `editorial.clean_one`, `editorial.due`, `editorial.erase_person`, `editorial.picture_room`, `editorial.may_open_picture`, `editorial.image_is_used`, `editorial.list_unused_images` and `pictures_to_delete`.

| Function | Last written whole in | Changed by words in |
|---|---|---|
| `editorial_delete` (new signature) | `20261231140000` | |
| `editorial.article_json` | `20261231140000`, where what it was is `any_article_json` | `20261231130000`, `20261231140000` |
| `editorial.held_state`, `editorial.may_be_deleted`, `editorial.mail_counts`, `editorial.set_visible_from`, `editorial.public_article_changed` | `20261231140000` | |
| `editorial_save`, `editorial_unpublish`, `editorial_archive`, `editorial.not_there`, `editorial.delete_text` | `20261231130000`. `editorial_save` calls `editorial.save_article`, whose body is in `20261224090000`. | |
| `editorial_publish` | `20261231110000`. It calls `editorial.publish_article`, whose body is in `20261219090000:1012-1103`. | `20261231130000` |
| `mail_next` | `20261231130000` | `20261231140000` |
| `editorial.hand_back`, `editorial.record_json` | `20261231110000` | `20261231140000` |
| `contributor_delete`, `pictures_to_delete`, `editorial.may_open_picture` | `20261231120000` | `20261231130000`, `20261231140000` (`may_open_picture`) |
| `editorial_waiting`, `editorial.lock_article`, `editorial.conflict`, `editorial.is_open` | `20261231110000` | |
| `editorial_records`, `editorial_connect_profile`, `editorial_access`, `editorial.contributor_json`, `editorial.contributor_text_json`, `editorial.refuse_contributor_change`, `contributor_submit` | `20261231110000` | `20261231120000` to `20261231140000` |
| `contributor_save`, `tool_me`, `access_invite`, `access_sent` | `20261231100000` | `20261231110000` to `20261231140000` |
| `access_open`, `access_reserve`, `access_finish`, `editorial.make_invitation`, `editorial.link_problem` | `20261231100000` | |
| `editorial_list`, `editorial_translation`, `editorial_set_translation`, `editorial_remove_translation`, `editorial_corrections`, `editorial_article_analyses`, `editorial_link_analysis`, `editorial_handle_withdrawal`, `editorial_review_draft`, `editorial.analysis_json`, `editorial.analysis_page`, `editorial.correction_article`, `commons_caller` | `20261231090000` | `20261231110000` to `20261231130000` |
| `editorial_versions`, `editorial.archive_info` | `20261231090000` | |
| `editorial_discard`, `editorial.content_of`, `editorial.release`, `editorial.draft_cost` | `20261224090000` | `20261231110000` (`editorial_discard`) |
| `editorial_restore`, `editorial.slug_taken`, `editorial.remove_editor`, `editorial_get` | `20261223090000` | `20261231110000`, `20261231130000` (`editorial_restore`) |
| `search_articles` (signature with `p_reader_language`) | `20261227090000` | |
| `draft_material`, `draft_start` (signature with `p_attitudes_version`) | `20261222090000` | |
| `draft_finish` | `20261221090000` | |
| `editorial.provenance`, `editorial_prepare_analysis` | `20261220090000` | |
| `editorial.article_analyses_json`, `editorial.publish_problems` | `20261219090000` | `20261231120000` (`publish_problems`) |
| `editorial.published_copy`, `editorial.has_changes`, `editorial_analysis` | `20261218090000` | |
| `editorial_save_contributor`, `editorial_add_report`, `editorial_publish_correction` | Where they were made | `20261231110000`, `20261231120000` |

`editorial_submission` was made and dropped again within US-0201. `editorial.state_of`, `editorial.last_change` and `editorial.import_articles` still stand as made in `20261216090000`.

### Language versions and coverage

| To change | Places |
|---|---|
| The link between own articles in two languages | Stored and checked in `20261226090000`; for readers `article_translations`, `findTranslations` in `articleHandler.ts` with its three implementations, `toTranslation` and `toOtherLanguage` in `src/domain/article.ts`, `TranslationInfo` in `ArticleView.tsx`, `ArticleCard.tsx`, `articleAlternates` in `linkPreview.ts`; in the tool `TranslationLink.tsx`, `model.ts`, `editorialResource.ts` |
| How the reader's language is chosen and kept | `language.ts` (key, default, the guess from the browser, reading and storing), `LanguageProvider.tsx`, `LanguageSwitch.tsx` with its places in the header, menu, footer and tool, `language.test.tsx`, and the same guess in the script in `index.html` |
| How the reader's language reaches the choice of articles | `useArticle.ts`, `articleResource.ts`, `index.html`, `parseArticlesRequest` and each action in `articleHandler.ts`, `ListFilter.readerLanguage`, and `articles_for_reader` and `search_articles` in the database |
| Where articles are put in order | `listPublished` in `articles/index.ts`, `search_articles`, `handleHome` and `handleRelated`, and the same rules again in `inMemoryRepository.ts` and `fakeRepository` |
| What readers see of an analysis's origin | `editorial.provenance` in a new migration, `toAnalysisProvenance` in `src/domain/article.ts`, `ArticleSources.tsx`, texts in both dictionaries, and the published rows (see "Compared as a whole" in `architecture.md`) |
| A link to another article, like the opposing view | `handleGet` and `ArticleRepository` in `articleHandler.ts` with its three implementations, `src/domain/article.ts`, `ArticleView.tsx` (`PairLink` and `LanguageVersionLink` are the models), `ArticlePreview.tsx` |
| What a prepared analysis starts with | The insert in `editorial_prepare_analysis` |
| A page for a coverage area | `SectionPage.tsx` (`sverige` is the model), `SECTION_PAGES` in `navigation.ts`, the route in `App.tsx`, the script in `index.html`, texts, and the page lists for link previews and live checks |

### Where updates, corrections and contact are handled

| Place | What is there |
|---|---|
| Reader's article page | `Dates` in `ArticleView.tsx:202-243`, drawn by `Byline`: `article-date`, `article-first-published`, `article-updated` and the link `article-corrected`. `Corrections` (from line 408) below the text. `ReportError.tsx` is drawn by `ArticlePage`, not by `ArticleView`. |
| Date formats | `formatDate` in `language.ts:37-48`: `long`, `short` and `time`, always in Swedish time. None has both date and time. |
| Dates on cards | `ArticleMeta.tsx:33`, and `NewsCard.tsx`, which shows only the time of day |
| The article's fields | `ArticleRow` and `handleGet` in `articleHandler.ts`, `toArticle` and `toCorrection` in `src/domain/article.ts`. `ViewedArticle` leaves out `updatedAt`. `firstPublishedAt` and `changedAt` come from `article_dates` (`articles/index.ts:125`). |
| Editor's preview | `ArticlePreview.tsx` builds the article for `ArticleView` itself, so anything new on the page must be passed on there too, as `corrections` and the dates are. The dates come from `article_dates` too (`ArticleDates` in `model.ts`). |
| Publishing changes | `PublishPanel.tsx:322-331`: "Publicera ändringar" sends `update` at once, without a question or a note, and says nothing about corrections. The button says "Publicera de nya källorna" when only sources differ. |
| Which event is written | `editorial.publish_article`, `20261219090000_perspective_drafts.sql:1087-1094` |
| Corrections and reports in the tool | `CorrectionsSection.tsx` on the article's page, `ReportsPage.tsx` for all articles, `correctionsModel.ts` for the answers. The rule for when a correction is needed is a text, `corrections.guideline`; changes that are not published give a warning there (`:457-464`). |
| Comparing versions | `VersionsDialog.tsx` compares the chosen kept version with the text in the form (`content`), not two kept versions with each other |
| A decision with a note | For analyses `editorial_decide` in `20261218090000` and `AnalysisDecision.tsx`: add-only, note of at most 2,000 characters. For contributors' texts `editorial.refuse_text` in `20261231110000` and `DecisionDialog.tsx`, with the same length. |
| A reason in one line | `ReasonField` in `Dialog.tsx` and `editorial.removal_reason`, at most 1,000 characters |
| Something beside an article that applies at once | `editorial.article_translations` with `TranslationLink.tsx`, and `editorial.article_corrections` |
| Contact | See "Where contact and the company are named" |
| Errors in the public site | `invoke` in `articleResource.ts` turns every error status but 404 into `network`. The contact form has a resource of its own, `contactResource.ts`, with `received`, `limit` and `failed`. `editorialCalls.ts`, for the tool, does tell `invalid` apart. |

`editorial_delete` names each table it clears. A new table with an article's id must cascade, be named there, or be meant to outlive the article as `article_removals` and `article_corrections` do. The guard on archived articles is a trigger on three named tables.

### Where contact and the company are named

From the scan for US-1007 on 2026-12-29, corrected on 2027-01-01.

| Place | What is there |
|---|---|
| The address | `CONTACT_EMAIL`, `src/app/contact.ts:5`. Written out again as `MAILBOX` in `_shared/mailer.ts`, which must be changed with it, in the guidebook (`guide.html`) and in tests. The deploy stops if `contact.ts` contains `example.com` (`ci.yml:141-147`), so an address kept elsewhere is not checked. |
| Contact section | `AboutPage.tsx:64-87`, id and hash `kontakt`, `tabIndex={-1}`, region named by its heading, test id `about-contact`. Company, address as text, a link to the invitation (`contact-write`), and the form. |
| The form | `src/components/ContactForm.tsx`, test ids `contact-<field>`, `contact-submit`, `contact-error`, `contact-done` and `contact-privacy-policy`. Reasons, limits and the check are in `supabase/functions/_shared/contactMessage.ts`, shared with the function. |
| Its texts | `about.contactTitle` and `contact.*` in both parts of `dictionaries.ts`. `{policy}` is split in the form. Approved wording, changed only with the product owner's approval. |
| The e-mail to the mailbox | `contactHandler.ts`: reasons in Swedish and the layout |
| Its address | `CONTACT_PATH` in `navigation.ts`. Scrolling and focus: `useScrollToNewPage.ts:33-40`. |
| Footer | `SiteFooter.tsx:33-35`, `footer-contact`, text `footer.contact` |
| Menu | `MORE_ITEMS`, `SiteMenu.tsx:16-21`: no contact entry. It marks the current page with `NavLink`, which looks at the path and not the section, so an entry with `CONTACT_PATH` would be marked together with About. |
| Report an error | `ReportError.tsx:14-29`, texts `report.*`. Still an e-mail link after US-1013. |
| Invitation | `ContributorsPage.tsx`, texts `invitation.*`. Uses `report.address` for the address as text. |
| Privacy policy and terms | `privacyPolicy.ts` and `contributorTerms.ts` put the address in the text; `TextPage.tsx:5-9` makes it a link. Only that address and `imy.se` become links, so another address or an address with a subject needs a change there. |
| The tool | `PasswordPage.tsx`, `AskForPassword.tsx`, `TermsToAccept.tsx` and `WritingParts.tsx`, as e-mail links. E-mails to contributors can be answered to the same mailbox. |
| The company | `COMPANY` in `contact.ts:11-14`, one text for each language, used by the contact section, the privacy policy and the terms. A change there changes their published text. |
| Other `mailto:` | `articleBody.ts:120` lets an article link to an e-mail address |

### Where the contributors page is named and used

From the scan for US-0213 on 2026-12-29, corrected after the invitation and the guide were built. `src/editorial/ContributorsPage.tsx` is another component with the same name, for the tool.

| Place | What is there |
|---|---|
| Page and route | `src/pages/ContributorsPage.tsx`, the route `skribenter` in `App.tsx`, and `CONTRIBUTORS_PATH` in `navigation.ts`. The profile is `skribenter/:slug`. |
| Header and menu | `NAV_ITEMS` in `navigation.ts`, with `nav.contributors`. Drawn by `SiteHeader.tsx:48` and `SiteMenu.tsx:110` without `end`, so the item is also marked as current on every profile. The footer does not link to the page. |
| About page | `AboutPage.tsx:60-62`, a link with `invitation.title` as its text, and `:82-84` in the contact section |
| The tool and the invitation e-mail | See "Where the guide and the films are" |
| Title and description | `ContributorsPage.tsx` in the browser and `linkPreview.ts:124` for shared links, both from `invitation.title` and `invitation.description`. A fixed page's description is not shortened. |
| Text | The keys `invitation.*` and `guide.*` in both dictionaries, approved by the product owner. `{terms}` is split in the page and becomes a link to the terms. |
| Films and guidebook | `GuideFilms.tsx`, last on the page |
| Data | None: the page fetches nothing and lists nobody. The function's action `contributors` still exists, but nothing on the site calls it. `toContributorList` in `articleResource.ts` is used by the search. |
| Key kept from the old page | `contributors.title`, the heading above contributor hits in `SearchPage.tsx:66` |
| Shared parts | `ContributorLink` is used by search and related content |
| Text page to copy | `AboutPage.tsx`: heading with an accent slash, paragraphs with `max-w-160 text-lg font-medium`, sections with `HEADING` and `LINK`, contact box with `bg-surface-muted p-7`. `ContributorsPage.tsx` is the other one with a layout of its own. A page that is only headings, text and points uses `TextPage`, see below. |
| Filled-in e-mail | `ContributorsPage.tsx`: a subject only. `ReportError.tsx:14-29`: subject and body with `encodeURIComponent`, line breaks as CRLF. Both write the address as text for readers without an e-mail program (`report.address`). There is no general helper. |

There is no sitemap, `robots.txt` or structured data.

### Where a text page goes

From the scan for US-1002 on 2026-12-29, corrected on 2027-01-01. The five text pages today are `/om-torgny`, `/skribenter`, `/redaktionell-linje`, `/integritetspolicy` and `/skribentvillkor`. None of them fetches anything. The terms for contributors are the newest and, with the policy, the closest to copy.

| Step | Place |
|---|---|
| Address | A constant in `navigation.ts` |
| Route | In `App.tsx`, inside `Layout`. A page with much text is loaded on demand, as the policy and the terms are. |
| Page | A component in `src/pages/` with `useDocumentMeta({ title, description, canonicalUrl })`. `PrivacyPage.tsx` is short. |
| Text in the dictionaries | Keys in both `sv` and `en`, as `about.*` and `invitation.*`. The types force the same keys. Plain strings, so the component places the links. The policy and the terms have only title and description there (`privacy.*`, `terms.*`). |
| Text as a structure | `EditorialLineText`: for each language a title, an introduction and sections with heading, text and points. `src/domain/privacyPolicy.ts` and `contributorTerms.ts` hold a version, a date and a mark for approval that the deploy requires, and the page puts them in the text at `{version}` and `{date}`. `EDITORIAL_LINE` (`_shared/editorialLine.ts:22-39`) has `version` and `approvedOn`, and its page shows "not found" until it is approved. That one is in `_shared/` only because the writer needs it too. |
| Drawing | `src/components/TextPage.tsx`, shared by the editorial line, the policy and the terms. It makes links only of the contact address and `imy.se`, and gives sections no ids, so nothing can link to one of them. |
| Footer and menu | `SiteFooter.tsx:26-40` and `MORE_ITEMS`, `SiteMenu.tsx:16-21`. The header has no room for more (`shell.cy.ts`). The terms are in neither. |
| Shared links | A line in `PAGES`, `linkPreview.ts:116-129`, in Swedish. `/laslista` and `/redaktionell-linje` have none and get the general preview without a canonical address. |
| Live checks | The list of pages and the title checks in the smoke test (`ci.yml:343-355`), and `check_preview` in `monitor.yml:85-91`. An address that does not exist also answers 200 with `index.html`, so only the page's own title proves that the page is there. |

Tests that such a page meets:

| Test | What it says |
|---|---|
| `App.test.tsx` | The table of routes, and the pages that must not link to the tool. The homepage, footer included, must not say "kommer snart", "prenumerera" or "konto". It opens the policy from the footer and the menu. |
| `linkPreview.test.ts` | The table of fixed pages |
| `PrivacyPage.test.tsx`, `AboutPage.test.tsx`, `ContributorsPage.test.tsx` | The model for a page test: the approved texts written out, in both languages. The policy's test also fixes its exact links and that both languages have as many sections and points. The About page's own test forbids words such as "konto", "anonym" and "källskydd" there, and fixes its lists. |
| `cypress/e2e/shell.cy.ts` | The list of pages that are opened, and words that none may show |
| `cypress/e2e/privacy.cy.ts`, `about.cy.ts` | The model for accessibility and width in both languages |
| `architecture.test.ts` | Public code must not import Supabase or name the tool's modules |

### Where the preview of a shared link is made

| Place | What is there |
|---|---|
| Request and answer | `edge.ts:17-58`: gets the page, without the header `Range` when the request has one (`:17-31`), decides whether it is a page (`:32-36`), sets headers and sends it. The type of Netlify's context (`:7-9`) allows a request as the argument to `next`. |
| Which addresses | `config` in `edge.ts`, from line 61: GET on `/*` except those in `excludedPath`, which has `/guide/*` since US-0214 |
| Texts and image | `previewFor` in `linkPreview.ts`, with `PAGES` for fixed pages, `fromArticle`, `fromContributor` and `ownImage` |
| Tags | `insertPreview` in the same file. A new meta tag is one line with `meta()`, which adds `data-preview`. The pattern that clears old tags covers `description`, `og:*` and `twitter:*`. `twitter:image` has the same address as `og:image`. |
| In the browser | `removeServerTags`, `useDocumentMeta.ts:99-105` |
| Tests | `linkPreview.test.ts` for texts and tags (each exactly once), `edge.test.ts` for the request and answer, also for a part of a page, `useDocumentMeta.test.tsx:81-126` for removal |
| Build and deploy | `vite.edge.config.ts`, last in `npm run build`, makes `netlify/edge-functions/link-preview.js`, which Git ignores. `ci.yml:251-272` builds and uploads it. |
| Live checks | The smoke test after a deploy, with `check_part` for a request with `Range` (`ci.yml:321`), and `check_preview` in `monitor.yml:71` |

### What stands at the end of an article

From the scan for US-0311 on 2027-01-01, corrected on 2027-01-02. Inside the article element, which has the article's language, `ArticleView.tsx:505-542` ends with corrections, sources of an analysis, the analyses it builds on, and the author box. Beside it, in the interface language, `ArticlePage.tsx:25-35` puts `ArticleClaps`, `SaveArticle`, `ReportError` and `RelatedContent`, for every kind of article. `ArticlePage.test.tsx:31-61` holds that apart. The tool's preview draws only the first part.

| For something a reader presses there | Model |
|---|---|
| Look, name and messages of a button | `SaveArticle.tsx:27-82`: a status that is always in the page, an alert only for a failure, the headline in hidden text |
| Something kept in the browser | `readingList.ts`: checks what it reads, follows other tabs, and answers false when storage is blocked |
| Something sent to be stored | `contactResource.ts`, `contactHandler.ts`, `contact_save` |
| Something fetched without disturbing the article | `RelatedContent.tsx` with `useNearScreen.ts` |
| Reduced motion | `app.css:254-263` for styles, `motion.ts:14, 26` for code |
| Quick presses gathered into one call, numbers and a bubble with the count | `ArticleClaps.tsx` |

### Where something for a signed-in reader would touch the code

Nothing of this kind exists. These are the places and limits that are there today.

| Place | What is there |
|---|---|
| Client | Public pages use only `@supabase/functions-js`, with the anon key fixed in the header (`supabaseClient.ts`). `architecture.test.ts` allows the full client in `editorialClient.ts` alone and stops public code from mentioning the tool or its resources outside the lazy import in `App.tsx`, and ESLint keeps Supabase imports in `src/resources/`. |
| Sign-in form and session | `SignInForm.tsx`, `session.tsx` and `sessionContext.ts` belong to the tool and use its `ui.tsx` and `texts.ts`, so public pages cannot reuse them as they are |
| Routes | In `App.tsx`, inside `Layout` |
| Navigation | The right-hand group in `SiteHeader.tsx:74-99`, `MORE_ITEMS` in `SiteMenu.tsx:16`, the footer, and the addresses in `navigation.ts`. `shell.cy.ts` checks that every header item fits from 305 px, in both languages. |
| Page headers | `netlify.toml` sets `noindex` and `no-referrer` only for `/redaktion`. `useDocumentMeta` can set `robots`. The link preview function runs for every other page and gives an unknown address the general preview. |
| Something beside an article that is not part of it | See "What stands at the end of an article" |
| Something on a card | `ArticleCard.tsx:36-70` is one link. The link to the other language stands after it (`:76-88`), since a control cannot be inside a link. |
| A page with a list | `ReadingListPage.tsx` and `SearchPage.tsx`: heading, `Skeleton`, `StatusMessage` with a retry, list. `EmptyState` for an empty one, and `ArticleFeedList` with `LoadMore`, which moves focus to the first new card. |
| Reading data | `useResource` in `useArticle.ts` is private to the file, only reads, and keeps nothing. The only public code that sends something to be stored is `contactResource.ts`. |

### Something kept in the browser

From the scan for US-1014 on 2027-01-02. The keys are listed in `architecture.md` under "Personal Data Today".

`readingList.ts:65-170` and `clapMemory.ts:45-103` are built the same way, without a library:

- a constant for the key, and a parser that checks what is stored, since anybody can change it
- the last stored text and its parsed value are kept, so that React gets the same object while nothing has changed
- a set of listeners, and the event `storage` for changes by other tabs
- a hook with `useSyncExternalStore(subscribe, read, () => default)`

They differ when storage is blocked: the reading list answers false and the page says so, while claps are remembered for as long as the page is open. The second suits an answer that must hold for the visit. The language is state in `LanguageProvider`, and does not follow other tabs.

The comment in `language.ts:6-11` counts the things that Torgny stores, and must follow when one is added.

### Where a question to every visitor would go

From the same scan. No page asks visitors anything today.

| Part | Place |
|---|---|
| The question | `Layout.tsx:12-22`, which holds the skip link, header, `main` and footer. It is drawn on all public pages and never in the tool. |
| "Change your choice" | The `nav` in `SiteFooter.tsx:26-40`. `LanguageSwitch.tsx:17-30` with `variant="link"` is a button that looks like the links there. `MORE_ITEMS` in the menu takes only links (`SiteMenu.tsx:16-21`). |
| Two equal buttons | The same style for both: filled (`App.tsx:26-33`) or outlined (`SaveArticle.tsx:34`, `ReadingListPage.tsx:93`). Both are at least 44 px high. |
| A dialog | The public site has one, the menu, a native `<dialog>` with focus trap, Esc and return of focus. `src/editorial/Dialog.tsx` may not be imported. |
| Layers | 10 for bubbles and labels, 50 for the skip link (`app.css:204-213`). Nothing on the public site is `fixed` or `sticky`. A fixed question would cover the footer, focused elements and the claps, unless the page makes room. |
| Focus and movement | The ring in `app.css:187-195`, orange inside `surface-dark`. Reduced motion in `:261-270`. |
| Print | There are no print styles, so a fixed question would be printed |
| Texts | Keys in both `sv` and `en` in `dictionaries.ts`. They are in every reader's first download and in the link preview function, which bundles the dictionaries. |
| Version of the policy | May not be read from `privacyPolicy.ts`: `architecture.test.ts:113-129` keeps that file out of the first download |

### Forms on the public site

`ContactForm` (US-1013) is the form with several fields: a private `Field` with label, control, problem and help (`ContactForm.tsx:40-70`), focus on the first field that is wrong, a button that is never disabled while it sends, `role="alert"` for a failure, and focus on the confirmation that replaces the form. No form library is used.

`SearchForm` has one text field: visible label with `useId`, a hint that is always in the page as `role="status"` and named by `aria-describedby`, `aria-invalid`, focus on the field after an error, and test ids `search-*`. `SelectFilter` wraps a native select with a label, and `FormatFilter` shows toggle buttons. `StatusMessage` has the role alert or status.

The tool has parts of its own in `ui.tsx`: `Field` ties label, hint and error to a field, `ProblemList` sums up errors, and `Message` shows a result. Public code may not import it, since `architecture.test.ts` stops anything from `src/editorial/`, so a shared part would have to move to `src/components/`.

A public form also meets these: every key is needed in both dictionaries, no public page may have a disabled button (`shell.cy.ts:81-103`), only `src/resources/` may call the backend, and the axe and width checks of the page it stands on.

### Reusable for a preview

`ArticleView` draws a whole article from a `ViewedArticle` and fetches nothing; related content and metadata belong to `ArticlePage`. Date, language and contributor may be missing, so the tool uses it to preview unfinished articles. Anything new that readers see on the article page must also be given to it by `ArticlePreview.tsx`, or the preview will lack it; today it passes on the pair, the mark of a translation, the corrections and the dates, but no link to another language. `ArticleSources.tsx` has the statement before an external analysis and both boxes with sources. `useDocumentMeta` can mark a page `noindex`.

## Naming

Components are PascalCase files with one main export. Tests sit beside the code as `*.test.ts(x)`. Data is snake_case in the database and the API, camelCase in the browser. The content of an analysis is an exception: it is stored in the source's camelCase. Addresses and section ids are Swedish; code and comments are English.

Words that are easily mixed up:

- "Contributor": `public.contributors` is the profile that readers see, `editorial.contributors` the person with access. A profile can be without a person, and a person without a profile.
- "Writer": in the names of drafts it is the job that has Claude write, never a person.
- "Restore": `editorial_restore`, `restoreArticle` and the texts `restore.*` take an article out of the archive; `editorial_restore_access` gives a person access again. Earlier versions use `versions.*` in the texts, and `restoreVersion` and `restoredContent` in the code.
- "Version": `editorial_versions` and `ArticleVersion` are earlier versions of one article; `analysis_versions` those of an analysis; `LanguageVersion` and `language_version` the same external analysis in the other language. For own articles the names are `translation` (on the article) and `other_language` (on a search hit).
- "Changes": `has_changes`, `changes_published` and "Publicera ändringar" are an editor's saved changes to a published article. `decide.changes` and `changed_by_editor` are about what an editor changed in a contributor's text before a decision.
- "Origin": where content comes from, not the original of a translation.

"Rättad" and "Rättelser" (`analysisStatus.corrected`, `analysis.changes`, `analysis.correctedOn` in `src/editorial/texts.ts`), with the status `corrected` in `analysisModel.ts`, mean that a source has changed an analysis it sent. A correction of Torgny's own article is `corrections.*` in the tool's texts ("rättelse till läsarna"), `Correction` in `src/domain/article.ts` and `article.corrected` in the public texts.

## Where a new field or filter goes

- **Something stored on a reader's device**: `language.ts`, `src/lib/readingList.ts` and `src/lib/clapMemory.ts` are the places on the public site. The pattern is under "Something kept in the browser". `language.test.tsx` asserts that choosing a language stores one item, and that a guess stores none. `src/test/setup.ts` clears localStorage after each test. The planned list of stored information is US-1003. Anything new must also be told in the privacy policy, `src/domain/privacyPolicy.ts` (US-1002).
- **Field on article cards**: a migration if the column is new, `SUMMARY_COLUMNS` in `articles/index.ts`, `ArticleSummaryRow` in `articleHandler.ts`, `ArticleSummary` and its mapper in `src/domain/article.ts`, then `src/test/factories.ts` and `cypress/support/inMemoryRepository.ts`. The search function returns only ids, so it needs no change.
- **Field on the article page only**: as above, with `ARTICLE_COLUMNS`, `ArticleRow`, `Article` and `toArticle` instead, and `ArticleView.tsx`.
- **Field that editors write**: also `editorial.articles` and the functions that name its columns (`content_of`, `article_json`, `release`, `editorial_save`, `editorial_discard`; `20261224090000_commons_images.sql` is a whole example), `ArticleContent` in `src/editorial/model.ts`, a field in `ArticleFields.tsx`, and a line in `Comparison` in `VersionsDialog.tsx`. Kept versions from before it will lack it.
- **Field that contributors write**: also `editorial.contributor_texts`, `contributor_save`, `contributor_submit`, `editorial.contributor_text_json`, `editorial.hand_back`, `contributorModel.ts` and `WriteTextPage.tsx`
- **Something more that readers see about sources**: `editorial.provenance`, `toProvenance` in `src/domain/article.ts`, `ArticleSources.tsx` and texts in both dictionaries. The column is JSON, so it needs no change. `editorial.sources_changed` decides what counts as a change.
- **Rule for what can be published**: `editorial.publish_problems`, the same rule in `publishCheck.ts`, the shared cases in `supabase/tests/editor_tool.test.sql`, and a text for the problem.
- **List filter**: `ArticlesRequest`, `ListFilter`, `parseList` and `handleList` in `articleHandler.ts` (`PageScope` and `parseScope` when it defines a whole page), `listPublished` in `articles/index.ts`, in the in-memory repository and in the handler tests' `fakeRepository`, `ArticleListFilters` in `articleResource.ts`, the feed key in `useArticle.ts`, `useArticleFilters` and `ArticleFilters`.
- **Format**: a migration for the check constraints in `public.articles` and `editorial.articles`, `FORMATS` in both `articleHandler.ts` and `src/domain/article.ts`, and the `format.*` and `formatPlural.*` texts. `src/domain/article.test.ts` checks that the lists agree; it reads the format list from the migration `20261215120000`. What a contributor may suggest is a list of its own.
- **API action**: the request type, `parseArticlesRequest` and `dispatch` in `articleHandler.ts`, then `ArticleRepository` and its three implementations, `articleResource.ts`, a hook in `useArticle.ts`, and `api-documentation.md`.
- **Field in an analysis**: `FeedAnalysis` and `readAnalysis` in `feedFormat.ts`, then `analysisModel.ts` and the page. The content is stored as one JSON value, so no migration is needed. Versions stored earlier will not have the field.
- **Something that the writer reads**:
  - fixed in code: a field in `DraftSurroundings` (`draftHandler.ts`) filled in `write-draft/index.ts`, then a parameter of `writingRequest` (`draftPrompt.ts`)
  - stored in the database: one more field in the answer of `draft_material`, `draftRepository.ts` and the type of `material` in `draftHandler.ts`, then as above. It must be there before the prompt is made. The attitudes are the model.
  - its version, if it has one: a column in `editorial.draft_runs` and a parameter of `draft_start`. A new parameter makes a second function unless the old one is dropped; give it a default, so that the function that is live still can call it (`20261222090000` drops and recreates `draft_start` this way).
  - tests that compare whole answers: `perspective_drafts.test.sql`, `party_attitudes.test.sql`, `draftHandler.test.ts`, `draftPrompt.test.ts`
- **A new reason why no draft can be started**: `Refusal` or the handler's answers in `draftHandler.ts`, `DRAFT_ANSWERS` in `analysisModel.ts`, `REFUSED` in `AnalysisDraft.tsx`, and a text. An older open tool cannot read it.
- **A changed privacy policy**: both languages, `version`, `appliesFrom` and `PRIVACY_APPROVED` in `src/domain/privacyPolicy.ts` (`:22-34`), `PrivacyPage.test.tsx` and `cypress/e2e/privacy.cy.ts`, which count the headings and name the version. Needs the product owner's approval.
- **Changed terms for contributors**: both languages and the version in `src/domain/contributorTerms.ts`, `TERMS_APPROVED`, and a row in `editorial.terms_versions` with the same day, which says whether everybody must accept them again. Described in `supabase/README.md` under "Invitations and sign-in".
- **An e-mail about a text**: `textMail.ts`, the kinds in `editorial.queue_mail` and `mail_next` and the check on `editorial.outgoing_mail` (`20261231130000:61-63`), and `textMail.test.ts`. An e-mail that the guidebook shows must also be changed in `guide.html`, or `guide.test.ts` fails; a new kind has to be added to the list in that test.
- **A label, limit or e-mail that the guidebook shows**: also `guide.html`, and the PDF built again; see "Where the guide and the films are".
- **A changed editorial line**: both languages, `version` and `approvedOn` in `editorialLine.ts`, and a new fingerprint in `editorialLine.test.ts`.
- **A setting for the site's build**: a name that begins with `VITE_` in `src/vite-env.d.ts` (`:3-6`), `.env.example` and `README.md`, and a value in the deploy step "Build frontend" (`ci.yml:283-287`). The checks build with values of their own; see `technology-stack.md` under "Configuration names".
- **Another source**: a row in `editorial.sources` and a secret in Supabase, as described at the top of `20261217090000_source_analyses.sql`. Its coverage area is described at the top of `20261220090000_analysis_languages.sql`.
- **Another edge function**:
  - a folder in `supabase/functions/` with `index.ts` and its own `deno.json`
  - its logic and tests in `supabase/functions/_shared/`, the only place under `functions/` where tests run and types are checked. `readContent`, which reads a request up to a size, is there too.
  - its name in the deploy step in `ci.yml:209-225`, which deploys each function by name
  - the JWT check in `supabase/config.jsonc`, if callers have no Supabase key
  - its secrets, which are set by hand in Supabase
  - checks in the smoke test and in `monitor.yml`, of a kind that stores and sends nothing. Every function but `commons-images` has one.
  - stand-ins in `cypress/support/` and `scripts/articles-stub-server.ts` if the site calls it. The stub server answers 404 for an unknown one.
  - a paragraph in `supabase/README.md`, also about its secret
- **Another scheduled job**: `cron.schedule` in a migration, and a function like `editorial.start_feed_read`, which calls the edge function with a key from Vault. The deploy must tell the database the function's address, as `set_feed_address` does for `feed`; the jobs for `contact`, `mail`, `pictures` and `access` work out theirs from that. A job that only runs SQL needs neither, as `contact-delete` and `texts-clean`. `source_analyses.test.sql:329` shows how a job's schedule is tested. The jobs are listed in `technology-stack.md`.
- **Migration**: `YYYYMMDDHHMMSS_snake_name.sql`. The name must sort after the newest, `20270102090000_article_claps.sql`. Names of today's date do that again since 2027-01-01. The database is shared with Fulcrum, see "Releasing a change" in `architecture.md`; a name must not begin with `fulcrum`. New functions must be closed to the public again, see `api-documentation.md`. Add the migration to the list in `supabase/README.md`, with what happens after a rollback.
- **Function for editors**:
  - a `security definer` function `public.editorial_*` that starts with `editorial.require_editor()` and answers one JSON value
  - the revoke and grant lines at the end of the migration
  - the number of functions in `supabase/tests/editor_tool.test.sql` (`:99`), fifty-one today. The test calls every function with this prefix as people who are not editors and expects a refusal.
  - a call in `editorialResource.ts` and a mapper in `model.ts`, `contributorModel.ts`, `analysisModel.ts` or `attitudesModel.ts`
  - the mocked functions at the top of the page's test, such as `ArticleEditPage.test.tsx`
  - a stand-in in `cypress/support/editorialStub.ts`, which answers 404 for an unknown name
  - if it is about one article, the question whether editors hold it (`editorial.is_open`, `is_listed` or `is_own`)
- **Function for contributors**: the same with the prefix `contributor_`, `editorial.require_contributor` and `contributorResource.ts`. `contributor_writing.test.sql` checks who may run those with that prefix.
- **A right for some editors only**: a boolean column on `editorial.editors`, a SQL function for the administrator like `editorial.allow_attitudes` or `editorial.allow_admin`, clearing it in `editorial.remove_editor`, an outcome `not_allowed` in the function that needs it, and a flag in the answer that the page reads to decide what it offers (`may_change` in `editorial.attitudes_json`). The access test in `editor_tool.test.sql` then still passes for every editor.
- **A new article state**: `editorial.state_of` and every function that reads it (`has_changes`, `article_json`, `editorial_list`, the checks in `editorial_publish`, `editorial_unpublish`, `editorial_discard`, `publish_problems`, `sources_changed`, `analysis_page`, `analysis_json`), `ARTICLE_STATES` in `model.ts`, `FILTERS` in `ArticleListPage.tsx`, `StateBadge` in `ui.tsx`, `PublishPanel.tsx`, the `state.*` texts, and the Cypress stand-in. An older open tool refuses an unknown state, so it must not reach the list before the tool that reads it. The archive avoided this by being a separate field. The same holds for a new state of a contributor's text in `contributorModel.ts`.
- **Function for a background job**: granted to `service_role` only, as `feed_*`, `draft_*`, `access_*` and `mail_*`. `auth.uid()` is empty there: when a person is behind the call, send the id and check it with `editorial.is_editor_now`. `source_analyses.test.sql` expects exactly six functions named `feed_*`, and `perspective_drafts.test.sql` exactly five named `draft_*`.
- **Page in the tool**: a route and a menu link in `EditorPages.tsx` or `ContributorPages.tsx`, an address in `paths.ts`, and texts in both languages in `src/editorial/texts.ts`. The widths and the accessibility check are in `cypress/e2e/editor.cy.ts`, `analyses.cy.ts` and the specs for contributors.
- **Public page**: a route in `src/app/App.tsx`, the links in `navigation.ts`, `SiteFooter.tsx` or `SiteMenu.tsx`, texts in both dictionaries, and `useDocumentMeta` for title, description and canonical address. `ContributorPage` in `src/pages/` is an example with data, and `AboutPage` with text only; see "Where a text page goes". A new data hook must also be added to the mock in `App.test.tsx`.

Public routes are inside the public header and footer and are loaded at once, except the policy and the terms. `/redaktion/*` is outside them, loaded on demand, and needs a sign-in. There is no error boundary. `useScrollToNewPage` starts a new public page at the top, or at the section named in the address, and leaves back navigation alone.
