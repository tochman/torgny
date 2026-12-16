# Architecture

## Architecture Analysis

### System Overview

Torgny is a single-page React application on Netlify with a Supabase backend. It has three parts that share a database:

- The public site reads all its content through one Supabase edge function, `articles`.
- The editor tool at `/redaktion` signs editors in with Supabase Auth and calls database functions directly. It is the only way to write content, apart from direct database access and migrations.
- A second edge function, `feed`, receives analyses from other sites and stores them where only the editor tool can show them. The database starts an hourly read of each source.

A Netlify edge function also stands in front of the public pages and writes the title, text and image that other services show when an address is shared (`src/preview/`).

A received analysis never becomes an article by itself. An editor must select it, prepare an article from it and publish that article.

### Architectural Style

Serverless client and API: static files, two Supabase functions, one Netlify edge function, one managed database with sign-in, file storage and scheduled work (`netlify.toml`, `supabase/functions/`, `supabase/migrations/`). The browser code is layered: pages, then hooks, then the resource layer, then the backend.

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
  Cron[Hourly job in the database] --> Feed
  Feed -->|fetches index and analyses| Source
  Feed --> FeedRpc[Database functions feed_*]
  FeedRpc --> Work
  Stub[Cypress and Lighthouse stubs] --> Handler
  Admin[Administrator] -->|SQL editor and migrations| Db
  Admin -->|adds and removes editors| Work
```

Text fallback: the reader's browser runs pages and components. They use resource hooks, which use the article resource and its mappers. These call the articles edge function, which passes the request to the shared handler. The handler reads the public tables through a Supabase repository. The editor's browser runs the editor tool, which uses the editorial resource. That signs in with Supabase Auth, uploads images to storage, and calls the `editorial_*` database functions. These keep working versions in the private schema `editorial` and write to the public tables when something is published. Riksdagsmonitor sends signed notifications to the feed edge function, and an hourly job in the database calls the same function. The function fetches from the source and stores through the `feed_*` database functions, in the private schema. The Cypress and Lighthouse stubs run the articles handler over sample data. An administrator reaches the database through the SQL editor and migrations, and adds and removes editors there.

### Data Flow

Reading:

1. A page calls a hook in `src/resources/useArticle.ts`.
2. The hook calls `src/resources/articleResource.ts`, which sends a POST with an `action` to the function.
3. `articleHandler.ts` validates the request and asks its repository for published rows.
4. The answer is snake_case JSON. `src/domain/article.ts` validates every field and maps it to the domain types.
5. The result is a typed success or one of three errors: `not_found`, `network` or `invalid_data`. Pages show content, a not-found page or a retry.

Editing:

1. A page in `src/editorial/` calls `src/resources/editorialResource.ts` through the session's `run`.
2. The resource calls a database function with the editor's own sign-in. The function first checks that the caller is an editor right now.
3. The answer is one JSON value, checked by `src/editorial/model.ts` or `analysisModel.ts`. Outcomes such as a conflict or a list of problems are normal answers, not errors.
4. Publishing copies the working version to `public.articles`, where readers get it.

Receiving an analysis:

1. A source announces an id and a version, or the hourly read finds a version in the source's index that Torgny does not have.
2. The function fetches the analysis from the address configured for that source. An address in a notification is never used.
3. `feedFormat.ts` checks every field. What Torgny does not know is dropped. The first wrong field refuses the whole analysis, which is then recorded as a failure. A faulty document or reference is the exception: it is kept as the source gave it.
4. `feed_store` adds the version. Earlier versions stay. The analysis itself holds which version is current and which is the latest with text.

Publishing an analysis:

1. An editor records a decision on the version that is shown (`editorial_decide`). It applies to that version only.
2. `editorial_prepare_analysis` makes an article in one language from a selected version, or moves the existing one to it. There is at most one article for each analysis and language.
3. The editor chooses section, topic, coverage area and image on the article's page. The rest is locked to the source.
4. `editorial_publish` refuses a version that is not selected, not the latest or withdrawn. `editorial.release` copies the text and the provenance to `public.articles`.

The browser stores the interface language and, for an editor, the session.

### How Provenance Reaches Readers

| Step | What it knows about the source |
|---|---|
| `editorial.analysis_versions` | Everything the source gave that Torgny knows, for each version (fields in `api-documentation.md`) |
| `editorial.analysis_decisions`, `editorial.unavailable_references` | What editors decided, about which version, and which addresses they marked |
| `editorial.articles` | `analysis_id` and `analysis_version`: what an external analysis publishes |
| `editorial.article_analyses` | That an article builds on an analysis, who linked it and when. Not which version. |
| `editorial.provenance` | Builds what readers would see now |
| `public.articles.provenance` | The copy from publication: `analysis` for an external analysis, `built_on` for Torgny's own article. No notes or editors' names. |

Facts that shape further work:

- **Copied, not live**: a decision, a new version, a withdrawal or a changed link does not change what readers see. Publishing again does.
- **Compared as a whole**: for an external analysis, `sources_changed` compares the stored provenance with the one built now. A new field in it marks every published analysis as changed, unless the same migration adds it to the published rows.
- **Reach**: the `articles` function uses the anon key and cannot read `editorial`. What readers shall see must be in a public table or come through a function made for it.

### Language and Coverage

- Every article has one language, and two language versions are two articles with their own address. The interface language is a separate choice and never changes an article.
- The two articles from one analysis share `analysis_id` in the private schema. The public provenance names the source and the version but not the analysis, so the content API cannot find the other language. `built_on` does hold the analysis's id.
- The two can be on different versions of the analysis, because each is moved by itself.
- The feed has the fields `sv` and `en` and nothing about original language or translation. Torgny cannot know which one came first.
- Coverage area is a column of its own, with no tie to language. `/sverige` is a scope by coverage area; `/eu` is a scope by section. A section page offers the coverage filter, so European coverage is reached through it.
- `editorial_prepare_analysis` sets neither coverage area nor section. Publication requires a section only.

### Access Model

| Layer | What it does today |
|---|---|
| Public pages | Always send the public anon key (`src/resources/supabaseClient.ts`) |
| Function `articles` | Uses the anon key and ignores who is calling (`articles/index.ts`) |
| Function `feed` | The platform's key check is off. The function itself checks the source's signature, or the key of the hourly read. It is the only code that uses the service role key. |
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
| The handlers have no Deno or Supabase imports | They are unit tested in Node. The article handler is also reused by both stubs, so tests follow the real contract. |
| The `articles` function uses the public anon key, and row level security filters published rows; queries filter again | A mistake in a query does not expose drafts |
| The tool calls database functions directly, not an edge function | Each save or publication is one transaction, and the rules are in one place |
| Working versions and received analyses live in a private schema, apart from what readers see | Neither can leak through the API. Changes to a published article wait until they are published. |
| A scheduled article is a published row with a future date | Nothing has to run at that moment; the read policy shows it when the time comes |
| Every save carries the revision it started from | Nobody overwrites somebody else's text |
| The labels for sponsored and external content are out of the editors' reach | Only `editorial_prepare_analysis` sets `external_analysis`, from a selected analysis, and nothing from the source can be edited afterwards |
| A decision belongs to one version of an analysis | A correction from the source needs a new decision before it can be published |
| Each language of an analysis is an article of its own | One can be published without the other. Nothing public connects them yet. |
| A source is a row in `editorial.sources` and a secret named after it | Another source needs configuration, not code |
| Content is fetched only from the source's configured address, without redirects | A forged or changed notification cannot make Torgny read from elsewhere |
| Versions of an analysis are only added | Nothing that the source once said is lost. A decision never touches the analysis. |
| A withdrawal flags the linked articles and does nothing more | An editor decides what happens to a published piece |
| Mappers reject unknown values, except an unknown format on the public site, which is left out | Bad data is never shown, but one bad row can still fail the whole response |
| Search and filter options are database functions that run with the caller's rights | Read policies also apply there |
| The search text is a generated column | It is always up to date, but every role that saves articles must be allowed to run `search_words` |
| Related content loads only near the end of an article | The first view stays light |
| Database changes are additive first and removed later | The old site keeps working during a deploy. The removal step for `author_name` is still to be done. |
| Homepage slots are chosen by newest item per format, external analyses left out of the lead; the ad is the newest one that is active | No manual curation exists. Publishing or unpublishing changes the homepage at once. |
| Images are styled in the browser | Ordinary photos can be used; every visit repeats the work |

### Improvement Opportunities

- Readers cannot go between the language versions of an analysis (US-0705), and an analysis can be published without a coverage area (US-0706).
- Formats and sections are defined separately in two tables, the function and the site. Tests check that they agree.
- Language versions of Torgny's own articles are not linked either (US-0103), and addresses do not carry the interface language.
- Copies of published versions are kept, but only an administrator can read them. Drafts have no history.
- Ads can only be entered directly in the database.
- Secrets for the feed function are set by hand, and there is no staging environment to try a new source in.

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

Text fallback: the editor signs in, and the tool asks for the editor's name. An account that is not an editor gets nothing and sees a page that says so. Saving stores a working version in the private schema, unless somebody else has saved meanwhile. Publishing checks the article, keeps a copy of the version and writes the text and date to the table that readers see. For an article that publishes an analysis, the check includes the decision, the version and any withdrawal; analyses that an article only builds on are not part of it. Every function repeats the check that the caller is an editor. If the session ends, the tool keeps the text and asks for a new sign-in.

### Receiving an analysis

```mermaid
sequenceDiagram
  participant S as Source system
  participant F as Feed function
  participant D as Database functions
  participant C as Hourly job
  participant E as Editor tool
  S->>F: Notification with id and version, signed
  F->>F: Check source, secret, time and signature
  alt Something is wrong
    F-->>S: 401 refused
  else Correct
    F-->>S: 202
    F->>S: Fetch the analysis from the configured address
    S-->>F: The analysis
    F->>D: feed_store, or feed_fail with the reason
  end
  C->>F: Read the sources, with the key from Vault
  F->>S: Fetch the index
  F->>D: feed_known and feed_read_done
  F->>S: Fetch versions that are missing, at most 25
  F->>D: feed_store or feed_fail for each
  E->>D: editorial_analyses and editorial_analysis
  D-->>E: Analyses, sources and failures
```

Text fallback: a source sends a signed notification with an id and a version. The function checks the source, its secret, the time and the signature. A wrong one is refused with 401. A correct one is answered at once with 202, and the analysis is then fetched from the configured address and stored, or recorded as failed with the reason. Every hour, a job in the database calls the same function with a key from Vault. The function fetches each source's index and at most 25 versions that Torgny lacks. An analysis that failed is tried again at the next read. Editors see the analyses, the state of each source and the failures in the tool.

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

Text fallback: the first save makes a draft, which only editors see. A draft can be published now or scheduled. A scheduled article becomes public by itself, or goes back to draft if it is cancelled. Saved changes to a published article wait until they are published or discarded. Unpublishing turns the article back into a draft, and its address answers 404. Publishing it again gives it a new date and the same address.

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
  Mig --> Func[Deploy functions articles and feed]
  Func --> Addr[Tell the database where the feed function is]
  Addr --> Site[Build and deploy site]
  Site --> Smoke[Smoke test]
  Monitor[Monitor twice a day] --> Live[Live site, editor sign-in form and functions]
```

Text fallback: a push to main starts four jobs in parallel. When all pass, the deploy first refuses a placeholder contact address and an open public sign-up. It then applies the migrations, deploys both functions, tells the database the address that the hourly read calls, deploys the site, and runs a smoke test. The smoke test also checks that the editorial list is refused without sign-in and that the feed function refuses an unsigned notification. Separately, a monitor probes the live site, the editor tool's sign-in form and both functions twice a day. A push that only changes `docs/`, `aidlc/` or `.thadeus/` starts neither checks nor deploy.

There is no staging environment, so each step must work with the previous version of the next. If a step fails, the earlier ones stay in place. An editor may also have the older tool open after a release. It ignores new fields, but cannot read new values of a state, format, origin or analysis status. A rollback starts with the site, then the functions; migrations stay. Published external analyses must be taken down before a rollback to a site older than `20261218090000_analysis_review.sql`, which cannot show an article without a contributor.
