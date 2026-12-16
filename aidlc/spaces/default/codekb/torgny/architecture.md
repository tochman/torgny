# Architecture

## Architecture Analysis

### System Overview

Torgny is a single-page React application on Netlify with a Supabase backend. It has three parts that share a database:

- The public site reads all its content through one Supabase edge function, `articles`.
- The editor tool at `/redaktion` signs editors in with Supabase Auth and calls database functions directly. It is the only way to write content, apart from direct database access and migrations.
- A second edge function, `feed`, receives analyses from other sites and stores them for the editors. It is started by a signed notification from the source, or once an hour by the database.

Netlify only delivers files. No code of Torgny's runs there.

### Architectural Style

Serverless client and API: static files, two functions, one managed database with sign-in and file storage (`netlify.toml`, `supabase/functions/`, `supabase/migrations/`). The browser code is layered: pages, then hooks, then the resource layer, then the backend.

### Component Relationships

```mermaid
flowchart LR
  Reader[Reader's browser] --> Pages[Pages and components]
  Pages --> Hooks[Resource hooks]
  Hooks --> Resource[Article resource and mappers]
  Resource --> Fn[Articles edge function]
  Fn --> Handler[Article request handler]
  Handler --> Repo[Supabase repository]
  Repo --> Db[(Public tables with row level security)]
  Editor[Editor's browser] --> Tool[Editor tool]
  Tool --> EdRes[Editorial resource]
  EdRes --> Auth[Supabase Auth]
  EdRes --> Rpc[Database functions editorial_*]
  EdRes --> Img[(Image storage)]
  Rpc --> Work[(Private schema editorial)]
  Rpc -->|publish| Db
  Source[Riksdagsmonitor] -->|signed notification| Feed[Feed edge function]
  Cron[Hourly job in the database] -->|key| Feed
  Feed -->|fetches| Source
  Feed -->|feed_* functions| Work
  Stub[Cypress and Lighthouse stubs] --> Handler
  Admin[Administrator] -->|SQL editor and migrations| Db
  Admin -->|editors and sources| Work
```

Text fallback: the reader's browser runs pages and components. They use resource hooks, which use the article resource and its mappers. These call the articles edge function, which passes the request to the shared handler. The handler reads the public tables through a Supabase repository. The editor's browser runs the editor tool, which uses the editorial resource. That signs in with Supabase Auth, uploads images to storage, and calls the `editorial_*` database functions. These keep working versions in the private schema `editorial` and write to the public tables when something is published. Riksdagsmonitor sends signed notifications to the feed edge function, and an hourly job in the database also starts it. The function fetches the analyses from Riksdagsmonitor and stores them in the private schema through the `feed_*` functions. The Cypress and Lighthouse stubs run the articles handler over sample data. An administrator reaches the database through the SQL editor and migrations, and manages editors and sources there.

### Data Flow

Reading:

1. Netlify answers every address with the same `index.html` (`netlify.toml:13-16`). The browser starts the application, which chooses the page from the address.
2. A page calls a hook in `src/resources/useArticle.ts`.
3. The hook calls `src/resources/articleResource.ts`, which sends a POST with an `action` to the function.
4. `articleHandler.ts` validates the request and asks its repository for published rows.
5. The answer is snake_case JSON. `src/domain/article.ts` validates every field and maps it to the domain types.
6. The result is a typed success or one of three errors: `not_found`, `network` or `invalid_data`. Pages show content, a not-found page or a retry.
7. The page sets its title and meta tags in the browser, with `useDocumentMeta`.

Editing:

1. A page in `src/editorial/` calls `src/resources/editorialResource.ts` through the session's `run`.
2. The resource calls a database function with the editor's own sign-in. The function first checks that the caller is an editor right now.
3. The answer is one JSON value, checked by `src/editorial/model.ts` or `analysisModel.ts`. Outcomes such as a conflict or a list of problems are normal answers, not errors.
4. Publishing copies the working version to `public.articles`, where readers get it.

Receiving analyses:

1. A source calls `feed` with an id and a version, signed with its own secret. The function checks the signature and the time, and answers at once.
2. It then fetches the analysis from the address configured for that source, never from an address in the notification, and checks every field (`feedFormat.ts`).
3. `feed_store` keeps the version in `editorial.analysis_versions`. A failed fetch is recorded and tried again.
4. Every hour, `pg_cron` starts a read of each source's index, which picks up whatever no notification announced.

The browser stores the interface language and, for an editor, the session.

### Access Model

| Layer | What it does today |
|---|---|
| Public pages | Always send the public anon key (`src/resources/supabaseClient.ts`) |
| Function `articles` | Uses the anon key and ignores who is calling (`articles/index.ts:41-49`) |
| Function `feed` | The platform's key check is off (`supabase/config.jsonc`), so its own checks are the only guard: a signature from the source, or a key that only the database knows. Uses the service role key, the only code that does. |
| Public tables | Row level security on `articles`, `contributors` and `ads`. Select policies are the same for `anon` and `authenticated`. No write policy exists. |
| Schema `editorial` | Not exposed by the API. No role has rights on its tables, not even `service_role`, and row level security is on without policies. |
| Database functions `editorial_*` | Run with the owner's rights. Only `authenticated` may call them, and each checks the caller against `editorial.editors` and `auth.users` at every request. |
| Database functions `feed_*` | Run with the owner's rights. Only `service_role` may call them. |
| Image storage | Anyone can open an image by its address. Only editors can add one, and nobody can list, replace or delete through the API. |

There is one role, editor. An account that is not an editor sees what every reader sees. A removed editor is refused at the next request, although the token is valid for up to an hour. Accounts are created by an administrator, and a release stops if public sign-up is open.

### Key Design Decisions

| Decision | Consequence |
|---|---|
| Only `src/resources/` may import Supabase, enforced by ESLint and `src/architecture.test.ts` | The backend can change behind one folder |
| Public pages use `functions-js`; only the editor tool uses the full `supabase-js` | Readers never load code for sign-in or storage. A test checks this. |
| The editor tool is loaded on demand, with its own texts and styles | Readers do not pay for it, and it can fail while the site works. The monitor checks it separately. |
| The handlers have no Deno or Supabase imports | They are unit tested in Node, and the article handler is reused by both stubs, so tests follow the real contract |
| The function `articles` uses the public anon key, and row level security filters published rows; queries filter again | A mistake in a query does not expose drafts |
| The tool calls database functions directly, not an edge function | Each save or publication is one transaction, and the rules are in one place |
| Working versions live in a private schema, apart from what readers see | Drafts cannot leak through the API. Changes to a published article wait until they are published. |
| A scheduled article is a published row with a future date | Nothing has to run at that moment; the read policy shows it when the time comes |
| Every save carries the revision it started from | Nobody overwrites somebody else's text |
| The labels for sponsored and external content are out of the editors' reach | They can only be set in the database. The feed does not set them either, since it never writes to an article. |
| A notification says only that something has happened | What is stored always comes from the source's own file, so an old notification cannot bring back an old version |
| Sources are rows in a table, and their secrets are environment values | A new source with the same feed format needs no code |
| Mappers reject unknown values, except an unknown format on the public site, which is left out | Bad data is never shown, but one bad row can still fail the whole response |
| Search and filter options are database functions that run with the caller's rights | Read policies also apply there |
| The search text is a generated column | It is always up to date, but every role that saves articles must be allowed to run `search_words` |
| Related content loads only near the end of an article | The first view stays light |
| Database changes are additive first and removed later | The old site keeps working during a deploy. The removal step for `author_name` is still to be done. |
| Homepage slots are chosen by newest item per format; the ad is the newest one that is active | No manual curation exists. Publishing or unpublishing changes the homepage at once. |
| Images are styled in the browser | Ordinary photos can be used; every visit repeats the work. The image file itself is never in Torgny's style. |
| Every address is the same static file | Hosting is simple. Nothing about a page is known before JavaScript has run, and publishing an article does not touch the hosting. |

### What a server-side answer for a page meets

This is the ground that US-0111 builds on. The choices are for later stages.

- **The first HTML**: only `index.html` exists, with the title "Torgny", one Swedish description, `lang="sv"` and no Open Graph tags. A service that does not run JavaScript gets nothing else, for any address.
- **Building in advance is not enough for articles**: publishing from the tool changes the database and starts no build.
- **Where code could run**: there is no `netlify/` folder and no function in `netlify.toml`. The deploy command and what it would upload are in `dependencies.md`.
- **What the server can know**: articles and contributors come from the content API with their own language. The texts of the homepage, sections, search and About exist only in `src/i18n/dictionaries.ts`. The reader's interface language is only in the browser, and no address carries it.
- **What must keep working**: the smoke test and the monitor demand status 200 and `id="root"`, also for an article that does not exist (`/articles/smoke-check-route`, `/articles/monitor-check`). If the API cannot be reached, the page must still open.
- **Both sides write the tags**: the browser also sets them, and puts back the earlier values when the page is left (`useDocumentMeta.ts`). Server tags with the article's values would be what it restores.
- **The address of the site**: canonical addresses are built from `window.location.origin`. The production address is written only in `monitor.yml:24`.
- **Text into HTML**: React has done all escaping so far. No helper for it exists.

### Improvement Opportunities

- Formats and sections are defined separately in two tables, the function and the site. Tests check that they agree.
- Language versions of an article are not linked, and addresses do not carry the interface language.
- Page metadata is set by JavaScript, so link previews see only the defaults in `index.html`.
- Copies of published versions are kept, but only an administrator can read them. Drafts have no history.
- Ads can only be entered directly in the database.
- There is no way to set secrets for edge functions from the repository, and no staging environment to try a new integration in.

Details and locations are in `code-quality-assessment.md`.

## Interaction Diagrams

### Opening a shared link

```mermaid
sequenceDiagram
  participant P as Platform that makes a preview
  participant R as Reader
  participant N as Netlify
  participant F as Articles function
  P->>N: GET /articles/slug
  N-->>P: index.html with the general title and description
  Note over P: Does not run JavaScript, so it never sees the article
  R->>N: GET /articles/slug
  N-->>R: The same index.html
  R->>F: POST action get
  F-->>R: The article
  Note over R: The browser sets title, description, canonical and Open Graph tags
```

Text fallback: a platform that makes a preview fetches the article's address from Netlify and gets `index.html` with the general title and description. It does not run JavaScript, so it never sees the article. A reader gets the same file, but the reader's browser starts the application, fetches the article from the function and then sets the title, description, canonical address and Open Graph tags. No image tag is set in either case.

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
  else Unknown, draft or scheduled
    D-->>F: Nothing
    F-->>S: 404
    S-->>P: not_found
    P-->>R: Not-found page
  end
```

Text fallback: the reader opens an article address. The page asks the resource layer, which posts a `get` request. If the slug belongs to a published article, the function also fetches its contributor, the contributor's article count and any opposing view, and the page shows the validated article. When the reader nears the end, a second request fetches related articles and contributors; if it fails, nothing is shown. If the slug is unknown, a draft or scheduled, the function answers 404 and the reader sees the not-found page. The cases cannot be told apart.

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

### Publishing an article

```mermaid
sequenceDiagram
  participant E as Editor
  participant T as Editor tool
  participant A as Supabase Auth
  participant F as Database functions
  participant W as Schema editorial
  participant P as public.articles
  E->>T: E-mail and password
  T->>A: Sign in
  A-->>T: Session
  T->>F: editorial_me
  F->>W: Is this an editor right now
  F-->>T: Name, or nothing
  E->>T: Write and save
  T->>F: editorial_save with the revision
  F->>W: Store the working version
  F-->>T: Saved, or conflict, or problems
  E->>T: Publish
  T->>F: editorial_publish with the revision
  F->>W: Check, and keep a copy of the version
  F->>P: Copy the text and the date
  F-->>T: Done, with the new state
```

Text fallback: the editor signs in, and the tool asks for the editor's name. An account that is not an editor gets nothing and sees a page that says so. Saving stores a working version in the private schema, unless somebody else has saved meanwhile. Publishing checks the article, keeps a copy of the version and writes the text and date to the table that readers see. Every function repeats the check that the caller is an editor. If the session ends, the tool keeps the text and asks for a new sign-in.

### Life of an article

```mermaid
flowchart LR
  New[New article] -->|save| Draft[Draft]
  Draft -->|publish now| Published[Published]
  Draft -->|choose a time| Scheduled[Scheduled]
  Scheduled -->|the time comes| Published
  Scheduled -->|cancel| Draft
  Published -->|save changes| Changes[Published with changes]
  Changes -->|publish changes| Published
  Changes -->|discard| Published
  Published -->|unpublish| Draft
```

Text fallback: the first save makes a draft, which only editors see. A draft can be published now or scheduled. A scheduled article becomes public by itself, or goes back to draft if it is cancelled. Saved changes to a published article wait until they are published or discarded. Unpublishing turns the article back into a draft, and the content API answers 404 for it. Publishing it again gives it a new date and the same address.

### Receiving an analysis

```mermaid
sequenceDiagram
  participant S as Source
  participant F as Feed function
  participant D as Database functions feed_*
  participant E as Editor
  S->>F: Notification with id and version, signed
  alt Signature, time and source are right
    F-->>S: 202 accepted
    F->>D: Which version is known
    F->>S: Fetch the analysis from the configured address
    S-->>F: Analysis
    F->>D: Store the version, or record the failure
  else Anything is wrong
    F-->>S: 401 refused, without a reason
  end
  D->>F: Once an hour: read every source
  F->>S: Fetch the index, then at most 25 new or changed analyses
  F->>D: Store them, and how the read went
  E->>D: editorial_analyses
  D-->>E: Analyses, sources and failures
```

Text fallback: a source sends a signed notification with an id and a version. If the signature, the time and the source are right, the function answers 202 at once. It then looks up which version is known, fetches the analysis from the address configured for the source, and stores it or records the failure. Anything else is refused with 401 and no reason. Once an hour the database asks the function to read every source's index and fetch at most 25 new or changed analyses for each. Editors see the analyses, the sources and the failures in the tool.

### Releasing a change

```mermaid
flowchart TD
  Push[Push to main] --> Checks[Lint, types, unit tests and build]
  Push --> E2E[Browser tests]
  Push --> LH[Lighthouse]
  Push --> DBT[Database and integration tests]
  Checks --> Guard[Contact address and closed sign-up checks]
  E2E --> Guard
  LH --> Guard
  DBT --> Guard
  Guard --> Mig[Apply migrations]
  Mig --> Func[Deploy articles and feed]
  Func --> Addr[Give the database the address of feed]
  Addr --> Site[Build and deploy site]
  Site --> Smoke[Smoke test]
  Monitor[Monitor every 15 minutes] --> Live[Live site, editor sign-in form and functions]
```

Text fallback: a push to main starts four jobs in parallel. When all pass, the deploy first refuses a placeholder contact address and an open public sign-up. It then applies the migrations, deploys both functions, tells the database where `feed` is, and deploys the site. A smoke test follows, which also checks that the editorial list and an unsigned notification are refused. Separately, a monitor probes the live site, the editor tool's sign-in form and the functions every 15 minutes.

There is no staging environment, and a pull request is checked but never deployed, so each step must work with the previous version of the next. If a step fails, the earlier ones stay in place. An editor may also have the older tool open after a release. It ignores new fields, but cannot read new values of a state, format or origin. A rollback starts with the site, then the functions; migrations stay.
