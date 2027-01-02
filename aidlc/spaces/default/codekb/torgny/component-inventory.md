# Component Inventory

## Application shell

- **Location**: `src/main.tsx`, `src/app/`
- **Does**: routes, the layout that all public pages and never the tool are drawn in, skip link, header with sections and search link, menu with focus handling, footer with links to the reading list, About, Contact and the privacy policy (the menu has the same except Contact), language switch, and the contact address and the company's details (`contact.ts`). Loads the tool on demand, outside the public header and footer, and also the pages for the privacy policy and the terms for contributors, so that no other page carries their text.
- **Uses**: Pages, Editor tool, Interface language, Shared components

## Pages

- **Location**: `src/pages/`
- **Does**: one component per kind of page: home, article (with the link for reporting an error below the text), section, search, contributor, contributors, reading list, about, editorial line, privacy policy, terms for contributors and not found. About, contributors, editorial line, privacy policy and terms are text pages that load nothing. `/skribenter` (`ContributorsPage`) lists nobody: it invites readers to write for Torgny, with an e-mail link (US-0213), and shows the films, the guidebook and a link to the terms (US-0214). Each data page handles loading, error, empty and ready, and every page sets its metadata. `ArticlePage` shows `NotFoundPage` for `not_found` and a retry for every other error. The About page holds the contact section: the company and the address (US-1007), a link to the invitation, and the contact form (US-1013). `ContributorPage` shows a visible profile with the contributor's published articles.
- **Uses**: Resource layer, Shared components, Document metadata hook, Interface language

## Shared components

- **Location**: `src/components/`, `src/components/home/`
- **Does**:
  - Reading: `ArticleView`, `ArticleMeta`, `ArticleLabels`, `RelatedContent`, `ArticleClaps` with the clap icon and its bubble, `SaveArticle` for the reading list, and `ReportError`, an e-mail link with the article filled in
  - Sources: `ArticleSources` with the statement before an external analysis, its sources, the analyses that an own article builds on, and the statement that a piece is Torgny's opinion and written with AI; `AnalysisText`, which shows the text of an analysis and links to other sites
  - Lists: `ArticleCard`, `ArticleFeedList`, `ArticleFilters`, `FormatFilter`, `SelectFilter`, `LoadMore`, `ContributorLink`
  - Forms: `SearchForm`, and `ContactForm` with its reasons, message, name and address, the hidden field against robots, and its states for sending, received, limit and failure
  - Homepage, where article cards name an article's language when it is not the reader's: `LeadStory`, `BigQuestionCard`, `OpposingViewsCard`, `NewsCard`, `ContributorCard`, `AdCard`
  - The guide for writers: `GuideFilms`, four films in the browser's own player with subtitles, one playing at a time and nothing loaded before play, and a link to the guidebook, also in place of a film that fails; `guideFiles.ts` with the address, size and lengths
  - Feedback: `Skeleton`, `StatusMessage`, `EmptyState`
  - Basics: `ContentLabel`, `TreatedImage`, `pictureAddress.ts`
  - Text pages: `TextPage`, which draws the editorial line, the privacy policy and the terms, also in the tool, and makes links of the contact address and `imy.se`
- **Uses**: Domain module, Interface language, Image treatment and motion helpers. `RelatedContent`, `ContactForm` and `ArticleClaps` also use the Resource layer. `ContactForm` shares the check of a message with the Contact edge function. `ContactForm`, `ReportError` and `TextPage` use the contact address in the Application shell.

`ArticleLabels` shows the format and origin of an article. The source of an external analysis stands where the contributor does, in the byline and on cards. `ArticleView` links to the opposing side with `PairLink` and to the other language of an external analysis with `LanguageVersionLink`. `TranslationInfo` shows how a translation was made and links to the other version of an own article. All three take no space when there is nothing to show, and neither do the line by the date and the section that `ArticleView` has for corrections. `ArticleCard` has a link to the other language below a search hit that has one. List cards name the article's language through `ArticleMeta`; the homepage cards only set `lang`.

## Editor tool

- **Location**: `src/editorial/`, `src/styles/editorial.css`
- **Does**: what editors and contributors share, and the editors' pages
  - Entry, sign-in and the page without access: `EditorialApp.tsx`, `session.tsx`, `SignInForm`. An editor gets `EditorPages.tsx`, a contributor `ContributorPages.tsx`; neither loads the other's. `Frame.tsx` is the bar around both.
  - List of articles with state, search and filters: `ArticleListPage`
  - Writing: `ArticleEditPage`, `ArticleFields`, `BodyField`, `ImageUpload`, `CommonsSearch`, `ArticlePreview`
  - Earlier versions, one at a time compared with the form (never with each other) and put back in it: `VersionsDialog`, `versions.ts` with the comparison `diffText`
  - Linking a translation to its original, with a mark for how it was made: `TranslationLink`
  - Publishing, scheduling, publishing changes, discarding and unpublishing: `PublishPanel`, which asks with `ConfirmDialog` before discarding or unpublishing. For a contributor's text that waits it shows the decision instead.
  - Archiving, taking out of the archive and permanent deletion: `ArchiveSection`, `DeleteForGood`
  - Reports of errors and corrections to readers, for one article and for all: `CorrectionsSection`, `ReportsPage`, `correctionsModel.ts`
  - Contributors' submitted texts: `InboxPage`, `SubmissionPanel`, `DecisionDialog`, `Records`, and `HeldTextPage` and `DeclinedTextPage` for texts that are not the editors' now. Changes to their published texts: `ReviewChangePage`, `Comparison` (US-0211; not read)
  - Profiles and access: `ContributorsPage`, `ContributorDialog`, `AccessSection`, `InviteDialog`, `RemoveAccessDialog`, `ProfileChoice`, `ProfileDialog`
  - Attitudes to the parties: `AttitudesPage`, `attitudesModel.ts`
  - Shared parts: `ui.tsx`, `Dialog`, `useLoaded`, `texts.ts`, `paths.ts`, `stockholmTime.ts`, `menuLink.ts`, `useRouteId.ts`, `useSaveKeys.ts`
  - Types and checks of every answer: `model.ts`, `contributorModel.ts`
- **Uses**: Resource layer, Shared components (`ArticleView`, `AnalysisText`, `TextPage`), Domain module, Interface language, Document metadata hook, Source analysis pages, Contributor pages

An article has one language, chosen in the form and locked while the article is linked to its other version. The link is shown on the article's page, not in the list. Saving is by hand, with a warning for unsaved text. While a contributor's text waits for a decision, `ArticleEditPage` hides the translation, the corrections and the archive.

## Contributor pages

- **Location**: in `src/editorial/`: `ContributorPages.tsx`, `PasswordPage.tsx`, `AskForPassword.tsx`, `TermsToAccept.tsx`, `MyTextsPage.tsx`, `WriteTextPage.tsx`, `WritingParts.tsx`, `DeleteTextDialog.tsx`, `PrivatePictures.tsx`, `contributorModel.ts`
- **Does**: everything a contributor meets in the tool: choosing and recovering a password, accepting the terms, the list of own texts, writing with pictures and preview, submitting, taking back, the editors' comment, deleting, and reading a published text, opening it and copying its link. A published text is changed on a page of its own since US-0211 (`ChangeTextPage.tsx`, `KeptChange.tsx`, `DeleteChangeDialog.tsx`, `changeModel.ts`; found by name, not read). The limits for lengths and pictures are told beside the fields, and the pages link to the guidebook and the films (US-0214). `PrivatePictures` shows pictures that are not public with the person's own sign-in; the editors use it too. The screens, labels and limits are described one by one in the scan of the intent writers-guide, `developer-scan.md`.
- **Uses**: Editor tool (its shared parts), Resource layer, Shared components, Domain module (the terms), Access edge function (the rules for passwords)

## Source analysis pages

- **Location**: in `src/editorial/`: `AnalysesPage.tsx`, `AnalysisPage.tsx`, `AnalysisDecision.tsx`, `AnalysisPublishing.tsx`, `AnalysisDraft.tsx`, `DraftPanel.tsx`, `AnalysisReferences.tsx`, `AnalysisParts.tsx`, `AnalysisLinks.tsx`, `analysisModel.ts`
- **Does**: the part of the editor tool for received analyses. Lists them with the state of each source and failed fetches, shows one with text, corrections, documents and evidence, records decisions, marks addresses that no longer work, prepares an article from a selected analysis, and links analyses to an article. An editor can mark a withdrawal as handled, ask for a draft, and check the claims of a draft. `AnalysisLinks` stores each change at once, beside the text, as `TranslationLink` does.
- **Uses**: Resource layer, Editor tool (its shared parts), Shared components (`AnalysisText`), Domain module, Interface language

## Domain module

- **Location**: `src/domain/`
- **Does**: the editorial line for the site, the privacy policy with its version and date (`privacyPolicy.ts`) and the terms for contributors with theirs (`contributorTerms.ts`), both with a mark for whether they are approved, content types, allowed values, validating mappers, provenance, the check of which addresses can be links, reading time, search text cleaning, and the parsers for article bodies and for the text of an analysis. An article body supports subheadings, pull quotes, lists, figures, bold, italics and links. `Article` has at most one `languageVersion` (external analyses) or `translation` (own articles), and a list of `corrections`. A summary has `otherLanguage` only as a search hit.
- **Uses**: the contact address in the Application shell, for the policy and the terms

## Resource layer

- **Location**: `src/resources/`
- **Does**:
  - For public pages: calls the function, maps answers and errors. Hooks: `useArticle`, `useHome`, `useRelated`, `useContributor`, `useContributorSearch`, `useSavedArticles`, `useFilterOptions`, and `useArticleFeed` with pages of nine. All of them only read, and there is no cache, except that the first request of a page can begin in `index.html` before the code is loaded. All but `useArticle` and `useFilterOptions` send the reader's language and load again when it changes. Errors are `not_found` for 404, `invalid_data` for an answer that cannot be read, and `network` for everything else, also a refused request. The client for these pages (`supabaseClient.ts`) has no sign-in, stores nothing and sets no time limit.
  - For the contact form: `contactResource.ts` sends a message and answers `received`, `limit` or `failed`, within 15 seconds. It never logs what was written.
  - For claps: `clapsResource.ts` gets, saves and takes back, within 15 seconds, and finishes a call after the reader has left the page
  - For editors: `editorialResource.ts` signs in, calls the `editorial_*` functions, asks for drafts, searches Commons, and uploads and removes images, through the full client in `editorialClient.ts`
  - For contributors and access: `contributorResource.ts` (own texts and pictures) and `accessResource.ts` (who the person is, invitations, passwords, waiting texts). `editorialCalls.ts` holds the call that all three use: 401 becomes `session_ended`, 403 `no_access`, other 4xx `invalid`, and the rest `network`.
- **Uses**: Domain module, the functions of every component below over HTTP

## Interface language

- **Location**: `src/i18n/`
- **Does**: Swedish and English texts of the public site, the current choice, dates in Swedish time, and an announcement for screen readers when the language changes. Stores `torgny.interfaceLanguage` on the device when the reader chooses; without a choice it guesses English or Swedish from the browser, and does not store the guess. The choice is read once at start, and `LanguageSwitch` in `src/app/` changes it from the header, menu, footer and tool. A test asserts that the language part stores nothing else; the public site's other stored items are the reading list and the reader's claps (`src/lib/readingList.ts`, `src/lib/clapMemory.ts`). The tool has its own texts and also stores the session, as `torgny.editorial`, and which folding sections are open. The Resource layer sends the language with its requests, and it decides which of two language versions is shown.
- **Uses**: nothing

## Image treatment and motion helpers

- **Location**: `src/lib/`
- **Does**: detects images already in Torgny's style, draws the treatment for the rest, chooses sizes of pictures (`pictureSizes.ts`), and provides motion classes that respect reduced motion. `backGuard.ts` in the same folder lets the tool stop the browser's back button, `readingList.ts` keeps the articles that a reader has saved, in the browser only, and `clapMemory.ts` the reader's own claps.
- **Uses**: nothing

## Document metadata hook

- **Location**: `src/hooks/useDocumentMeta.ts`
- **Does**: sets title, description, canonical link, Open Graph tags and `noindex`, and restores them when the page is left. It keeps one element for each tag, and one `hreflang` alternate for each language it is given (`alternates`). When the first page is left, it also removes every tag that the server marked `data-preview`. It sets no image and no `twitter:` tags.
- **Uses**: Link previews (`OG_LOCALES` only)

## Link previews

- **Location**: `src/preview/edge.ts`, `src/preview/linkPreview.ts`
- **Does**: a Netlify edge function in front of every public address (not `/redaktion`, `/assets/`, `/images/`, `/guide/`, `/bilder/`, `/.netlify/` or the wordmark) that writes title, description, language, image and canonical address for shared links, for Facebook and others (`og:image`) and for X (`twitter:image`). For `/articles/:slug` and `/skribenter/:slug` it calls the content API's `get` or `contributor` with the anon key and a 1.5-second limit; a 404, a failure or a late answer gives the general preview without a canonical address. The call is pinned to the region `eu-central-1`, without failover. An own article with a linked version gets `hreflang` alternates; the other language of an external analysis is not used. A contributor's text says who wrote it. Fixed pages are always described in Swedish. Only images on the site or in the bucket `images` are used, through Netlify's image service. Answers are not cached. When a part is asked for with `Range`, as Facebook does, the function removes that header and sends the whole file (US-0002), also for a file that is not a page; films need parts, which is why `/guide/` is left out. It sends the answer as it is if anything fails, and also when Netlify's answer is not status 200. It sends nothing about the reader to Supabase and logs only the kind of error.
- **Uses**: Domain module, Interface language, Articles edge function over HTTP

## Page behaviour hooks

- **Location**: `src/hooks/useArticleFilters.ts`, `src/hooks/useNearScreen.ts`, `src/hooks/useScrollToNewPage.ts`
- **Does**: keeps filters in the address, waits until a part of the page is near the screen, and decides where a new page starts and gets focus
- **Uses**: Domain module

## Articles edge function

- **Location**: `supabase/functions/articles/`
- **Does**: HTTP, CORS, and the Supabase implementation of the repository for readers. Uses the anon key and does not identify the caller: it reads neither the address nor the headers of a reader. Every article query filters `status = 'published'` as a second guard after the read policy, including the lookups of the opposing side, the other language of an analysis and contributor counts. Links between translations come from `article_translations` and corrections from `article_corrections` and dates from `article_dates`, which check by themselves. Only `get` returns `updated_at`. Lists are ordered by date and then id; with a reader's language they come from `articles_for_reader`. Only reads, and has no limit of rate or size.
- **Uses**: Article request handler, Database schema, Article translations schema and functions, Article corrections schema and functions, Article dates function, Reader language functions

## Article request handler

- **Location**: `supabase/functions/_shared/articleHandler.ts`
- **Does**: validates requests and builds every answer, including search, related content, filter options, homepage slots, opposing pairs, the other language of an external analysis, the linked version of an own article, and the corrections and dates of an article. With a reader's language, every action but `get` and `filters` treats two versions as one. Passes provenance on and reads only the analysis's id in it. `get` and `related` answer 404 for a row that is missing or not published. When the database fails it logs the action and the error; for `saved` and for every request with search words only the error's code, since an error can quote what a reader has saved or searched for (US-1002).
- **Uses**: nothing; storage, log and clock are passed in

## Feed edge function

- **Location**: `supabase/functions/feed/`
- **Does**: entry for notifications and the hourly read. Gives the handler the secrets, the clock and the storage, and lets work go on after the answer. Uses the service role key.
- **Uses**: Feed request handler, Source analysis schema and functions

## Feed request handler

- **Location**: in `supabase/functions/_shared/`: `feedHandler.ts`, `feedFormat.ts`, `feedRepository.ts`
- **Does**: checks signatures and keys, fetches from a source within limits of time and size, checks the format of what it gets, stores it, and records what failed
- **Uses**: the source's feed over HTTPS; storage, log, clock and secrets are passed in

## Write-draft edge function

- **Location**: `supabase/functions/write-draft/`
- **Does**: entry for the tool's requests for drafts. Gives the handler the editorial line, the key to Anthropic, the writer, the storage and the check of the sign-in, and lets the writing go on after the answer. Uses the service role key.
- **Uses**: Draft request handler, Editorial line and party attitudes, Draft schema and functions, Supabase Auth

## Draft request handler

- **Location**: in `supabase/functions/_shared/`: `draftHandler.ts`, `draftPrompt.ts`, `draftFormat.ts`, `draftRepository.ts`, `claudeWriter.ts`
- **Does**: checks a request, makes the prompt, has Claude write, checks the answer and stores the draft or the failure with its cost. Sends nothing about a reader or an editor to Anthropic.
- **Uses**: Editorial line and party attitudes, Anthropic's API; storage, log, key and writer are passed in

## Commons images edge function

- **Location**: `supabase/functions/commons-images/`, and in `supabase/functions/_shared/`: `commons.ts`, `commonsHandler.ts`, `imageHelp.ts`
- **Does**: searches Wikimedia Commons for freely licensed images, copies a chosen one to the bucket `images` with its credit, and asks Claude for search words and alt text. The entry file checks the editor's sign-in, since the platform's key check is off. Commons gets the search words, and Torgny's name and address as the caller. Claude gets an article's headline and standfirst for search words, or the image with its title and description for alt text. The database records which editor asked and what it cost; the log gets only the id of the attempt.
- **Uses**: Commons images schema and functions, Wikimedia Commons, Anthropic's API, Supabase Auth and Storage

## Contact edge function

- **Location**: `supabase/functions/contact/`, and in `supabase/functions/_shared/`: `contactHandler.ts`, `contactMessage.ts`, `contactRepository.ts`
- **Does**: takes a message from the contact form, refuses robots and wrong fields, saves the message, answers, and sends it to Torgny's mailbox with Resend. Tries again with what was not sent, and says whether something has waited too long. The recipient and the Swedish text are fixed, so it sends to nobody else. Logs only ids and codes.
- **Uses**: Contact messages schema and functions, Resend

## Claps edge function

- **Location**: `supabase/functions/claps/`, and `clapsHandler.ts` with its repository in `supabase/functions/_shared/`
- **Does**: gives an article's total, saves and takes back a reader's claps, and says whether it is ready. Makes a hash of the caller's address for the limit. Not read in full.
- **Uses**: Claps schema and functions

## Access edge function

- **Location**: `supabase/functions/access/`, and in `supabase/functions/_shared/`: `accessHandler.ts`, `accessMail.ts`, `accessRepository.ts`, `passwordRules.ts`, `mailer.ts`
- **Does**: sends an invitation that an editor asks for, opens a link, makes the account or sets the password that the person chooses, sends a link for a forgotten password, and deletes accounts of people whose data is gone. Never gives out a sign-in, never says why a link does not work or whether an address has an account, and never changes an account that Torgny did not make, except with a link for a new password. `accessMail.ts` holds the words of the e-mails; the invitation links to the guidebook and the films. Logs only ids and codes.
- **Uses**: Contributor writing schema and functions, Contributor entry schema and functions, Leaving schema and functions, Supabase Auth, Resend

## Mail edge function

- **Location**: `supabase/functions/mail/`, and in `supabase/functions/_shared/`: `mailHandler.ts`, `textMail.ts`, `mailRepository.ts`, `mailer.ts`
- **Does**: sends the e-mails about contributors' texts that wait in the database, one at a time, when the database calls it after a decision and every hour. `textMail.ts` holds the words of the kinds, in both languages; since US-0211 the database has ten, three of them about a change to a published text. Says whether something has waited too long.
- **Uses**: After the decision schema and functions, Resend

## Pictures edge function

- **Location**: `supabase/functions/pictures/`, and in `supabase/functions/_shared/`: `picturesHandler.ts`, `picturesRepository.ts`
- **Does**: gives readers the pictures in contributors' published texts at `/bilder/<text>/<file>` on the site, after asking the database whether the picture is public right now, with a few minutes in caches, and deletes files that nothing uses every night
- **Uses**: Contributor pictures schema and functions, Supabase Storage

## Editorial line and party attitudes

- **Location**: `supabase/functions/_shared/editorialLine.ts`, `supabase/functions/_shared/partyAttitudes.ts`, `src/domain/editorialLine.ts`, `src/pages/EditorialLinePage.tsx`
- **Does**: the approved public line with its version, in both languages, for readers and the writer; and the list of parties and the scale that the attitudes use, kept in step with `editorial.parties()` and `editorial.attitude_steps()`. The tool uses the same list through `attitudesModel.ts`. The attitudes themselves are stored in the database (see Party attitudes schema and functions). Tests keep `partyAttitudes.ts` out of the public site, and any party's attitude out of the code.
- **Uses**: nothing

## Database schema

- **Location**: `supabase/migrations/`
- **Does**: the public tables `articles`, `contributors` and `ads`, their rules, indexes, read policies and `updated_at` triggers, and functions for filter options and search. Articles are indexed by date, section, format, contributor and pair; the search column has no index. `articles.status` is `draft` or `published`, and the read policy shows a row only when it is published and its date has come. `articles.language` is `sv` or `en`, and nothing in these tables connects two rows in different languages. `search_articles` is newest in the migration of Reader language functions. `paired_article_id` is set to null when the article it points at is deleted; `contributor_id` is not. A row in `contributors` can be read by everybody once its `visible_from` has come. No table in `public` holds anything about readers. Which columns hold personal data is in `api-documentation.md`.
- **Uses**: nothing

## Editorial schema and functions

- **Location**: `supabase/migrations/20261216090000_editor_tool.sql`, with functions replaced in many migrations after it (see `code-structure.md`)
- **Does**: the private schema `editorial` with editors, working versions and a record of publications that keeps a copy of every published version; the `public.editorial_*` functions for articles and contributors that check the caller, save with revisions, check, publish, unpublish and discard; the editor check (`is_editor`, `require_editor`), the address lock (`lock_article`, `slug_taken`, an advisory lock while an address is given out), the state (`state_of`), the one function that writes the public row (`release`), the SQL functions for the administrator (`add_editor`, `remove_editor`, `import_articles`), and the storage bucket `images` with an insert policy for editors only
- **Uses**: Database schema, Supabase Auth and Storage

## Contributor writing schema and functions

- **Location**: `supabase/migrations/20261231090000_contributor_writing.sql`
- **Does**: who may write (`editorial.contributors`), links with only a fingerprint of their code (`access_links`), the limit on e-mails (`code_mails`), contributors' own copies of texts (`contributor_texts`, one row with one state for each) and what has happened to them (`review_records`); `from_contributor` and `held_by` on the working version; the `access_*` functions for invitations; `tool_me`; `contributor_texts`, `contributor_text`, `contributor_save` and `contributor_submit`; `editorial_access` and `editorial_waiting`. Every function for editors about one article now leaves out a text that its writer holds, and triggers keep the byline, the label and the links to analyses and translations of a contributor's text as they are.
- **Uses**: Editorial schema and functions, Supabase Auth

## Contributor entry schema and functions

- **Location**: `supabase/migrations/20261231100000_contributor_entry.sql`
- **Does**: the versions of the terms and who has accepted them (`terms_versions`, `terms_acceptances`), `contributor_accept_terms`, the link for a forgotten password (`access_forgot`) with its limits, and the rule that nobody reads or writes before the terms are accepted
- **Uses**: Contributor writing schema and functions

## Contributor decisions schema and functions

- **Location**: `supabase/migrations/20261231110000_contributor_decisions.sql`
- **Does**: `editorial_return` and `editorial_decline` with a comment, `contributor_take_back`, `editorial_past_submissions`, `editorial_records`, publishing of a contributor's text with the copy back to the writer, the tie between a person and a profile (`editorial_connect_profile`, `editorial_save_profile`), and `public.contributors.visible_from`, which a trigger sets when the first text becomes public
- **Uses**: Contributor writing schema and functions, Editorial schema and functions

## Contributor pictures schema and functions

- **Location**: `supabase/migrations/20261231120000_contributor_pictures.sql`
- **Does**: the private bucket `contributor-pictures` with its policies, who may open and add a file, the limits of 50 and 100, `public_picture` for the Pictures edge function, `contributor_delete`, and the nightly job `pictures-clean`
- **Uses**: Contributor decisions schema and functions, Supabase Storage, `pg_cron`, `pg_net`

## After the decision schema and functions

- **Location**: `supabase/migrations/20261231130000_after_the_decision.sql`
- **Does**: the queue `editorial.outgoing_mail`, filled by a trigger on `review_records`, with `mail_next`, `mail_result` and `mail_waiting`, the jobs `mail-retry` and `mail-delete`; taking down a contributor's text or cancelling its time so that it becomes the writer's draft again; `contributor_opened`; and a wider search for where an image is used
- **Uses**: Contributor decisions schema and functions, Contributor pictures schema and functions, `pg_cron`, `pg_net`

## Leaving schema and functions

- **Location**: `supabase/migrations/20261231140000_leaving.sql`
- **Does**: taking away and giving back access (`editorial_removal_preview`, `editorial_remove_access`, `editorial_restore_access`), what happens to each text and when (`text_fate`), and the nightly jobs `texts-clean`, `people-clean` and `accounts-clean` with a record of their runs (`cleaning_runs`); `editorial_declined_text` and a new `editorial_delete`
- **Uses**: After the decision schema and functions, Access edge function

## Published changes schema and functions

- **Location**: `supabase/migrations/20270101090000_published_changes.sql`
- **Does**: a contributor's change to a published text (US-0211): the tables `text_changes` and `change_records`, five `contributor_*` and four `editorial_*` functions for signed-in people only, publishing with or without a correction in one step, three kinds of e-mail, and words added to the functions for pictures, nights and people who leave. Answers and arguments are in `api-documentation.md`.
- **Uses**: Editorial schema and functions, Contributor writing schema and functions, After the decision schema and functions, Leaving schema and functions, Article corrections schema and functions

## Article versions function

- **Location**: `supabase/migrations/20261225090000_article_versions.sql`
- **Does**: `editorial_versions`, which gives editors every kept version of an article, newest first and without its sources. Only reads. Putting a version back is done in the tool's form and stored with `editorial_save`.
- **Uses**: Editorial schema and functions

## Article translations schema and functions

- **Location**: `supabase/migrations/20261226090000_article_translations.sql`
- **Does**: the table `editorial.article_translations` with one row for each link between a translation and its original; `editorial_translation`, `editorial_set_translation` and `editorial_remove_translation` for the tool; the trigger that locks the language of a linked article; `article_translations`, which gives readers the links between articles that are public right now; and a version of `search_articles`, since replaced, that made two linked hits one
- **Uses**: Editorial schema and functions, Database schema

## Article corrections schema and functions

- **Location**: `supabase/migrations/20261228090000_article_corrections.sql`
- **Does**: the tables `article_reports`, `article_report_decisions` and `article_corrections` in the private schema, without keys to the article so that they outlive it; five `editorial_*` functions for entering, closing and opening reports and for publishing and withdrawing corrections; and `article_corrections`, which gives readers the corrections of an article that is public right now. Changes no article, and points at no version of one.
- **Uses**: Editorial schema and functions, Database schema

## Article dates function

- **Location**: `supabase/migrations/20261229090000_article_dates.sql`
- **Does**: `article_dates`, which gives readers and the tool's preview the first date of publication, if the article has been published again, and the time of the latest published change. Reads the working version and the record of publications with the owner's rights, checks by itself that the article is public, and stores nothing.
- **Uses**: Editorial schema and functions, Database schema

## Reader language functions

- **Location**: `supabase/migrations/20261227090000_reader_language.sql`
- **Does**: `language_versions`, which joins linked translations and the two languages of an external analysis; `articles_for_reader`, the published articles that match, without those that also match in the reader's language; and `search_articles` with a last parameter for that language. All run with the caller's rights and are open to readers.
- **Uses**: Database schema, Article translations schema and functions

## Article archive schema and functions

- **Location**: `supabase/migrations/20261223090000_article_archive.sql`
- **Does**: the archive mark on a working version and the triggers that refuse changes to an archived article; `editorial_archive`, `editorial_restore` and `editorial_delete` (the first and last since replaced for contributors' texts); the administrator right with `allow_admin` and `is_admin_now`; the record of removals, the addresses of deleted articles, and the list of image files that may be removed, with the storage policies for them
- **Uses**: Editorial schema and functions, Draft schema and functions, Supabase Storage

## Commons images schema and functions

- **Location**: `supabase/migrations/20261224090000_commons_images.sql`
- **Does**: `lead_image_source_url` in both article tables and in the kept versions from then on, the record of what image help costs, which counts in the drafts' budget, and three functions for the Commons images edge function
- **Uses**: Editorial schema and functions, Draft schema and functions

## Source analysis schema and functions

- **Location**: `supabase/migrations/20261217090000_source_analyses.sql`, `supabase/migrations/20261218090000_analysis_review.sql`
- **Does**:
  - Receiving: sources, analyses with all their versions, failed fetches, six `feed_*` functions for the Feed edge function, and the hourly job
  - Review: decisions on versions, marks on addresses, and preparing an article from a selected analysis
  - Use: links between articles and analyses, the flag for withdrawn ones, and the sources that readers see
  - Eight `editorial_*` functions for the tool
- **Uses**: Editorial schema and functions, `pg_cron`, `pg_net` and Vault

## Analysis review schema and functions

- **Location**: `supabase/migrations/20261218090000_analysis_review.sql`, with `provenance` and `editorial_prepare_analysis` replaced in `supabase/migrations/20261220090000_analysis_languages.sql`
- **Does**: decisions about versions, marks on references, preparing an article from a selected version in one language, the check before it is published, and `editorial.provenance`, which builds what readers see. Adds `provenance` to `public.articles` and to the kept versions, lets an external analysis lack a contributor, and replaces several functions of the two migrations before it, among them `release`, `publish_problems` and `search_articles`. The later migration puts the analysis's id in the provenance, which is how the two languages find each other.
- **Uses**: Editorial schema and functions, Source analysis schema and functions, Database schema

## Draft schema and functions

- **Location**: `supabase/migrations/20261219090000_perspective_drafts.sql`, `supabase/migrations/20261221090000_drafts_as_analysis.sql`, and `draft_finish` also in `supabase/migrations/20261220090000_analysis_languages.sql`
- **Does**: the attempts to write drafts and the month's budget, five `draft_*` functions for the Write-draft edge function, and `editorial_drafts` and `editorial_review_draft` for the tool. Replaces functions for saving, publishing, lists and provenance so that a perspective piece keeps its label, its source and its flag. A finished attempt names its article, which it is the proof of AI writing for.
- **Uses**: Editorial schema and functions, Source analysis schema and functions, Analysis review schema and functions

## Party attitudes schema and functions

- **Location**: `supabase/migrations/20261222090000_party_attitudes.sql`
- **Does**: the table `editorial.party_attitudes` with every version, the right `editors.may_change_attitudes` and `editorial.allow_attitudes` to give it, `editorial_attitudes` and `editorial_save_attitudes` for the tool, the attitudes in `draft_material`, their version in `draft_start` and `draft_runs.attitudes_version`, and in `article_json` for editors only. The first right for some editors and not others, and the model for the administrator right.
- **Uses**: Editorial schema and functions, Draft schema and functions

## Contact messages schema and functions

- **Location**: `supabase/migrations/20261230090000_contact_messages.sql`
- **Does**: the table `editorial.contact_messages`, four `contact_*` functions for the Contact edge function with the limits and the check for repeated messages, the hourly job `contact-retry`, and the nightly job `contact-delete`, which removes messages after 12 months
- **Uses**: `pg_cron`, `pg_net` and Vault (the address of the feed function)

## Claps schema and functions

- **Location**: `supabase/migrations/20270102090000_article_claps.sql`
- **Does**: the tables `article_claps`, `clap_addresses` and `claps_off`, three `claps_*` functions for the Claps edge function, `editorial_claps` and `editorial_set_claps` for editors, and the hourly job `clap-addresses-delete`. Not read in full.
- **Uses**: Database schema, Editorial schema and functions, Article translations schema and functions, `pg_cron`

## Sample and seed content

- **Location**: `supabase/migrations/20261215090100_sample_content.sql`, `supabase/seed.sql`, `public/images/sample/`
- **Does**: fictional sample content that also runs in production, only adding what is missing; separate rows for local database tests, including one draft
- **Uses**: Database schema

## Test suites and stubs

- **Location**: `src/test/`, `*.test.ts(x)`, `supabase/tests/`, `cypress/`, `scripts/`
- **Does**: unit, component, browser, database and integration tests, and the stand-in backends.
  - The `articles` function, which only reads: the real handler over `cypress/fixtures/site.ts`, whose people and texts are made up and mostly Swedish. Used by `cy.stubArticlesApi()` and by `scripts/articles-stub-server.ts` for an ordinary browser. `SITE_WITH_CORRECTION` adds a correction, `SITE_WITH_TRANSLATION` a linked translation and `SITE_WITH_BOTH_LANGUAGES` an analysis in two languages.
  - The tool, `cypress/support/editorialStub.ts`, only inside Cypress: sign-in, the `editorial_*` functions except discard, `write-draft`, image upload, invitations, passwords, terms, and a contributor's texts from draft to decision, with one editor, one contributor, one article and two sample analyses. It remembers what is saved, and a test can change access, terms, sign-in and what somebody else does. It keeps one state and one list of records for each text id, does not check rights, sends no e-mail, and answers 404 for a function it does not know.
  - The contact form is answered with `cy.intercept` in `about.cy.ts`, and claps in `commands.ts` with `clapsStub.ts`, which `scripts/articles-stub-server.ts` uses too.
  - The guide: `src/guide/guide.test.ts` compares labels, limits, e-mails and file sizes in the guidebook and films with the code.
- **Uses**: Article request handler, Resource layer

## Continuous integration and deployment

- **Location**: `.github/workflows/ci.yml`, `netlify.toml`, `lighthouserc.json`
- **Does**: four check jobs, then the production deploy from `main` and a smoke test. The deploy stops on a placeholder contact address, terms or a policy that are not marked as approved, a missing key for claps, an open public sign-up, or a migration in the shared database that belongs neither to Torgny nor to Fulcrum. It deploys each of the nine functions with a line of its own, tells the database where the feed function is, and checks that `claps` is ready before the site is changed. The key for claps is the only function secret that it checks. The smoke test also asks for a part of a page as Facebook does, and requires the whole page with a title, an image, and the same image for X, and that the policy and the terms have their own titles.
- **Uses**: Test suites and stubs

## Uptime monitor

- **Location**: `.github/workflows/monitor.yml`
- **Does**: twice a day, probes the live pages and the actions `home`, `list`, `related`, `saved`, `search_contributors`, `filters` and `contributor`, checks that the homepage, the invitation page `/skribenter`, the terms, the privacy policy and the newest article have the right `og:title` and a `twitter:image` when asked for in part with `Range`, that the guidebook and the films can be fetched in parts with the right type, that the homepage renders a heading, that `/redaktion` shows its sign-in form, that the feed function refuses an unsigned notification, that `write-draft` refuses a call without a sign-in, that `access` says no to a made-up link and that deletions are not late, that `claps` is ready, that `/bilder/` leads to the function `pictures`, whose cleaning is not late, and that no contact message and no e-mail about a text has waited too long. Opens or closes a GitHub issue. It does not see whether a source is read in time; the tool shows that.
- **Uses**: the live site and functions

## Product and design documentation

- **Location**: `docs/`, `assets/design/`
- **Does**: epics and stories, open questions, design guidelines, legal findings about the responsible publisher, and in `docs/guide/` the sources of the guidebook and the films with how to make them again. The editorial line, the policy and the terms are in code, not here.
- **Uses**: the guide quotes the tool's texts, limits and e-mails; `guide.test.ts` compares them
