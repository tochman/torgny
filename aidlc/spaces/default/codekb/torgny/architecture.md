# Architecture: torgny

## Architecture Analysis

### System Overview

A static React single-page app (Vite build, hosted on Netlify) reads content from a Supabase backend. The browser never queries tables directly: it invokes one Supabase Edge Function, `articles`, which reads `public.articles` with the anon key under row-level security. Components and inventories are listed once in `component-inventory.md`.

### Architectural Style

Serverless / Jamstack: static SPA + BaaS (Supabase Postgres + Deno edge function). Inside the SPA a layered structure is enforced: `app` → `pages` → `components`/`hooks` → `resources` → `domain`. Only `src/resources/` may import Supabase (ESLint `no-restricted-imports` in `eslint.config.js` and the `src/architecture.test.ts` text scan). The edge function separates a pure handler (`_shared/articleHandler.ts`, ports `ArticleRepository` and `Logger`) from its Deno adapter (`articles/index.ts`): a small ports-and-adapters split.

### Component Relationships

```mermaid
flowchart LR
  Browser[Browser] --> App[App Shell<br/>src/app]
  App --> Pages[Pages<br/>src/pages]
  Pages --> Comp[Presentational Components<br/>src/components]
  Pages --> Meta[Document Meta Hook<br/>src/hooks]
  Pages --> Hooks[Article Resource Layer<br/>src/resources]
  Hooks --> Domain[Article Domain<br/>src/domain]
  Comp --> Domain
  Hooks -->|functions.invoke POST| EF[Articles Edge Function<br/>supabase/functions]
  EF --> DB[(Articles Database Schema<br/>public.articles + RLS)]
  Styles[Styles and Tokens<br/>src/styles] -.-> App
```

Text fallback: the browser loads the App Shell, which routes to Pages. Pages render Presentational Components, set metadata through the Document Meta Hook, and get data only from the Article Resource Layer, which maps payloads with the Article Domain and calls the Articles Edge Function; the function reads `public.articles` under RLS. Styles and Tokens are imported globally by `src/main.tsx`.

### Data Flow

1. Page calls `useArticle(slug)` / `useArticleList()` (state `loading` → `ready` | `error`).
2. `articleResource` calls `supabase.functions.invoke('articles', { body: { action, slug? } })`.
3. Edge function validates the body (`parseArticlesRequest`, slug regex, max 200 chars), queries with `.eq('status','published')`, returns snake_case rows.
4. `toArticle` / `toArticleSummary` validate and map to camelCase domain objects, dropping null/blank optionals.
5. Errors become typed `ArticleError` (`not_found` for HTTP 404, `network`, `invalid_data`) and are logged, never swallowed.

### Key Design Decisions

- Edge function as the only read path (not PostgREST from the browser): one contract, server-side validation, a second `published` guard on top of RLS. Cost: every new field or entity changes the function, the handler types, the domain mapper and Cypress fixtures.
- RLS with select-only policy and no write policies: only the service role writes (no authoring UI exists).
- Unknown and draft slugs both return 404 (no information leak).
- SPA cannot return HTTP 404, so the not-found page sets `robots=noindex`; Netlify rewrites `/*` to `index.html`.
- Design tokens as CSS custom properties; components reference semantic tokens only.

### Improvement Opportunities

- Introduce Tailwind v4 with the existing tokens mapped into its theme, and load the chosen fonts (intent).
- Add an i18n layer for interface strings (all UI text is hard-coded Swedish) separate from per-article `lang`.
- Normalise the content model (contributors, sections, formats, coverage area, pairs, ads) and generalise `useResource` beyond `ArticleError`.
- Add pagination/filtering to `list` before section pages and a richer homepage.
- Share the row contract between the function and the frontend to avoid triple maintenance.

## Interaction Diagrams

### Read one article

```mermaid
sequenceDiagram
  participant U as Reader
  participant P as ArticlePage
  participant H as useArticle
  participant R as articleResource
  participant F as articles function
  participant D as public.articles (RLS)
  U->>P: open /articles/:slug
  P->>H: useArticle(slug)
  H-->>P: state loading
  H->>R: getArticleBySlug(slug)
  R->>F: POST {action:"get", slug}
  F->>F: parseArticlesRequest (400 if invalid)
  F->>D: select ... where slug and status='published'
  D-->>F: row or null
  alt found
    F-->>R: 200 {article: row}
    R->>R: toArticle (invalid_data on mismatch)
    R-->>H: ok(Article)
    H-->>P: state ready
    P->>P: useDocumentMeta(title, lang, canonical, og)
    P-->>U: ArticleView
  else missing or draft
    F-->>R: 404
    R-->>H: err(not_found)
    P-->>U: NotFoundPage (noindex)
  else failure
    F-->>R: 500 / network error
    R-->>H: err(network)
    P-->>U: alert with retry (reload)
  end
```

Text fallback: the article page asks the hook, which calls the resource, which POSTs `get` to the edge function; the function validates, reads the published row and answers 200, 404 or 500. The resource maps the row or turns the failure into `not_found`/`network`/`invalid_data`; the page shows the article (and sets metadata), the not-found page, or an error with retry.

### List articles on the home page

```mermaid
sequenceDiagram
  participant U as Reader
  participant P as HomePage
  participant H as useArticleList
  participant R as articleResource
  participant F as articles function
  participant D as public.articles (RLS)
  U->>P: open /
  P->>H: useArticleList()
  H->>R: listArticles()
  R->>F: POST {action:"list"}
  F->>D: select summary columns where status='published' order by published_at desc
  D-->>F: rows
  F-->>R: 200 {articles: [...]}
  R-->>H: ok(ArticleSummary[])
  H-->>P: ready
  P-->>U: list of links /articles/<slug> (or empty state / error)
```

Text fallback: the home page loads the summary list through the same chain with `action: "list"` and renders links, an empty-state message, or an error with retry.
