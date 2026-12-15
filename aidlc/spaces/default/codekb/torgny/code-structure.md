# Code Structure

## Layout

| Folder | Holds |
|---|---|
| `src/app/` | Routes, header, menu, footer, navigation list, contact address, language switch |
| `src/pages/` | One file per page: home, article, section, search, contributor, contributors, about, not found |
| `src/components/` | Shared building blocks; `home/` has the homepage cards |
| `src/domain/` | Types, allowed values, validating mappers, article body parser |
| `src/resources/` | The only code that talks to Supabase, and the hooks pages use |
| `src/hooks/` | Title and meta tags, filters in the address, loading near the screen, where a new page starts |
| `src/i18n/` | Swedish and English texts, language provider, formatting |
| `src/lib/` | Image detection and treatment, motion, text helpers |
| `src/styles/` | Tailwind setup and design tokens |
| `src/test/` | Test data, render helpers, test of the sample content migration |
| `supabase/functions/articles/` | Edge function entry and database queries |
| `supabase/functions/_shared/` | Request handler and its tests |
| `supabase/migrations/`, `supabase/tests/` | Schema, sample content and pgTAP tests |
| `cypress/` | Browser tests, sample site data, in-memory repository |
| `scripts/` | Stand-in for the function, used by Lighthouse |
| `docs/` | Epics, features, design guidelines, legal note |
| `assets/design/` | Design references; not shipped |
| `public/` | Wordmark and sample images with credits |

## Entry points

- Browser: `index.html`, `src/main.tsx`, `src/app/App.tsx`
- Backend: `supabase/functions/articles/index.ts`
- Local stand-in for the backend: `scripts/articles-stub-server.ts`

## Patterns

- **Layering**: see `architecture.md`.
- **Results, not exceptions**: the resource layer returns a typed success or error and logs the cause. Only 404 is told apart; every other HTTP error becomes `network`.
- **Optional means absent**: mappers drop empty values, so components only check whether a field exists.
- **Texts**: every interface text is a key present in both dictionaries. A test keeps them in step.
- **Two languages on one page**: an article carries its own `lang`; interface parts inside it carry the interface language.
- **Filters in the address**: `?format=`, `?coverage=`, `?topic=`, `?language=` and, on the search page, `?q=`, so a view can be shared. Unknown values are ignored, and the canonical address leaves the filters out.
- **Only what exists is shown**: there are no placeholders for coming features. Tests assert that no button is disabled and that nothing says "kommer snart".
- **Search texts stay private**: they are never written to the log, and tests check this.
- **Repository interface**: the handler sees only `ArticleRepository`, implemented for Supabase, for Cypress and in the handler tests.
- **Comments cite requirements**: `FR` and `NFR` ids refer to the requirements of earlier AI-DLC work.

### Article body

The body is plain text, parsed by `src/domain/articleBody.ts` and never rendered as HTML. A blank line separates blocks:

| Written | Shown as |
|---|---|
| `## Text` | Subheading |
| `> Text` | Pull quote |
| `![alt](address) Caption \| Credit` | Image; the address starts with `/` or `https://` |
| anything else | Paragraph; single line breaks become spaces |

Links, bold, italics, lists and other headings are not supported and show as typed.

### Forms

`SearchForm` is the model for a text field: visible label, hint announced as a status, `aria-invalid`, and focus on the field after an error. `SelectFilter` wraps a native select, and `FormatFilter` shows toggle buttons. No other field types, confirmation dialogs or saving patterns exist, and no form library is installed.

### Reusable for a preview

`ArticleView` draws a whole article from one `Article` and fetches nothing; related content and metadata belong to `ArticlePage`. `Article` requires a publication date, an update date and a full contributor. `toArticle` rejects a row without a date. `useDocumentMeta` can mark a page `noindex`.

## Naming

Components are PascalCase files with one main export. Tests sit beside the code as `*.test.ts(x)`. Data is snake_case in the database and the API, camelCase in the browser. Addresses and section ids are Swedish; code and comments are English.

## Where a new field or filter goes

- **Field on article cards**: a migration if the column is new, `SUMMARY_COLUMNS` in `articles/index.ts`, `ArticleSummaryRow` in `articleHandler.ts`, `ArticleSummary` and its mapper in `src/domain/article.ts`, then `src/test/factories.ts` and `cypress/support/inMemoryRepository.ts`. The search function returns its own column list, in `20261215150000_reader_discovery.sql`.
- **List filter**: `ArticlesRequest`, `ListFilter`, `parseList` and `handleList` in `articleHandler.ts` (`PageScope` and `parseScope` when it defines a whole page), `listPublished` in `articles/index.ts`, in the in-memory repository and in the handler tests' `fakeRepository`, `ArticleListFilters` in `articleResource.ts`, the feed key in `useArticle.ts`, `useArticleFilters` and `ArticleFilters`.
- **Format**: a migration for the check constraint, `FORMATS` in both `articleHandler.ts` and `src/domain/article.ts`, and the `format.*` and `formatPlural.*` texts. `src/domain/article.test.ts` checks that the lists agree; it reads the format list from the migration `20261215120000`.
- **API action**: the request type, `parseArticlesRequest` and `dispatch` in `articleHandler.ts`, then `ArticleRepository` and its three implementations, `articleResource.ts`, a hook in `useArticle.ts`, and `api-documentation.md`.
- **Another edge function**: a folder in `supabase/functions/`, its own deploy line in `ci.yml` (which deploys `articles` by name), and stand-ins in `cypress/support/commands.ts` and `scripts/articles-stub-server.ts`, which answer only `articles`.
- **Page**: a route in `src/app/App.tsx`, the links in `navigation.ts`, `SiteFooter.tsx` or `SiteMenu.tsx`, texts in both dictionaries, and `useDocumentMeta` for title, description and canonical address. `ContributorsPage` is the simplest example. Dictionary texts are plain strings without links or markup. A new data hook must also be added to the mock in `App.test.tsx`. Page lists for live checks are in `ci.yml` and `monitor.yml`.

All routes are inside the public header and footer. They are not lazily loaded, none requires sign-in, and there is no error boundary. `useScrollToNewPage` starts a new page at the top, or at the section named in the address, and leaves back navigation alone.
