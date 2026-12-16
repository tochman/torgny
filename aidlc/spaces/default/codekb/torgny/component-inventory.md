# Component Inventory

## Application shell

- **Location**: `src/main.tsx`, `src/app/`
- **Does**: routes, skip link, header with sections and search link, menu with focus handling, footer with links to About and Contact, language switch, and the contact address. Loads the editor tool on demand, outside the public header and footer.
- **Uses**: Pages, Editor tool, Interface language, Shared components

## Pages

- **Location**: `src/pages/`
- **Does**: one component per kind of page: home, article, section, search, contributor, contributors, about, editorial line and not found. Each data page handles loading, error, empty and ready, and every page sets its metadata.
- **Uses**: Resource layer, Shared components, Document metadata hook, Interface language

## Shared components

- **Location**: `src/components/`, `src/components/home/`
- **Does**:
  - Reading: `ArticleView`, `ArticleMeta`, `ArticleLabels`, `RelatedContent`
  - Sources: `ArticleSources` with the statement before an external analysis, its sources, the analyses that an own article builds on, and the statement that a piece is Torgny's opinion and written with AI; `AnalysisText`, which shows the text of an analysis and links to other sites
  - Lists: `ArticleCard`, `ArticleFeedList`, `ArticleFilters`, `FormatFilter`, `SelectFilter`, `LoadMore`, `ContributorLink`
  - Search: `SearchForm`, the only public form with a text field
  - Homepage: `LeadStory`, `BigQuestionCard`, `OpposingViewsCard`, `NewsCard`, `ContributorCard`, `AdCard`
  - Feedback: `Skeleton`, `StatusMessage`, `EmptyState`
  - Basics: `ContentLabel`, `TreatedImage`
- **Uses**: Domain module, Interface language, Image treatment and motion helpers. `RelatedContent` also uses the Resource layer.

`ArticleLabels` shows the format and origin of an article. The source of an external analysis stands where the contributor does, in the byline and on cards.

## Editor tool

- **Location**: `src/editorial/`, `src/styles/editorial.css`
- **Does**:
  - Sign-in, sign-out and the page for accounts without access: `session.tsx`, `SignInForm`
  - List of articles with state, search and filter: `ArticleListPage`
  - Writing: `ArticleEditPage`, `ArticleFields`, `BodyField`, `ImageUpload`, `ArticlePreview`
  - Publishing, scheduling, discarding and unpublishing: `PublishPanel`
  - Contributors: `ContributorsPage`, `ContributorDialog`
  - Shared parts: `ui.tsx`, `Dialog`, `useLoaded`, `texts.ts`, `paths.ts`
  - Types and checks of every answer: `model.ts`
- **Uses**: Resource layer, Shared components (`ArticleView`, `AnalysisText`), Domain module, Interface language, Document metadata hook, Source analysis pages

## Source analysis pages

- **Location**: in `src/editorial/`: `AnalysesPage.tsx`, `AnalysisPage.tsx`, `AnalysisDecision.tsx`, `AnalysisPublishing.tsx`, `AnalysisDraft.tsx`, `DraftPanel.tsx`, `AnalysisReferences.tsx`, `AnalysisParts.tsx`, `AnalysisLinks.tsx`, `analysisModel.ts`
- **Does**: the part of the editor tool for received analyses. Lists them with the state of each source and failed fetches, shows one with text, corrections, documents and evidence, records decisions, marks addresses that no longer work, prepares an article from a selected analysis, and links analyses to an article. An editor can mark a withdrawal as handled, ask for a draft, and check the claims of a draft.
- **Uses**: Resource layer, Editor tool (its shared parts), Shared components (`AnalysisText`), Domain module, Interface language

## Domain module

- **Location**: `src/domain/`
- **Does**: the editorial line for the site, content types, allowed values, validating mappers, provenance, the check of which addresses can be links, reading time, search text cleaning, and the parsers for article bodies and for the text of an analysis. An article body supports subheadings, pull quotes, lists, figures, bold, italics and links.
- **Uses**: nothing

## Resource layer

- **Location**: `src/resources/`
- **Does**:
  - For public pages: calls the function, maps answers and errors. Hooks: `useArticle`, `useHome`, `useRelated`, `useContributor`, `useContributors`, `useContributorSearch`, `useFilterOptions`, and `useArticleFeed` with pages of nine. All of them only read, and there is no cache.
  - For the editor tool: `editorialResource.ts` signs in, calls the `editorial_*` functions, those about analyses included, asks for drafts, and uploads images, through the full client in `editorialClient.ts`
- **Uses**: Domain module, Articles edge function over HTTP, Editorial schema and functions over HTTP, Source analysis schema and functions, Draft schema and functions and Write-draft edge function over HTTP

## Interface language

- **Location**: `src/i18n/`
- **Does**: Swedish and English texts of the public site, the current choice, dates in Swedish time, and an announcement for screen readers when the language changes. Stores `torgny.interfaceLanguage` on the device; Swedish is the default. A test asserts that the public site stores nothing else. The editor tool has its own texts and also stores the editor's session, as `torgny.editorial`.
- **Uses**: nothing

## Image treatment and motion helpers

- **Location**: `src/lib/`
- **Does**: detects images already in Torgny's style, draws the treatment for the rest, and provides motion classes that respect reduced motion. `backGuard.ts` in the same folder lets the editor tool stop the browser's back button.
- **Uses**: nothing

## Document metadata hook

- **Location**: `src/hooks/useDocumentMeta.ts`
- **Does**: sets title, description, canonical link, Open Graph tags and `noindex`, and restores them when the page is left
- **Uses**: nothing

## Link previews

- **Location**: `src/preview/edge.ts`, `src/preview/linkPreview.ts`
- **Does**: a Netlify edge function in front of the public pages that writes title, description, language and image for shared links. The page is sent as it is if anything fails.
- **Uses**: Domain module, Interface language, Articles edge function over HTTP

## Page behaviour hooks

- **Location**: `src/hooks/useArticleFilters.ts`, `src/hooks/useNearScreen.ts`, `src/hooks/useScrollToNewPage.ts`
- **Does**: keeps filters in the address, waits until a part of the page is near the screen, and decides where a new page starts and gets focus
- **Uses**: Domain module

## Articles edge function

- **Location**: `supabase/functions/articles/`
- **Does**: HTTP, CORS, and the Supabase implementation of the repository for readers. Uses the anon key and does not identify the caller.
- **Uses**: Article request handler, Database schema

## Article request handler

- **Location**: `supabase/functions/_shared/articleHandler.ts`
- **Does**: validates requests and builds every answer, including search, related content, filter options, homepage slots, opposing pairs and the other language of an external analysis. Passes provenance on and reads only the analysis's id in it.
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
- **Does**: checks a request, makes the prompt, has Claude write, checks the answer and stores the draft or the failure with its cost
- **Uses**: Editorial line and party attitudes, Anthropic's API; storage, log, key and writer are passed in

## Editorial line and party attitudes

- **Location**: `supabase/functions/_shared/editorialLine.ts`, `supabase/functions/_shared/partyAttitudes.ts`, `src/domain/editorialLine.ts`, `src/pages/EditorialLinePage.tsx`
- **Does**: the approved public line with its version, in both languages, for readers and the writer; and the internal attitudes to the parties, for the writer only. Tests keep the attitudes out of the site and tie both texts to the version.
- **Uses**: nothing

## Database schema

- **Location**: `supabase/migrations/`
- **Does**: the public tables `articles`, `contributors` and `ads`, their rules, indexes, read policies and `updated_at` triggers, and functions for filter options and search. Articles are indexed by date, section, format, contributor and pair; the search column has no index.
- **Uses**: nothing

## Editorial schema and functions

- **Location**: `supabase/migrations/20261216090000_editor_tool.sql`, with functions replaced in the migrations after it (see `code-structure.md`)
- **Does**: the private schema `editorial` with editors, working versions and a record of publications; nine `public.editorial_*` functions that check the caller, save with revisions, check and publish; and the storage bucket `images`
- **Uses**: Database schema, Supabase Auth and Storage

## Source analysis schema and functions

- **Location**: `supabase/migrations/20261217090000_source_analyses.sql`, `supabase/migrations/20261218090000_analysis_review.sql`
- **Does**:
  - Receiving: sources, analyses with all their versions, failed fetches, six `feed_*` functions for the Feed edge function, and the hourly job
  - Review: decisions on versions, marks on addresses, and preparing an article from a selected analysis
  - Use: links between articles and analyses, the flag for withdrawn ones, and the sources that readers see
  - Eight `editorial_*` functions for the tool
- **Uses**: Editorial schema and functions, `pg_cron`, `pg_net` and Vault

## Analysis review schema and functions

- **Location**: `supabase/migrations/20261218090000_analysis_review.sql`
- **Does**: decisions about versions, marks on references, preparing an article from a selected version in one language, the check before it is published, and `editorial.provenance`, which builds what readers see. Adds `provenance` to `public.articles`, lets an external analysis lack a contributor, and replaces several functions of the two migrations before it, among them `release`, `publish_problems` and `search_articles`.
- **Uses**: Editorial schema and functions, Source analysis schema and functions, Database schema

## Draft schema and functions

- **Location**: `supabase/migrations/20261219090000_perspective_drafts.sql`, `supabase/migrations/20261221090000_drafts_as_analysis.sql`, and `draft_finish` also in `supabase/migrations/20261220090000_analysis_languages.sql`
- **Does**: the attempts to write drafts and the month's budget, five `draft_*` functions for the Write-draft edge function, and `editorial_drafts` and `editorial_review_draft` for the tool. Replaces functions for saving, publishing, lists and provenance so that a perspective piece keeps its label, its source and its flag.
- **Uses**: Editorial schema and functions, Source analysis schema and functions, Analysis review schema and functions

## Sample and seed content

- **Location**: `supabase/migrations/20261215090100_sample_content.sql`, `supabase/seed.sql`, `public/images/sample/`
- **Does**: fictional sample content that also runs in production, only adding what is missing; separate rows for local database tests, including one draft
- **Uses**: Database schema

## Test suites and stubs

- **Location**: `src/test/`, `*.test.ts(x)`, `supabase/tests/`, `cypress/`, `scripts/`
- **Does**: unit, component, browser, database and integration tests, and the stand-in backends. One stand-in covers the `articles` function and only reads. Another, `cypress/support/editorialStub.ts`, covers sign-in, the `editorial_*` functions, `write-draft` and image upload, with a few sample analyses, and remembers what is saved.
- **Uses**: Article request handler, Resource layer

## Continuous integration and deployment

- **Location**: `.github/workflows/ci.yml`, `netlify.toml`, `lighthouserc.json`
- **Does**: four check jobs, then the production deploy from `main` and a smoke test. The deploy stops on a placeholder contact address or an open public sign-up. It tells the database where the feed function is, but sets no secrets for any function.
- **Uses**: Test suites and stubs

## Uptime monitor

- **Location**: `.github/workflows/monitor.yml`
- **Does**: twice a day, probes seven live pages and the actions `home`, `list`, `related`, `search_contributors`, `filters` and `contributor`, checks that the homepage renders a heading, that `/redaktion` shows its sign-in form that the feed function refuses an unsigned notification and that `write-draft` refuses a call without a sign-in, and opens or closes a GitHub issue. It does not see whether a source is read in time; the editor tool shows that.
- **Uses**: the live site and functions

## Product and design documentation

- **Location**: `docs/`, `assets/design/`
- **Does**: epics and stories, open questions, design guidelines, legal findings about the responsible publisher. The editorial line is in code, not here.
- **Uses**: nothing
