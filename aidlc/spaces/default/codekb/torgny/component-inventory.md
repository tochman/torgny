# Component Inventory

## Application shell

- **Location**: `src/main.tsx`, `src/app/`
- **Does**: routes, skip link, header with sections and search link, menu with focus handling, footer with links to the reading list, About, Contact and the privacy policy (the menu has the same except Contact), language switch, and the contact address and the company's details (`contact.ts`). Loads the editor tool on demand, outside the public header and footer.
- **Uses**: Pages, Editor tool, Interface language, Shared components

## Pages

- **Location**: `src/pages/`
- **Does**: one component per kind of page: home, article (with the link for reporting an error below the text), section, search, contributor, contributors, reading list, about, editorial line, privacy policy and not found. About, contributors, editorial line and privacy policy are text pages that load nothing. `PrivacyPage` fills in the policy's version and date. `/skribenter` (`ContributorsPage`) lists nobody: it invites readers to write for Torgny, with an e-mail link (US-0213, live 2026-12-29). Each data page handles loading, error, empty and ready, and every page sets its metadata. `ArticlePage` shows `NotFoundPage` for `not_found` and a retry for every other error. The About page holds the contact section: the company and the address (US-1007), a link to the invitation, and the contact form (US-1013). `ContributorPage` shows a profile with the contributor's published articles; it has no tie to an account.
- **Uses**: Resource layer, Shared components, Document metadata hook, Interface language

## Shared components

- **Location**: `src/components/`, `src/components/home/`
- **Does**:
  - Reading: `ArticleView`, `ArticleMeta`, `ArticleLabels`, `RelatedContent`, `SaveArticle` for the reading list, and `ReportError`, an e-mail link with the article filled in
  - Sources: `ArticleSources` with the statement before an external analysis, its sources, the analyses that an own article builds on, and the statement that a piece is Torgny's opinion and written with AI; `AnalysisText`, which shows the text of an analysis and links to other sites
  - Lists: `ArticleCard`, `ArticleFeedList`, `ArticleFilters`, `FormatFilter`, `SelectFilter`, `LoadMore`, `ContributorLink`
  - Forms: `SearchForm`, and `ContactForm` with its reasons, message, name and address, the hidden field against robots, and its states for sending, received, limit and failure
  - Homepage, where article cards name an article's language when it is not the reader's: `LeadStory`, `BigQuestionCard`, `OpposingViewsCard`, `NewsCard`, `ContributorCard`, `AdCard`
  - Feedback: `Skeleton`, `StatusMessage`, `EmptyState`
  - Basics: `ContentLabel`, `TreatedImage`
  - Text pages: `TextPage`, which draws the editorial line and the privacy policy and makes links of the contact address and `imy.se`
- **Uses**: Domain module, Interface language, Image treatment and motion helpers. `RelatedContent` and `ContactForm` also use the Resource layer. `ContactForm` shares the check of a message with the Contact edge function. `ContactForm`, `ReportError` and `TextPage` use the contact address in the Application shell.

`ArticleLabels` shows the format and origin of an article. The source of an external analysis stands where the contributor does, in the byline and on cards. `ArticleView` links to the opposing side with `PairLink` and to the other language of an external analysis with `LanguageVersionLink`. `TranslationInfo` shows how a translation was made and links to the other version of an own article. All three take no space when there is nothing to show, and neither do the line by the date and the section that `ArticleView` has for corrections. `ArticleCard` has a link to the other language below a search hit that has one. List cards name the article's language through `ArticleMeta`; the homepage cards only set `lang`.

## Editor tool

- **Location**: `src/editorial/`, `src/styles/editorial.css`
- **Does**:
  - Sign-in, sign-out and the page for accounts without access: `session.tsx`, `SignInForm`
  - List of articles with state, search and filters: `ArticleListPage`
  - Writing: `ArticleEditPage`, `ArticleFields`, `BodyField`, `ImageUpload`, `CommonsSearch`, `ArticlePreview`
  - Earlier versions, one at a time compared with the form (never with each other) and put back in it: `VersionsDialog`, `versions.ts`
  - Linking a translation to its original, with a mark for how it was made: `TranslationLink`
  - Publishing, scheduling, discarding and unpublishing: `PublishPanel`, which asks with `ConfirmDialog` before discarding or unpublishing
  - Archiving, taking out of the archive and permanent deletion: `ArchiveSection`
  - Reports of errors and corrections to readers, for one article and for all: `CorrectionsSection`, `ReportsPage`, `correctionsModel.ts`
  - Contributors: `ContributorsPage`, `ContributorDialog`
  - Attitudes to the parties: `AttitudesPage`, `attitudesModel.ts`
  - Shared parts: `ui.tsx`, `Dialog`, `useLoaded`, `texts.ts`, `paths.ts`, `stockholmTime.ts`
  - Types and checks of every answer: `model.ts`
- **Uses**: Resource layer, Shared components (`ArticleView`, `AnalysisText`), Domain module, Interface language, Document metadata hook, Source analysis pages

An article has one language, chosen in the form and locked while the article is linked to its other version. The link is shown on the article's page, not in the list.

It is for editors only: a signed-in person who is not one sees a page without access. Sign-in is with e-mail and password, without a page for an invitation or a forgotten password. Saving is by hand, with a warning for unsaved text. `ContributorDialog` makes a profile public when it is saved. Which parts are free of the editor's rights is in `code-structure.md` under "What a writer's view could share".

## Source analysis pages

- **Location**: in `src/editorial/`: `AnalysesPage.tsx`, `AnalysisPage.tsx`, `AnalysisDecision.tsx`, `AnalysisPublishing.tsx`, `AnalysisDraft.tsx`, `DraftPanel.tsx`, `AnalysisReferences.tsx`, `AnalysisParts.tsx`, `AnalysisLinks.tsx`, `analysisModel.ts`
- **Does**: the part of the editor tool for received analyses. Lists them with the state of each source and failed fetches, shows one with text, corrections, documents and evidence, records decisions, marks addresses that no longer work, prepares an article from a selected analysis, and links analyses to an article. An editor can mark a withdrawal as handled, ask for a draft, and check the claims of a draft. `AnalysisLinks` stores each change at once, beside the text, as `TranslationLink` does.
- **Uses**: Resource layer, Editor tool (its shared parts), Shared components (`AnalysisText`), Domain module, Interface language

## Domain module

- **Location**: `src/domain/`
- **Does**: the editorial line for the site, the privacy policy with its version and date (`privacyPolicy.ts`, which takes the contact address from the Application shell), content types, allowed values, validating mappers, provenance, the check of which addresses can be links, reading time, search text cleaning, and the parsers for article bodies and for the text of an analysis. An article body supports subheadings, pull quotes, lists, figures, bold, italics and links. `Article` has at most one `languageVersion` (external analyses) or `translation` (own articles), and a list of `corrections`. A summary has `otherLanguage` only as a search hit.
- **Uses**: nothing

## Resource layer

- **Location**: `src/resources/`
- **Does**:
  - For public pages: calls the function, maps answers and errors. Hooks: `useArticle`, `useHome`, `useRelated`, `useContributor`, `useContributorSearch`, `useSavedArticles`, `useFilterOptions`, and `useArticleFeed` with pages of nine. All of them only read, and there is no cache. All but `useArticle` and `useFilterOptions` send the reader's language and load again when it changes. Errors are `not_found` for 404, `invalid_data` for an answer that cannot be read, and `network` for everything else, also a refused request. The client for these pages (`supabaseClient.ts`) has no sign-in, stores nothing and sets no time limit.
  - For the contact form: `contactResource.ts` sends a message and answers `received`, `limit` or `failed`, within 15 seconds. It never logs what was written.
  - For the editor tool: `editorialResource.ts` signs in, calls the `editorial_*` functions (articles, their versions, archive, reports and corrections, contributors, analyses, drafts and attitudes), asks for drafts, searches Commons, and uploads and removes images, through the full client in `editorialClient.ts`. Each call is one line through `call()` with a mapper. It turns 401 into `session_ended`, 403 into `no_access`, other 4xx into `invalid`, and the rest into `network`.
- **Uses**: Domain module, Articles edge function over HTTP, Editorial schema and functions over HTTP, Article versions function, Article translations schema and functions, Article corrections schema and functions, Article dates function, Article archive schema and functions, Source analysis schema and functions, Draft schema and functions, Party attitudes schema and functions, Write-draft edge function, Commons images edge function and Contact edge function over HTTP

## Interface language

- **Location**: `src/i18n/`
- **Does**: Swedish and English texts of the public site, the current choice, dates in Swedish time, and an announcement for screen readers when the language changes. Stores `torgny.interfaceLanguage` on the device when the reader chooses; without a choice it guesses English or Swedish from the browser, and does not store the guess. The choice is read once at start, and `LanguageSwitch` in `src/app/` changes it from the header, menu, footer and tool. A test asserts that the language part stores nothing else; the public site's only other stored item is the reading list, `torgny.readingList` (`src/lib/readingList.ts`). The editor tool has its own texts and also stores the editor's session, as `torgny.editorial`, and which folding sections are open. The Resource layer sends the language with its requests, and it decides which of two language versions is shown.
- **Uses**: nothing

## Image treatment and motion helpers

- **Location**: `src/lib/`
- **Does**: detects images already in Torgny's style, draws the treatment for the rest, and provides motion classes that respect reduced motion. `backGuard.ts` in the same folder lets the editor tool stop the browser's back button, and `readingList.ts` keeps the articles that a reader has saved, in the browser only.
- **Uses**: nothing

## Document metadata hook

- **Location**: `src/hooks/useDocumentMeta.ts`
- **Does**: sets title, description, canonical link, Open Graph tags and `noindex`, and restores them when the page is left. It keeps one element for each tag, and one `hreflang` alternate for each language it is given (`alternates`). When the first page is left, it also removes every tag that the server marked `data-preview`. It sets no image and no `twitter:` tags.
- **Uses**: Link previews (`OG_LOCALES` only)

## Link previews

- **Location**: `src/preview/edge.ts`, `src/preview/linkPreview.ts`
- **Does**: a Netlify edge function in front of every public page (not `/redaktion`, assets, images or the wordmark) that writes title, description, language, image and canonical address for shared links, for Facebook and others (`og:image`) and for X (`twitter:image`). For `/articles/:slug` and `/skribenter/:slug` it calls the content API's `get` or `contributor` with the anon key and a 1.5-second limit; a 404, a failure or a late answer gives the general preview without a canonical address. The call is pinned to the region `eu-central-1`, without failover. An own article with a linked version gets `hreflang` alternates; the other language of an external analysis is not used. Fixed pages are always described in Swedish. Only images on the site or in the Supabase bucket are used, through Netlify's image service. Answers are not cached. When a part of a page is asked for with `Range`, as Facebook does, the function removes that header and sends the whole page (US-0002, live 2026-12-29). The page is sent as it is if anything fails, and also when Netlify's answer is not status 200. It sends nothing about the reader to Supabase and logs only the kind of error.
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
- **Does**: takes a message from the contact form, refuses robots and wrong fields, saves the message, answers, and sends it to Torgny's mailbox with Resend. Tries again with what was not sent, and says whether something has waited too long. The sender, the recipient and the Swedish text are fixed, so it sends to nobody else. Logs only ids and codes.
- **Uses**: Contact messages schema and functions, Resend

## Editorial line and party attitudes

- **Location**: `supabase/functions/_shared/editorialLine.ts`, `supabase/functions/_shared/partyAttitudes.ts`, `src/domain/editorialLine.ts`, `src/pages/EditorialLinePage.tsx`
- **Does**: the approved public line with its version, in both languages, for readers and the writer; and the list of parties and the scale that the attitudes use, kept in step with `editorial.parties()` and `editorial.attitude_steps()`. The tool uses the same list through `attitudesModel.ts`. The attitudes themselves are stored in the database (see Party attitudes schema and functions). Tests keep `partyAttitudes.ts` out of the public site, and any party's attitude out of the code.
- **Uses**: nothing

## Database schema

- **Location**: `supabase/migrations/`
- **Does**: the public tables `articles`, `contributors` and `ads`, their rules, indexes, read policies and `updated_at` triggers, and functions for filter options and search. Articles are indexed by date, section, format, contributor and pair; the search column has no index. `articles.status` is `draft` or `published`, and the read policy shows a row only when it is published and its date has come. `articles.language` is `sv` or `en`, and nothing in these tables connects two rows in different languages. `search_articles` is newest in the migration of Reader language functions. `paired_article_id` is set to null when the article it points at is deleted; `contributor_id` is not. Every row in `contributors` can be read by everybody, and none is linked to an account. No table in `public` holds anything about readers. Which columns hold personal data is in `api-documentation.md`.
- **Uses**: nothing

## Editorial schema and functions

- **Location**: `supabase/migrations/20261216090000_editor_tool.sql`, with functions replaced in the migrations after it up to `20261224090000_commons_images.sql` (see `code-structure.md`)
- **Does**: the private schema `editorial` with editors, working versions and a record of publications that keeps a copy of every published version; the `public.editorial_*` functions for articles and contributors that check the caller, save with revisions, check, publish, unpublish and discard; the editor check (`is_editor`, `require_editor`), the address lock (`lock_article`, `slug_taken`, an advisory lock while an address is given out), the state (`state_of`), the SQL functions for the administrator (`add_editor`, `remove_editor`, `import_articles`), and the storage bucket `images` with an insert policy for editors only
- **Uses**: Database schema, Supabase Auth and Storage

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
- **Does**: the tables `article_reports`, `article_report_decisions` and `article_corrections` in the private schema, without keys to the article so that they outlive it; five `editorial_*` functions for entering, closing and opening reports and for publishing and withdrawing corrections; and `article_corrections`, which gives readers the corrections of an article that is public right now. Changes no article.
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
- **Does**: the archive mark on a working version and the triggers that refuse changes to an archived article; `editorial_archive`, `editorial_restore` and `editorial_delete`; the administrator right with `allow_admin` and `is_admin_now`; the record of removals, the addresses of deleted articles, and the list of image files that may be removed, with the storage policies for them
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

## Sample and seed content

- **Location**: `supabase/migrations/20261215090100_sample_content.sql`, `supabase/seed.sql`, `public/images/sample/`
- **Does**: fictional sample content that also runs in production, only adding what is missing; separate rows for local database tests, including one draft
- **Uses**: Database schema

## Test suites and stubs

- **Location**: `src/test/`, `*.test.ts(x)`, `supabase/tests/`, `cypress/`, `scripts/`
- **Does**: unit, component, browser, database and integration tests, and the stand-in backends. One stand-in covers the `articles` function and only reads; it runs the real handler over `cypress/fixtures/site.ts`, whose articles are Swedish except two. `SITE_WITH_CORRECTION` adds a correction, `SITE_WITH_TRANSLATION` a linked translation and `SITE_WITH_BOTH_LANGUAGES` an analysis in two languages. Another, `cypress/support/editorialStub.ts`, covers sign-in, the `editorial_*` functions except archive and discard, `write-draft` and image upload, with one editor, one article and two sample analyses, and remembers what is saved and each published version. It does not check rights, and answers 404 for a function it does not know. The contact form is answered with `cy.intercept` in `about.cy.ts`.
- **Uses**: Article request handler, Resource layer

## Continuous integration and deployment

- **Location**: `.github/workflows/ci.yml`, `netlify.toml`, `lighthouserc.json`
- **Does**: four check jobs, then the production deploy from `main` and a smoke test. The deploy stops on a placeholder contact address, an open public sign-up, or a migration in the shared database that belongs neither to Torgny nor to Fulcrum. The smoke test also asks for a part of a page as Facebook does, and requires the whole page with a title, an image, and the same image for X, and that `/integritetspolicy` has its own title. It deploys each function with a line of its own (`ci.yml:195-206`) and tells the database where the feed function is, but neither sets nor checks secrets for any function.
- **Uses**: Test suites and stubs

## Uptime monitor

- **Location**: `.github/workflows/monitor.yml`
- **Does**: twice a day, probes nine live pages and the actions `home`, `list`, `related`, `saved`, `search_contributors`, `filters` and `contributor`, checks that the homepage, the invitation page `/skribenter`, the privacy policy and the newest article have the right `og:title` and a `twitter:image` when asked for in part with `Range`, that the homepage renders a heading, that `/redaktion` shows its sign-in form, that the feed function refuses an unsigned notification, that `write-draft` refuses a call without a sign-in and that no contact message has waited more than two hours, and opens or closes a GitHub issue. It does not see whether a source is read in time; the editor tool shows that.
- **Uses**: the live site and functions

## Product and design documentation

- **Location**: `docs/`, `assets/design/`
- **Does**: epics and stories, open questions, design guidelines, legal findings about the responsible publisher. The editorial line is in code, not here.
- **Uses**: nothing
