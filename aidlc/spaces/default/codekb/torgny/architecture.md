# Architecture

## Architecture Analysis

### System Overview

Torgny is a single-page React application on Netlify with a Supabase backend. It has three parts that share a database:

- The public site reads all its content through one Supabase edge function, `articles`.
- The editor tool at `/redaktion` signs editors in with Supabase Auth and calls database functions directly. It is the only way to write content, apart from direct database access and migrations.
- A second edge function, `feed`, receives analyses from other sites and stores them where only the editor tool can show them. The database starts an hourly read of each source.

A received analysis never becomes an article by itself. An editor must select that version, prepare an article from it and publish it.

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

Text fallback: the reader's browser runs pages and components. They use resource hooks, which use the article resource and its mappers. These call the articles edge function, which passes the request to the shared handler. The handler reads the public tables through a Supabase repository. The editor's browser runs the editor tool, which uses the editorial resource. That signs in with Supabase Auth, uploads images to storage, and calls the `editorial_*` database functions. These keep working versions, decisions and links in the private schema `editorial` and write to the public tables when something is published. Riksdagsmonitor sends signed notifications to the feed edge function, and an hourly job in the database calls the same function. The function fetches from the source and stores through the `feed_*` database functions, in the private schema. The Cypress and Lighthouse stubs run the articles handler over sample data. An administrator reaches the database through the SQL editor and migrations, and adds and removes editors there.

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
4. Publishing copies the working version and its sources to `public.articles`, where readers get them.

Receiving an analysis:

1. A source announces an id and a version, or the hourly read finds a version in the source's index that Torgny does not have.
2. The function fetches the analysis from the address configured for that source. An address in a notification is never used.
3. `feedFormat.ts` checks every field. What Torgny does not know is dropped. The first wrong field refuses the whole analysis, which is then recorded as a failure. Documents and references are the exception: a malformed one is kept as it was given, so that an editor can judge it.
4. `feed_store` adds the version. Earlier versions stay. The analysis itself holds which version is current and which is the latest with text.

Reviewing and publishing an analysis:

1. An editor records a decision on the version that the page shows. If a newer one has arrived, the decision is refused.
2. `editorial_prepare_analysis` makes an article from a selected version, one for each language, or moves the existing article to a newer selected version. The text is the source's and is locked.
3. The editor chooses section, topic, coverage area and image, and publishes. The decision is checked again.

The browser stores the interface language and, for an editor, the session.

### How Provenance Reaches Readers

`editorial.provenance` builds the sources, and `release` copies them to `public.articles.provenance` at publication. A later change of a link or a mark reaches readers only when the article is published again; until then the tool says that the sources have changed.

| Kind of article | What readers get | Version named |
|---|---|---|
| External analysis (`analysis`) | Source, page, dates, period, documents and sources behind findings, each reference in one of four states | The one the article was prepared from, `editorial.articles.analysis_version` |
| Own article with links (`built_on`) | Title, language, source, page and version of each linked analysis | The latest with text **at publication**, not the one the article was written from |
| Own article without links | Nothing | |

Notes and the names of editors are never included.

### What a Perspective Draft Can Build On

The ground for US-0711. The choices are for later stages.

| Need in US-0711 | Today |
|---|---|
| Findings and evidence to write from | Stored for each version in `editorial.analysis_versions`. A source may give no evidence at all. |
| A `dok_id` or vote for each claim | Votes are missing from the feed. A document has an id that the source gave, which is not checked and may be empty. Sources behind findings have a name, an excerpt and an address only. |
| The written editorial line and party matrix | Do not exist, see `business-overview.md` |
| A background job apart from `feed` | Only the hourly job exists. There is no queue, no job table, and no progress to show in the tool. |
| An AI model, its key, tokens, cost and a budget | Nothing |
| A draft with origin editorial | `editorial.articles` can hold a draft without an editor and without a contributor. No function lets a job make one. |
| A link to the analysis | `article_analyses` requires an editor who linked, and names no version |
| Provenance with the version | Exists at publication, but with the version that is latest then |
| Never published without a decision | Publishing always takes an editor. A recorded decision on the analysis is checked only for an external analysis. |
| A flag when the source makes a new version | Only a withdrawal flags. Leaving new versions out was chosen on purpose for `sources_changed`. |
| Marked as Torgny's opinion, with a link to the editorial line | Readers see the format and, on the article page, the origin. The box about linked analyses says that the article is Torgny's own, and nothing about AI. |

Facts that shape further work:

- **Access**: a job that uses the service role cannot touch any table in `editorial`. It needs functions of its own, as `feed` has.
- **Time**: `feed` answers first and works afterwards with `EdgeRuntime.waitUntil`. The database's call to it waits at most 140 seconds. How long a Supabase function may run must be checked for the plan in use.
- **Homepage**: an own article with format `analysis` becomes the lead story when it is the newest. The exception covers only external analyses.
- **Text**: a draft may use only the marks in `code-structure.md`, "Article body". Publishing refuses bad links and images.
- **Outside text**: the analysis is written by another system. For a model it is data, never instructions.
- **Somebody else's text**: a job that writes to an article which an editor has changed would overwrite it. Saves are guarded by a revision.

### What Readers See of an Analysis

- **Copied, not live**: a decision, a new version, a withdrawal or a changed link does not change what readers see. Publishing again does.
- **Compared as a whole**: for an external analysis, `sources_changed` compares the stored provenance with the one built now. A new field in it marks every published analysis as changed, unless the same migration adds it to the published rows.
- **Reach**: the `articles` function uses the anon key and cannot read `editorial`. What readers shall see must be in a public table or come through a function made for it.

### Language and Coverage

- Every article has one language, and two language versions are two articles with their own address. The interface language is a separate choice and never changes an article.
- The two articles from one analysis share `analysis_id` in the private schema. The public provenance holds the same id, and the content API uses it to find the other language when an article is read. `built_on` also holds ids, but those do not join articles.
- The two can be on different versions of the analysis, because each is moved by itself.
- The feed has the fields `sv` and `en` and nothing about original language or translation. Torgny cannot know which one came first.
- Coverage area is a column of its own, with no tie to language. `/sverige` is a scope by coverage area; `/eu` is a scope by section. A section page offers the coverage filter, so European coverage is reached through it.
- `editorial_prepare_analysis` and `draft_finish` give a new article the coverage area in `editorial.sources`, which can be empty, but no section. Publication requires a section only.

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
| Only `editorial_prepare_analysis` sets the origin `external_analysis`, and then locks the text | An external analysis is published exactly as received, or not at all |
| A decision belongs to one version and is only added | A new version is undecided by itself, and the history shows who decided what |
| Decisions are checked at publication, and only when something new becomes public | What is already published stays as it is after a new decision, version or withdrawal |
| An external analysis cannot be scheduled | It could otherwise become public after a withdrawal |
| Provenance is copied at publication | Readers see what was true when the piece was published, and nobody changes it by accident |
| A source is a row in `editorial.sources` and a secret named after it | Another source needs configuration, not code |
| Content is fetched only from the source's configured address, without redirects | A forged or changed notification cannot make Torgny read from elsewhere |
| Versions of an analysis are only added | Nothing that the source once said is lost |
| A withdrawal flags the linked articles and does nothing more | An editor decides what happens to a published piece |
| Mappers reject unknown values, except an unknown format on the public site, which is left out | Bad data is never shown, but one bad row can still fail the whole response |
| Search and filter options are database functions that run with the caller's rights | Read policies also apply there |
| The search text is a generated column | It is always up to date, but every role that saves articles must be allowed to run `search_words` |
| Related content loads only near the end of an article | The first view stays light |
| Database changes are additive first and removed later | The old site keeps working during a deploy. The removal step for `author_name` is still to be done. |
| Homepage slots are chosen by newest item per format, external analyses left out of the lead; the ad is the newest one that is active | No manual curation exists. Publishing or unpublishing changes the homepage at once. |
| Images are styled in the browser | Ordinary photos can be used; every visit repeats the work |

### Improvement Opportunities

- A link between an article and an analysis does not say which version the article was written from, and a new version is not pointed out. US-0707 and US-0711 need both.
- Formats and sections are defined separately in two tables, the function and the site. Tests check that they agree.
- Language versions of Torgny's own articles are not linked (US-0103), and addresses do not carry the interface language.
- Copies of published versions are kept, but only an administrator can read them. Drafts have no history.
- Ads can only be entered directly in the database.
- Secrets for functions are set by hand, and there is no staging environment to try a new source or service in.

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
    D-->>F: Article row with its sources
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

Text fallback: the reader opens an article address. The page asks the resource layer, which posts a `get` request. If the slug belongs to a published article, the function also fetches its contributor, the contributor's article count and any opposing view, and the page shows the validated article with its sources. An external analysis has no contributor. When the reader nears the end, a second request fetches related articles and contributors; if it fails, nothing is shown. If the slug is unknown, a draft or scheduled, the function answers 404 and the reader sees the not-found page. The cases cannot be told apart.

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
  F->>P: Copy the text, the sources and the date
  F-->>T: Done, with the new state
```

Text fallback: the editor signs in, and the tool asks for the editor's name. An account that is not an editor gets nothing and sees a page that says so. Saving stores a working version in the private schema, unless somebody else has saved meanwhile. Publishing checks the article, keeps a copy of the version and writes the text, the sources and the date to the table that readers see. Linked analyses are copied as sources but are not part of the check. Every function repeats the check that the caller is an editor. If the session ends, the tool keeps the text and asks for a new sign-in.

### Reviewing and publishing an analysis

```mermaid
sequenceDiagram
  participant E as Editor
  participant T as Analysis page
  participant F as Database functions
  participant P as public.articles
  E->>T: Read the analysis, decide
  T->>F: editorial_decide with the version shown
  F-->>T: Done, or a newer version has arrived
  E->>T: Prepare in one language
  T->>F: editorial_prepare_analysis
  F-->>T: The article's id
  T-->>E: The article's page, with locked text
  E->>T: Choose section, publish
  T->>F: editorial_publish
  alt Version is selected, newest and not withdrawn
    F->>P: Text, source and references
  else Not any more
    F-->>T: Why it was refused
  end
```

Text fallback: the editor reads an analysis and records a decision on the version on the page. If a newer version has arrived, the decision is refused and the page offers to load it. A selected analysis can be prepared as an article in each language that has a text. The tool opens that article, where the text is locked. When the editor publishes, the database checks that the version is still selected, still the newest and not withdrawn. If so, the text goes to readers with its source and references. Otherwise the tool shows why not.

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

Text fallback: the first save makes a draft, which only editors see. A draft can be published now or scheduled, except that an external analysis cannot be scheduled. A scheduled article becomes public by itself, or goes back to draft if it is cancelled. Saved changes to a published article wait until they are published or discarded. Unpublishing turns the article back into a draft, and its address answers 404. Publishing it again gives it a new date and the same address.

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
There is no staging environment, so each step must work with the previous version of the next. If a step fails, the earlier ones stay in place. An editor may also have the older tool open after a release. It ignores new fields, but cannot read new values of a state, format, origin or analysis status. A rollback starts with the site, then the functions; migrations stay. Published external analyses must be taken down before a rollback to the site from before they existed.
