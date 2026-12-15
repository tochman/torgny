# Architecture

## Architecture Analysis

### System Overview

Torgny is a single-page React application on Netlify that reads all its content through one Supabase edge function, `articles`. The function reads a Postgres database that enforces what the public may see. Nothing in the system can write content except direct database access and migrations.

### Architectural Style

Serverless client and API: static files, one function, one managed database (`netlify.toml`, `supabase/functions/articles/index.ts`). The browser code is layered: pages, then hooks, then the resource layer, then the function.

### Component Relationships

```mermaid
flowchart LR
  Reader[Reader's browser] --> Pages[Pages and components]
  Pages --> Hooks[Resource hooks]
  Hooks --> Resource[Article resource and mappers]
  Resource --> Fn[Articles edge function]
  Fn --> Handler[Article request handler]
  Handler --> Repo[Supabase repository]
  Repo --> Db[(Postgres with row level security)]
  Stub[Cypress and Lighthouse stubs] --> Handler
  Team[Editorial team] -->|migrations or direct access| Db
```

Text fallback: the reader's browser runs pages and components. They use resource hooks, which use the article resource and its mappers. These call the articles edge function, which passes the request to the shared handler. The handler reads Postgres through a Supabase repository. The Cypress and Lighthouse stubs run the same handler over sample data. The editorial team reaches the database only through migrations or direct access.

### Data Flow

1. A page calls a hook in `src/resources/useArticle.ts`.
2. The hook calls `src/resources/articleResource.ts`, which sends a POST with an `action` to the function.
3. `articleHandler.ts` validates the request and asks its repository for published rows.
4. The answer is snake_case JSON. `src/domain/article.ts` validates every field and maps it to the domain types.
5. The result is a typed success or one of three errors: `not_found`, `network` or `invalid_data`. Pages show content, a not-found page or a retry.

Data only flows toward the reader. The one thing stored in the browser is the interface language.

### Access Model

| Layer | What it does today |
|---|---|
| Browser | Always sends the public anon key (`src/resources/supabaseClient.ts:39-43`) |
| Function | Uses the anon key and ignores who is calling (`articles/index.ts:41-49`) |
| Database | Row level security on `articles`, `contributors` and `ads`. Select policies are the same for `anon` and `authenticated`. No write policy exists. |

There is no sign-in, user table or role. Someone who signed in directly with Supabase would see what every reader sees. `supabase/config.jsonc` holds sign-in settings for the local stack only. CI does not push them, so the hosted project's settings are not visible in the repository.

### Key Design Decisions

| Decision | Consequence |
|---|---|
| Only `src/resources/` may import Supabase, enforced by ESLint and `src/architecture.test.ts` | The backend can change behind one folder |
| The browser uses `functions-js`, not the full `supabase-js` | Less code to load. There is no sign-in, storage or realtime code in the browser. |
| The handler has no Deno or Supabase imports | It is unit tested in Node and reused by both stubs, so tests follow the real contract |
| The function uses the public anon key, and row level security filters published rows; queries filter again | A mistake in a query does not expose drafts |
| Mappers reject unknown values, except an unknown format, which is left out | Bad data is never shown, but one bad row can still fail the whole response |
| Search and filter options are database functions that run with the caller's rights | Read policies also apply there |
| The search text is a generated column | It is always up to date, but every role that saves articles must be allowed to run `search_words` |
| Related content loads only near the end of an article | The first view stays light |
| Database changes are additive first and removed later | The old site keeps working during a deploy. The removal step for `author_name` is still to be done. |
| Homepage slots are chosen by newest item per format; the ad is the newest one that is active | No manual curation exists. Publishing or unpublishing changes the homepage at once. |
| An article is one row with a status | There is no working version beside the public one. A saved change to a published article is public at once. |
| Images are styled in the browser | Ordinary photos can be used; every visit repeats the work |

### Improvement Opportunities

- Article publication dates are not compared with the current time, so articles cannot be scheduled. Ads have a start and end time.
- Formats and sections are defined separately in the database, the function and the site. A test checks that they agree.
- Language versions of an article are not linked, and addresses do not carry the interface language.
- Page metadata is set by JavaScript, so link previews that do not run it see only the defaults in `index.html`.
- There is no write path, sign-in or role model. Every story that needs them waits for that foundation.
- No history of articles is kept: not who changed them, not earlier texts, not when they were first published.
- All pages are in one bundle, so code for a small group of users would also be downloaded by readers.

Details and locations are in `code-quality-assessment.md`.

## Interaction Diagrams

### Reading an article

```mermaid
sequenceDiagram
  participant R as Reader
  participant P as ArticlePage
  participant S as Article resource
  participant F as Articles function
  participant D as Postgres
  R->>P: Open /articles/slug
  P->>S: getArticleBySlug(slug)
  S->>F: POST action get
  F->>D: Find published article by slug
  alt Article is published
    D-->>F: Article row
    F->>D: Contributor, article count and opposing view
    D-->>F: Rows
    F-->>S: 200 with article
    S-->>P: Validated article
    P-->>R: Article page
    R->>P: Scroll near the end
    P->>S: getRelated(slug)
    S->>F: POST action related
    F-->>S: Related articles and contributors
    S-->>P: Validated related content
    P-->>R: Related content
  else Unknown or draft
    D-->>F: Nothing
    F-->>S: 404
    S-->>P: not_found
    P-->>R: Not-found page
  end
```

Text fallback: the reader opens an article address. The page asks the resource layer, which posts a `get` request. If the slug belongs to a published article, the function also fetches its contributor, the contributor's article count and any opposing view, and the page shows the validated article. When the reader nears the end, a second request fetches related articles and contributors; if it fails, nothing is shown. If the slug is unknown or a draft, the function answers 404 and the reader sees the not-found page. The two cases cannot be told apart.

### Browsing a section

```mermaid
sequenceDiagram
  participant R as Reader
  participant P as SectionPage
  participant H as useArticleFeed
  participant F as Articles function
  R->>P: Open /eu
  P->>F: POST action filters, section eu
  F-->>P: Values that the filters can offer
  P->>H: section eu
  H->>F: POST action list, limit 9, offset 0
  F-->>H: Nine articles and the total
  H-->>P: First page
  R->>P: Show more articles
  P->>H: loadMore
  H->>F: POST action list, limit 9, offset 9
  F-->>H: Next articles
  H-->>P: Longer list, focus on first new card
  R->>P: Choose a filter
  P->>H: section eu and the chosen filters
  H->>F: POST action list from offset 0
  F-->>H: Filtered articles
```

Text fallback: opening a section loads the values its filters can offer, and the first nine articles with the total. The page gets the values through its own hook, `useFilterOptions`. "Show more" loads the next nine, adds them and moves focus to the first new card. Choosing a format, coverage area, topic or language changes the address and starts the list again from the beginning. The search page works the same way, with the search text as one more condition and a separate request for matching contributors.

### Life of an article

```mermaid
stateDiagram-v2
  [*] --> Draft: Row inserted in the database
  Draft --> Published: Status, date and section set
  Published --> Published: Any update, public at once
  Published --> Draft: Status set back
```

Text fallback: an article starts as a draft row inserted in the database. Setting its status to published, with a date and at least one section, makes it public, even if the date is in the future. Any update to a published article is public at once. Setting the status back to draft removes it from the site, and its address answers 404. Every step is done in the database; no interface exists.

### Releasing a change

```mermaid
flowchart TD
  Push[Push to main] --> Checks[Lint, types, unit tests and build]
  Push --> E2E[Browser tests]
  Push --> LH[Lighthouse]
  Push --> DBT[Database tests]
  Checks --> Guard[Contact address check]
  E2E --> Guard
  LH --> Guard
  DBT --> Guard
  Guard --> Mig[Apply migrations]
  Mig --> Func[Deploy function]
  Func --> Site[Build and deploy site]
  Site --> Smoke[Smoke test]
  Monitor[Monitor every 15 minutes] --> Live[Live site and function]
```

Text fallback: a push to main starts four checks in parallel. When all pass, the deploy first refuses a placeholder contact address, then applies the migrations, deploys the function, then the site, and runs a smoke test. Separately, a monitor probes the live site and function every 15 minutes. There is no staging environment, so each step must work with the previous version of the next.
