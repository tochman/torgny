# Code Structure

## Layout

| Folder | Holds |
|---|---|
| `src/app/` | Routes, header, menu, footer, navigation list, contact address, language switch |
| `src/pages/` | One file per page: home, article, section, search, contributor, contributors, about, not found |
| `src/components/` | Shared building blocks; `home/` has the homepage cards |
| `src/editorial/` | The editor tool: pages, forms, dialogs, sign-in, answer checks, its own texts |
| `src/domain/` | Types, allowed values, validating mappers, article body parser |
| `src/resources/` | The only code that talks to Supabase, and the hooks pages use |
| `src/hooks/` | Title and meta tags, filters in the address, loading near the screen, where a new page starts |
| `src/i18n/` | Swedish and English texts of the public site, language provider, formatting |
| `src/lib/` | Image detection and treatment, motion, text helpers, a guard for the browser's back button |
| `src/styles/` | Tailwind setup and design tokens; `editorial.css` belongs to the tool |
| `src/test/` | Test data, render helpers, test of the sample content migration; `editorial*` files for the tool |
| `supabase/functions/articles/` | Entry and database queries of the content API |
| `supabase/functions/feed/` | Entry of the function that receives analyses |
| `supabase/functions/_shared/` | The logic of both functions and its tests |
| `supabase/migrations/`, `supabase/tests/` | Schema, sample content, pgTAP tests and two integration tests |
| `cypress/` | Browser tests, sample site data, in-memory repository, stand-in for the tool's backend |
| `scripts/` | Stand-in for the function, used by Lighthouse |
| `docs/` | Epics, features, design guidelines, legal note |
| `assets/design/` | Design references; not shipped |
| `public/` | Wordmark and sample images with credits. No `robots.txt`, sitemap, `_redirects` or `_headers`. |

## Entry points

- Browser: `index.html`, `src/main.tsx`, `src/app/App.tsx`
- Editor tool: `src/editorial/EditorialApp.tsx`, loaded on demand by `App.tsx`
- Backend: `supabase/functions/articles/index.ts`, `supabase/functions/feed/index.ts`, and the `editorial_*` functions in the two migrations `20261216090000_editor_tool.sql` and `20261217090000_source_analyses.sql`
- Local stand-in for the backend: `scripts/articles-stub-server.ts`

## Patterns

- **Layering**: see `architecture.md`.
- **Results, not exceptions**: the resource layer returns a typed success or error and logs the cause. For public content only 404 is told apart; every other HTTP error becomes `network`. The editorial resource tells five errors apart, see `api-documentation.md`.
- **Optional means absent**: mappers drop empty values, so components only check whether a field exists. In the tool's forms, empty text stands for a missing value.
- **Texts**: every interface text is a key present in both dictionaries. A test keeps the public ones in step, and the type checker the tool's.
- **Two languages on one page**: an article carries its own `lang`; interface parts inside it carry the interface language.
- **Filters in the address**: `?format=`, `?coverage=`, `?topic=`, `?language=` and, on the search page, `?q=`, so a view can be shared. Unknown values are ignored, and the canonical address leaves the filters out. The tool's article list does the same with `?q=` and `?status=`.
- **Only what exists is shown**: there are no placeholders for coming features. Tests assert that no button on a public page is disabled and that nothing says "kommer snart".
- **Private texts stay private**: search texts are never written to the log. The tool logs only the status and code of an error, never a text, address or password. Tests check both. The feed function logs field names and codes, never content.
- **Repository interface**: the article handler sees only `ArticleRepository`, implemented for Supabase, for Cypress and in the handler tests. The feed handler gets its repository, secrets, fetch, clock and log the same way.
- **Comments cite requirements**: `FR` and `NFR` ids refer to the requirements of earlier AI-DLC work.

### Page metadata

Every page calls `useDocumentMeta` with its own values. Nothing is set outside the browser.

| Page | Title | Description | Canonical | `og:locale` |
|---|---|---|---|---|
| Homepage | `home.title` | `home.description` | none | none |
| Article | `{headline} – Torgny` | Standfirst, otherwise the body without marks, at most 160 characters | `/articles/{slug}` | Article's language |
| Section, Sverige | `{name} – Torgny` | `sectionDescription.*` | `/{section}`, without filters | none |
| Search | `search.title – Torgny` | `search.description` | `/sok` | none |
| Contributor | `{name} – Torgny` | The whole biography | `/skribenter/{slug}` | Profile's language |
| Contributors, About | `*.title – Torgny` | `*.description` | `/skribenter`, `/om-torgny` | none |
| Not found | `notFound.title – Torgny` | none | none | none; robots `noindex` |
| Editor tool | `tool.name – Torgny` | none | none | none; robots `noindex, nofollow` |

- `og:title` always follows the title; `og:description` and `og:url` are set when the page has them. `og:image`, `og:type`, `og:site_name` and `twitter:*` are never set.
- Canonical addresses start with `window.location.origin`.
- No title carries the origin label. The words are the `origin.*` texts in `src/i18n/dictionaries.ts`.
- Titles and descriptions without data behind them follow the interface language, as does `<html lang>`.
- The article description is made by `describe` in `ArticlePage.tsx`, which is not exported. It uses `plainText` from `src/domain/articleBody.ts`.

Usable outside React: `dictionaries.ts`, `src/domain/article.ts` and `src/domain/articleBody.ts`. `translate` is in `src/i18n/language.ts`, which imports React.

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

Inside a block, `**bold**`, `*italics*` and `[text](address)` work. A link address is https, http, a page on Torgny or `mailto:`. Other marks, tables and other headings show as typed. Received analyses have their own reader, `src/editorial/analysisText.ts`.

### The editor tool

- `EditorialApp.tsx` holds the frame, the menu and the routes. `paths.ts` has the addresses.
- `session.tsx` signs in and gives the pages `run`, which every request goes through. It shows the sign-in form or the no-access page when an answer calls for it.
- `model.ts` has the types and checks every answer; `analysisModel.ts` does the same for received analyses. Extra fields are ignored; an unknown state, format or origin fails the whole answer.
- `useLoaded.ts` loads a list, with an error and a reload. `ui.tsx` has the shared parts: button, field, message, problem list, load error.
- `Dialog.tsx` is a modal dialog with focus handling, and `ConfirmDialog` asks before something that readers notice.
- `publishCheck.ts` repeats the database's publication check for an immediate answer. Its test reads the cases from the database test.
- `imageFile.ts` prepares an image before upload, see `api-documentation.md`.
- `unsaved.ts` warns before unsaved text is lost.

`ArticleListPage.tsx` is the model for a list with states: it loads all rows, filters in the browser, shows 50 at a time and gives each state its own look. `ContributorsPage.tsx` is the simplest page, a list with a form in a dialog. `AnalysesPage.tsx` and `AnalysisPage.tsx` show received analyses, and `AnalysisLinks.tsx` is the panel on an article.

### Forms on the public site

`SearchForm` is the model for a text field: visible label, hint announced as a status, `aria-invalid`, and focus on the field after an error. `SelectFilter` wraps a native select, and `FormatFilter` shows toggle buttons. No form library is installed. The tool has its own fields in `ui.tsx`.

### Reusable for a preview in the tool

`ArticleView` draws a whole article from a `ViewedArticle` and fetches nothing; related content and metadata belong to `ArticlePage`. Date, language and contributor may be missing, so the tool uses it to preview unfinished articles. `useDocumentMeta` can mark a page `noindex`.

## Naming

Components are PascalCase files with one main export. Tests sit beside the code as `*.test.ts(x)`. Data is snake_case in the database and the API, camelCase in the browser. Addresses and section ids are Swedish; code and comments are English.

## Where a new field or filter goes

- **Field on article cards**: a migration if the column is new, `SUMMARY_COLUMNS` in `articles/index.ts`, `ArticleSummaryRow` in `articleHandler.ts`, `ArticleSummary` and its mapper in `src/domain/article.ts`, then `src/test/factories.ts` and `cypress/support/inMemoryRepository.ts`. The search function returns only ids; the rows are read with `SUMMARY_COLUMNS`.
- **Field on the article page only**: as above, but `ARTICLE_COLUMNS`, `ArticleRow` and `Article`, and the rows in `cypress/fixtures/site.ts`.
- **Field that editors write**: also `editorial.articles` and the functions that name its columns (`content_of`, `article_json`, `release`, `import_articles`, `editorial_save`, `editorial_discard`), `ArticleContent` in `src/editorial/model.ts`, and a field in `ArticleFields.tsx`.
- **List filter**: `ArticlesRequest`, `ListFilter`, `parseList` and `handleList` in `articleHandler.ts` (`PageScope` and `parseScope` when it defines a whole page), `listPublished` in `articles/index.ts`, in the in-memory repository and in the handler tests' `fakeRepository`, `ArticleListFilters` in `articleResource.ts`, the feed key in `useArticle.ts`, `useArticleFilters` and `ArticleFilters`.
- **Format**: a migration for the check constraints in `public.articles` and `editorial.articles`, `FORMATS` in both `articleHandler.ts` and `src/domain/article.ts`, and the `format.*` and `formatPlural.*` texts. `src/domain/article.test.ts` checks that the lists agree; it reads the format list from the migration `20261215120000`.
- **API action**: the request type, `parseArticlesRequest` and `dispatch` in `articleHandler.ts`, then `ArticleRepository` and its three implementations, `articleResource.ts`, a hook in `useArticle.ts`, and `api-documentation.md`.
- **Meta tag**: `DocumentMeta` and `useDocumentMeta`, its test, and each page that has a value for it. This reaches only services that run JavaScript.
- **Another edge function**; `feed` is the model:
  - a folder in `supabase/functions/` with a thin `index.ts` and its own `deno.json`
  - its logic and tests in `supabase/functions/_shared/`, the only place under `functions/` where tests run and types are checked
  - its name on a deploy line in `ci.yml`, which deploys each function by name
  - `verify_jwt` in the `functions` block of `supabase/config.jsonc`, if callers have no Supabase key
  - its secrets, which are set by hand in Supabase
  - checks in the smoke test and in `monitor.yml`
  - stand-ins in `cypress/support/commands.ts` and `scripts/articles-stub-server.ts` if the site calls it
- **Migration**: the file name must sort after `20261217090000`, which is later than the day it was made. New functions must be closed to the public again, see `api-documentation.md`.
- **Function for the editor tool**:
  - a `security definer` function `public.editorial_*` that starts with `editorial.require_editor()` and answers one JSON value
  - the revoke and grant lines at the end of the migration
  - the number of functions in `supabase/tests/editor_tool.test.sql:96-100`
  - a call in `editorialResource.ts` and a mapper in `model.ts`
  - a stand-in in `cypress/support/editorialStub.ts`, which answers 404 for an unknown name
- **Page in the editor tool**: a route and a menu link in `EditorialApp.tsx`, an address in `paths.ts`, and texts in both languages in `src/editorial/texts.ts`. The widths and the accessibility check are in `cypress/e2e/editor.cy.ts`.
- **Source of analyses**: a row in `editorial.sources` and a secret in Supabase; the steps are at the top of `20261217090000_source_analyses.sql`.
- **Public page**: a route in `src/app/App.tsx`, the links in `navigation.ts`, `SiteFooter.tsx` or `SiteMenu.tsx`, texts in both dictionaries, and `useDocumentMeta` for title, description and canonical address. The page `ContributorsPage` in `src/pages/` is the simplest example. Dictionary texts are plain strings without links or markup. A new data hook must also be added to the mock in `App.test.tsx`. Page lists for live checks are in `ci.yml` and `monitor.yml`.

Public routes are inside the public header and footer and are not lazily loaded. `/redaktion/*` is outside them, loaded on demand, and needs a sign-in. There is no error boundary. `useScrollToNewPage` starts a new public page at the top, or at the section named in the address, and leaves back navigation alone.
