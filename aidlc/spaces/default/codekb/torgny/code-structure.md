# Code Structure

## Layout

| Folder | Holds |
|---|---|
| `src/app/` | Routes, header, menu, footer, navigation list, contact address, language switch |
| `src/pages/` | One file per page: home, article, section, search, contributor, contributors, about, not found |
| `src/components/` | Shared building blocks; `home/` has the homepage cards |
| `src/editorial/` | The editor tool: pages, forms, dialogs, sign-in, review of analyses, answer checks, its own texts |
| `src/domain/` | Types, allowed values, validating mappers, the parsers for article and analysis text |
| `src/resources/` | The only code that talks to Supabase, and the hooks pages use |
| `src/hooks/` | Title and meta tags, filters in the address, loading near the screen, where a new page starts |
| `src/i18n/` | Swedish and English texts of the public site, language provider, formatting |
| `src/preview/` | The Netlify edge function that writes link previews; bundled by `vite.edge.config.ts` |
| `src/lib/` | Image detection and treatment, motion, text helpers, a guard for the browser's back button |
| `src/styles/` | Tailwind setup and design tokens; `editorial.css` belongs to the tool |
| `src/test/` | Test data, render helpers, test of the sample content migration; `editorial*` files for the tool |
| `supabase/functions/articles/` | Entry and database queries of the function for readers |
| `supabase/functions/feed/` | Entry of the function that receives analyses |
| `supabase/functions/_shared/` | The logic of both functions, and its tests |
| `supabase/migrations/`, `supabase/tests/` | Schema, sample content, pgTAP tests and two integration tests |
| `cypress/` | Browser tests, sample site data, in-memory repository, stand-in for the tool's backend |
| `scripts/` | Stand-in for the function `articles`, used by Lighthouse |
| `docs/` | Epics, features, design guidelines, legal note |
| `assets/design/` | Design references; not shipped |
| `public/` | Wordmark and sample images with credits |

## Entry points

- Browser: `index.html`, `src/main.tsx`, `src/app/App.tsx`
- Editor tool: `src/editorial/EditorialApp.tsx`, loaded on demand by `App.tsx`
- Backend for readers: `supabase/functions/articles/index.ts`
- Backend for the tool: the `editorial_*` functions in `20261216090000_editor_tool.sql`, `20261217090000_source_analyses.sql` and `20261218090000_analysis_review.sql`. The last one replaces several of the earlier ones, so read it first.
- Link previews: `src/preview/edge.ts`
- Receiving: `supabase/functions/feed/index.ts`, and the job `feed-read` in the database
- Local stand-in for the backend: `scripts/articles-stub-server.ts`

## Patterns

- **Layering**: see `architecture.md`.
- **Results, not exceptions**: the resource layer returns a typed success or error and logs the cause. For public content only 404 is told apart; every other HTTP error becomes `network`. The editorial resource tells five errors apart, see `api-documentation.md`.
- **Optional means absent**: mappers drop empty values, so components only check whether a field exists. In the tool's forms, empty text stands for a missing value.
- **Not given means null**: in an analysis, what the source did not give is null, and the page says so. It is never filled in. A document without an id, or a reference without a name, has empty text there instead.
- **Texts**: every interface text is a key present in both dictionaries. A test keeps the public ones in step, and the type checker the tool's.
- **Two languages on one page**: an article or analysis carries its own `lang`; interface parts inside it carry the interface language.
- **Filters in the address**: `?format=`, `?coverage=`, `?topic=`, `?language=` and, on the search page, `?q=`, so a view can be shared. Unknown values are ignored, and the canonical address leaves the filters out. The tool's lists do the same with `?q=`, `?status=` and, for analyses, `?decision=`.
- **Only what exists is shown**: there are no placeholders for coming features. Tests assert that no button on a public page is disabled and that nothing says "kommer snart".
- **Private texts stay private**: search texts are never written to the log. The tool logs only the status and code of an error, never a text, address or password. The feed function logs a source, an id and a reason, never content or a secret. Tests check all three.
- **Repository interface**: each handler sees only an interface for storage. `ArticleRepository` is implemented for Supabase, for Cypress and in the handler tests; the one for the feed in `feedRepository.ts` and in its tests.
- **Safe to try again**: an id for something new is made once in the browser, so a lost answer followed by another try cannot make two.
- **Comments cite requirements**: `FR` and `NFR` ids refer to the requirements of earlier AI-DLC work. The same number means different things in different files; "review FR" means the review of analyses.

### Article body

The body is plain text, parsed by `src/domain/articleBody.ts` and never rendered as HTML. A blank line separates blocks:

| Written | Shown as |
|---|---|
| `## Text` | Subheading |
| `> Text` | Pull quote |
| `- Text`, one per line | Bulleted list |
| `1. Text`, one per line | Numbered list |
| `![alt](address) Caption \| Credit` | Image; the address starts with `/` or `https://` |
| anything else | Paragraph; single line breaks become spaces |

Inside a block, `**bold**`, `*italics*` and `[text](address)` work. A link address is https, http, a page on Torgny or `mailto:`. Other marks, tables and other headings show as typed.

### Text of an analysis

Received analyses use ordinary Markdown. `src/domain/analysisText.ts` parses them, and `src/components/AnalysisText.tsx` shows them, both in the tool and to readers. It handles headings on every level, tables, lists, quotes, bold, italics and code marks. HTML is shown as text, links inside the page are reduced to their words, and only https links can be followed. An article is shown this way only when it publishes the analysis itself. Text that is copied from an analysis into an ordinary article loses its tables and lower headings.

### The editor tool

- `EditorialApp.tsx` holds the frame, the menu and the routes. `paths.ts` has the addresses.
- `session.tsx` signs in and gives the pages `run`, which every request goes through. It shows the sign-in form or the no-access page when an answer calls for it.
- `model.ts` has the types and checks every answer about articles and contributors; `analysisModel.ts` does the same for analyses. Extra fields are ignored; an unknown state, format, origin or analysis status fails the whole answer.
- `useLoaded.ts` loads a list, with an error and a reload. Nothing in the tool polls for changes. `ui.tsx` has the shared parts: button, field, message, problem list, load error.
- `Dialog.tsx` is a modal dialog with focus handling, and `ConfirmDialog` asks before something that readers notice.
- `publishCheck.ts` repeats the database's publication check for an immediate answer. Its test reads the cases from the database test. Whether an analysis is selected is only for the database to say.
- `unsaved.ts` warns before unsaved text is lost.

`ArticleListPage.tsx` is the model for a list with states: it loads all rows, filters in the browser, shows 50 at a time and gives each state its own look. `ContributorsPage.tsx` is the simplest page, a list with a form in a dialog.

### Analyses in the tool

| File | Does |
|---|---|
| `AnalysesPage.tsx` | The list: state of each source, failed fetches, search in titles, filter by status and decision, 50 at a time |
| `AnalysisPage.tsx` | One analysis: notice of withdrawal, AI origin and link to the source, count of faulty references, text in one language at a time, corrections, articles that build on it, documents, evidence, decision, publishing, facts |
| `AnalysisDecision.tsx` | The form for a decision with its note, and the history |
| `AnalysisPublishing.tsx` | A button for each language that makes the article and opens it, or a link to the one that exists |
| `AnalysisReferences.tsx` | One reference in one of four states, with a button to mark it as unavailable, and the count |
| `AnalysisParts.tsx` | The line with status, decision, type and source, and the flag; shared by the list, the page and the article's panel |
| `AnalysisLinks.tsx` | The panel on an article's page: link, remove, mark a withdrawal as handled. Shown after the first save. Every change is stored at once. |
| `analysisModel.ts` | Types, statuses, decisions and checks of the answers |

`ArticleEditPage.tsx` shows who created and saved an article. An article without an editor shows "unknown person". `ArticleFields.tsx` shows the text of an external analysis locked, as `ReceivedText`.

### Language versions and coverage

| To change | Places |
|---|---|
| What readers see of an analysis's origin | `editorial.provenance` in a new migration, `toAnalysisProvenance` in `src/domain/article.ts`, `ArticleSources.tsx`, texts in both dictionaries, and the published rows (see "Compared as a whole" in `architecture.md`) |
| A link to another article, like the opposing view | `handleGet` and `ArticleRepository` in `articleHandler.ts` with its three implementations, `src/domain/article.ts`, `ArticleView.tsx` (`PairLink` is the model), `ArticlePreview.tsx` |
| What a prepared analysis starts with | The insert in `editorial_prepare_analysis` |
| A page for a coverage area | `SectionPage.tsx` (`sverige` is the model), `SECTION_PAGES` in `navigation.ts`, the route in `App.tsx`, texts, and the page lists for link previews and live checks |

### Forms on the public site

`SearchForm` is the model for a text field: visible label, hint announced as a status, `aria-invalid`, and focus on the field after an error. `SelectFilter` wraps a native select, and `FormatFilter` shows toggle buttons. No form library is installed. The tool has its own fields in `ui.tsx`.

### Reusable for a preview

`ArticleView` draws a whole article from a `ViewedArticle` and fetches nothing; related content and metadata belong to `ArticlePage`. Date, language and contributor may be missing, so the tool uses it to preview unfinished articles. Anything new that readers see on the article page must also be given to it by `ArticlePreview.tsx`, or the preview will lack it. `ArticleSources.tsx` has the statement before an external analysis and both boxes with sources. `useDocumentMeta` can mark a page `noindex`.

## Naming

Components are PascalCase files with one main export. Tests sit beside the code as `*.test.ts(x)`. Data is snake_case in the database and the API, camelCase in the browser. The content of an analysis is an exception: it is stored in the source's camelCase. Addresses and section ids are Swedish; code and comments are English.

## Where a new field or filter goes

- **Field on article cards**: a migration if the column is new, `SUMMARY_COLUMNS` in `articles/index.ts`, `ArticleSummaryRow` in `articleHandler.ts`, `ArticleSummary` and its mapper in `src/domain/article.ts`, then `src/test/factories.ts` and `cypress/support/inMemoryRepository.ts`. The search function returns only ids, so it needs no change.
- **Field on the article page only**: as above, with `ARTICLE_COLUMNS`, `ArticleRow`, `Article` and `toArticle` instead, and `ArticleView.tsx`.
- **Field that editors write**: also `editorial.articles` and the functions that name its columns (`content_of`, `article_json`, `release`, `published_copy`, `import_articles`, `editorial_save`), `ArticleContent` in `src/editorial/model.ts`, and a field in `ArticleFields.tsx`.
- **Something more that readers see about sources**: `editorial.provenance`, `toProvenance` in `src/domain/article.ts`, `ArticleSources.tsx` and texts in both dictionaries. The column is JSON, so it needs no change. `editorial.sources_changed` decides what counts as a change.
- **Rule for what can be published**: `editorial.publish_problems`, the same rule in `publishCheck.ts`, the shared cases in `supabase/tests/editor_tool.test.sql`, and a text for the problem.
- **List filter**: `ArticlesRequest`, `ListFilter`, `parseList` and `handleList` in `articleHandler.ts` (`PageScope` and `parseScope` when it defines a whole page), `listPublished` in `articles/index.ts`, in the in-memory repository and in the handler tests' `fakeRepository`, `ArticleListFilters` in `articleResource.ts`, the feed key in `useArticle.ts`, `useArticleFilters` and `ArticleFilters`.
- **Format**: a migration for the check constraints in `public.articles` and `editorial.articles`, `FORMATS` in both `articleHandler.ts` and `src/domain/article.ts`, and the `format.*` and `formatPlural.*` texts. `src/domain/article.test.ts` checks that the lists agree; it reads the format list from the migration `20261215120000`.
- **API action**: the request type, `parseArticlesRequest` and `dispatch` in `articleHandler.ts`, then `ArticleRepository` and its three implementations, `articleResource.ts`, a hook in `useArticle.ts`, and `api-documentation.md`.
- **Field in an analysis**: `FeedAnalysis` and `readAnalysis` in `feedFormat.ts`, then `analysisModel.ts` and the page. The content is stored as one JSON value, so no migration is needed. Versions stored earlier will not have the field.
- **Another source**: a row in `editorial.sources` and a secret in Supabase, as described at the top of `20261217090000_source_analyses.sql`. Its coverage area is described at the top of `20261220090000_analysis_languages.sql`.
- **Another edge function**:
  - a folder in `supabase/functions/` with `index.ts` and its own `deno.json`
  - its logic and tests in `supabase/functions/_shared/`, the only place under `functions/` where tests run and types are checked
  - its name in the deploy step in `ci.yml`, which deploys each function by name
  - the JWT check in `supabase/config.jsonc`, if callers have no Supabase key
  - its secrets, which are set by hand in Supabase
  - checks in the smoke test and in `monitor.yml`
  - stand-ins in `cypress/support/commands.ts` and `scripts/articles-stub-server.ts` if the site calls it
- **Another scheduled job**: `cron.schedule` in a migration, and a function like `editorial.start_feed_read`, which calls the edge function with a key from Vault. The deploy must tell the database the function's address, as `set_feed_address` does for `feed`.
- **Migration**: the file name must sort after `20261220090000`, which is later than the day it was made. New functions must be closed to the public again, see `api-documentation.md`.
- **Function for the editor tool**:
  - a `security definer` function `public.editorial_*` that starts with `editorial.require_editor()` and answers one JSON value
  - the revoke and grant lines at the end of the migration
  - the number of functions in `supabase/tests/editor_tool.test.sql`, seventeen today
  - a call in `editorialResource.ts` and a mapper in `model.ts` or `analysisModel.ts`
  - a stand-in in `cypress/support/editorialStub.ts`, which answers 404 for an unknown name
- **Function for a background job**: the same, but granted to `service_role` only and without the editor check, as `feed_*`. `source_analyses.test.sql` expects exactly six functions with that prefix.
- **Page in the editor tool**: a route and a menu link in `EditorialApp.tsx`, an address in `paths.ts`, and texts in both languages in `src/editorial/texts.ts`. The widths and the accessibility check are in `cypress/e2e/editor.cy.ts` and `analyses.cy.ts`.
- **Public page**: a route in `src/app/App.tsx`, the links in `navigation.ts`, `SiteFooter.tsx` or `SiteMenu.tsx`, texts in both dictionaries, and `useDocumentMeta` for title, description and canonical address. The page `ContributorsPage` in `src/pages/` is the simplest example. Dictionary texts are plain strings without links or markup. A new data hook must also be added to the mock in `App.test.tsx`. Page lists for live checks are in `ci.yml` and `monitor.yml`.

Public routes are inside the public header and footer and are not lazily loaded. `/redaktion/*` is outside them, loaded on demand, and needs a sign-in. There is no error boundary. `useScrollToNewPage` starts a new public page at the top, or at the section named in the address, and leaves back navigation alone.
