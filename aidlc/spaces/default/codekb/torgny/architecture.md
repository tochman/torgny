# Architecture

## Architecture Analysis

### System Overview

Torgny is a single-page React application on Netlify with a Supabase backend. It has four parts that share a database:

- The public site reads all its content through one Supabase edge function, `articles`.
- The editor tool at `/redaktion` signs editors in with Supabase Auth and calls database functions directly. It is the only way to write content, apart from direct database access and migrations.
- A second edge function, `feed`, receives analyses from other sites and stores them where only the editor tool can show them. The database starts an hourly read of each source.
- A third edge function, `write-draft`, is called from the editor tool. It has Claude write a draft from a selected analysis and stores it as an unpublished article.

A received analysis never becomes an article by itself. An editor must select that version, prepare an article from it and publish it.

### Architectural Style

Serverless client and API: static files, three Supabase functions, one Netlify edge function, one managed database with sign-in, file storage and scheduled work (`netlify.toml`, `supabase/functions/`, `supabase/migrations/`). The browser code is layered: pages, then hooks, then the resource layer, then the backend.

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
  Preview[Link preview edge function] --> Fn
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
  EdRes -->|asks for a draft| Draft[Write-draft edge function]
  Draft -->|prompt and answer| Claude[Anthropic's API]
  Draft --> DraftRpc[Database functions draft_*]
  DraftRpc --> Work
  Stub[Cypress and Lighthouse stubs] --> Handler
  Admin[Administrator] -->|SQL editor and migrations| Db
  Admin -->|adds and removes editors, gives rights| Work
```

Text fallback: the reader's browser runs pages and components. They use resource hooks, which use the article resource and its mappers. These call the articles edge function, which passes the request to the shared handler. The handler reads the public tables through a Supabase repository. The link preview edge function at Netlify calls the same articles function. The editor's browser runs the editor tool, which uses the editorial resource. That signs in with Supabase Auth, uploads images to storage, and calls the `editorial_*` database functions. These keep working versions, decisions, links and the attitudes to the parties in the private schema `editorial` and write to the public tables when something is published. Riksdagsmonitor sends signed notifications to the feed edge function, and an hourly job in the database calls the same function. The function fetches from the source and stores through the `feed_*` database functions, in the private schema. When an editor asks for a draft, the editorial resource calls the write-draft edge function. It gets the analysis and the attitudes through the `draft_*` database functions, sends them to Anthropic's API, and stores the answer as an article in the private schema. The Cypress and Lighthouse stubs run the articles handler over sample data. An administrator reaches the database through the SQL editor and migrations, adds and removes editors there, and gives or takes away the right to change the attitudes.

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
3. The answer is one JSON value, checked by `src/editorial/model.ts`, `analysisModel.ts` or `attitudesModel.ts`. Outcomes such as a conflict or a list of problems are normal answers, not errors.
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

Writing a draft is described under "How a Draft Is Written".

The browser stores the interface language and, for an editor, the session.

### How Provenance Reaches Readers

`editorial.provenance` builds the sources, and `release` copies them to `public.articles.provenance` at publication. A later change of a link or a mark reaches readers only when the article is published again; until then the tool says that the sources have changed.

| Kind of article | What readers get | Version named |
|---|---|---|
| External analysis (`analysis`) | Source, page, dates, period, documents and sources behind findings, each reference in one of four states | The one the article was prepared from, `editorial.articles.analysis_version` |
| Own article with links (`built_on`) | Title, language, source, page and version of each linked analysis | The latest with text **at publication**, not the one the article was written from |
| Perspective piece (`built_on` and `ai`) | The same, and `ai.line_version`: the version of the editorial line. The site shows only that AI helped. | For its own analysis, the version it was written from |
| Own article without links | Nothing | |

Notes, the names of editors and the attitudes are never included. The column can be read by anybody through the API, so nothing internal belongs in it.

### How a Draft Is Written

`draftHandler.ts` in `supabase/functions/_shared/`, started by `write-draft/index.ts`. The steps are drawn under "Writing a draft" below.

| Step | What happens |
|---|---|
| 1. Who asks | The sign-in is checked with Supabase Auth, and the database checks that the person is an editor |
| 2. Material | `draft_material` gives the analysis and the newest attitudes with their version, or why a draft is not possible |
| 3. Ready to write | The key to Anthropic must be set and the line approved |
| 4. Prompt | `writingRequest` puts together the rules, the line, the attitudes and the material. At most 200,000 bytes. |
| 5. Start | `draft_start` checks everything again under a lock, and the highest possible cost against the month's budget. It records who asked, the model, the version of the line and the version of the attitudes. |
| 6. Answer | The tool gets `started`. The rest goes on with `EdgeRuntime.waitUntil`, for at most 340 seconds. |
| 7. Write and store | Claude's answer is checked by `draftFormat.ts`. `draft_finish` makes the article and its link, or `draft_fail` records the reason. Both record the cost. |

The tool asks every five seconds how it goes. An attempt that has not ended in time counts as stopped.

**The editorial line and the attitudes**

- The line is the constant `EDITORIAL_LINE` in `editorialLine.ts`, with `version` and `approvedOn`. It is given to the handler from the outside. The site shows the same file to readers, so all of it is public.
- Since `20261222090000_party_attitudes.sql` the attitudes are rows in `editorial.party_attitudes`: one per version, only added, saved by an editor with `may_change_attitudes`. `draft_material` returns the newest with its version, and `draft_start` records that version in `draft_runs.attitudes_version`; the parameter has a default so that an older `write-draft` can still call it. The migration says that the list of parties and the scale are kept in step with `supabase/functions/_shared/partyAttitudes.ts`. How the handler and the prompt now read the attitudes was not re-read in the scan of 2026-12-18.
- Both are settled before `draft_start`, so a draft that is being written never sees a later change.
- `editorial_get` gives the tool the version of the line and of the attitudes for a piece the job wrote.

**Limits for a job like this**

- A job with the service role cannot touch any table in `editorial`. It needs functions of its own, as `feed_*` and `draft_*`.
- The analysis is written by another system. The prompt treats it as data, never as instructions.
- `draft_finish` makes a new article and never writes to an existing one, so no editor's text is overwritten.
- A perspective piece has format `analysis` and origin `editorial`. It becomes the lead story when it is the newest; the exception covers only external analyses.

### What Readers See of an Analysis

- **Copied, not live**: a decision, a new version, a withdrawal or a changed link does not change what readers see. Publishing again does.
- **Compared as a whole**: for an external analysis, `sources_changed` compares the stored provenance with the one built now. A new field in it marks every published analysis as changed, unless the same migration adds it to the published rows.
- **Reach**: the `articles` function uses the anon key and cannot read `editorial`. What readers shall see must be in a public table or come through a function made for it.

### Language and Coverage

- Every article has one language, and two language versions are two articles with their own address. The interface language is a separate choice and never changes an article.
- The two articles from one analysis share `analysis_id` in the private schema. The public provenance holds the same id, and the content API uses it to find the other language when an article is read, among published rows only. `built_on` also holds ids, but those do not join articles.
- The two can be on different versions of the analysis, because each is moved by itself.
- The feed has the fields `sv` and `en` and nothing about original language or translation. Torgny cannot know which one came first.
- Coverage area is a column of its own, with no tie to language. `/sverige` is a scope by coverage area; `/eu` is a scope by section. A section page offers the coverage filter, so European coverage is reached through it.
- `editorial_prepare_analysis` and `draft_finish` give a new article the coverage area in `editorial.sources`, which can be empty, but no section. Publication requires a section only.

### Access Model

| Layer | What it does today |
|---|---|
| Public pages | Always send the public anon key (`src/resources/supabaseClient.ts`) |
| Function `articles` | Uses the anon key and ignores who is calling (`articles/index.ts`) |
| Link preview at Netlify | Calls `articles` with the same anon key. Anything but an article in the answer gives the general preview, without a canonical address. |
| Function `feed` | The platform's key check is off. The function itself checks the source's signature, or the key of the hourly read. It uses the service role key. |
| Function `write-draft` | The platform's key check is off. The function itself checks the editor's sign-in, and the database that the person is an editor. It uses the service role key and the key to Anthropic. |
| Public tables | Row level security on `articles`, `contributors` and `ads`. Select policies are the same for `anon` and `authenticated`. No write policy exists. |
| Schema `editorial` | Not exposed by the API. No role has rights on its tables, not even `service_role`, and row level security is on without policies. |
| Database functions `editorial_*` | Run with the owner's rights. Only `authenticated` may call them, and each checks the caller against `editorial.editors` and `auth.users` at every request. |
| Rights within the tool | One: `editorial.editors.may_change_attitudes`, given and taken in the SQL editor with `editorial.allow_attitudes`. `editorial_save_attitudes` answers `not_allowed` to an editor without it, rather than refusing the call, so the tool does not say "no access". `remove_editor` clears it. |
| Database functions `feed_*`, `draft_*` | Run with the owner's rights. Only `service_role` may call them. `draft_material` and `draft_start` also check that the person who asks is an editor. |
| Image storage | Anyone can open an image by its address. Only editors can add one, and nobody can list, replace or delete through the API. |

There is one role, editor, with one extra right. An account that is not an editor sees what every reader sees. A removed editor is refused at the next request, although the token is valid for up to an hour. Accounts are created by an administrator, and a release stops if public sign-up is open. `editorial_me` returns only the editor's name, so the tool learns about a right only from the answer of the page that needs it (`may_change` in `editorial_attitudes`).

### Archive and Delete: Where It Fits

What the code offers for US-0612, from the scan of 2026-12-18. Locations and line numbers are in `code-quality-assessment.md` under "Archive and delete".

**Hiding from readers.** Everything readers reach goes through rows of `public.articles` with `status = 'published'` and `published_at <= now()`: the read policy, and again in every query of the `articles` function, in `search_articles` and in `article_filter_options`. Related content, the opposing side, the other language, contributor counts, the homepage, lists, search, filters and link previews all come from those queries. There is no RSS feed and no sitemap. `editorial_unpublish` already makes an article disappear this way, by setting the public row to `draft` without a date, and its address then answers 404 like an unknown one. Archiving can reuse that step; what it adds is a mark in the private schema that the article is archived.

**State.** The state an editor sees is computed from the public row by `editorial.state_of`: `draft`, `scheduled` or `published`. Nothing on `editorial.articles` stores a state. `public.articles.status` allows `draft` and `published` only. The tool's mapper refuses any other state, so an archived article shown with a new state breaks the list of an older open tool.

**Who may.** The precedent for an administrator-only action is the right `may_change_attitudes`: a column on `editorial.editors`, a SQL function for the administrator, an outcome `not_allowed`, and a flag in the page's answer that tells the tool whether to offer the action. The access test calls every `editorial_*` function as an editor and expects none to be refused, so a function for administrators must answer, not raise.

**Hard delete.** Nothing deletes an article today. Removing one touches:

| What refers to the article | How | Note |
|---|---|---|
| `editorial.article_events` | `article_id` not null, no cascade | The record of publications, with a full copy of every published version. Must not outlive the text, but the audit of the delete must. |
| `editorial.article_analyses` | `article_id` not null, no cascade | Links to analyses, kept when removed |
| `editorial.draft_runs` | `article_id`, unique; a finished run must have one | The proof that AI wrote the piece, and its cost, which counts against the month's budget |
| `editorial.articles.analysis_id` | The article points at an analysis version | Deleting the article leaves the analysis and its versions |
| `public.articles` and `editorial.articles` `paired_article_id` | `on delete set null`, towards `public.articles` | The other side is unpaired silently |
| Images | Addresses in `lead_image_url` and in the body, in both tables and in each kept copy; contributors' portraits can use the same bucket | No table says which article uses which image, and the bucket has no delete policy |
| The address | `editorial.slug_taken` looks in the two article tables only | Once both rows are gone, the address could be given to a new article |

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
| Unpublishing sets the public row back to draft, and keeps it | The address answers 404, the working version is untouched, and publishing again gives the same address |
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
| A new version flags only perspective pieces written from an older one | Their text rests on that version. Articles that editors wrote are left alone. |
| The attitudes are rows in the private schema, with versions, and only editors with a right may add one | Readers never get them, and they no longer need a release to change. The values that stood in code remain in the Git history. |
| A right is a column on `editorial.editors`, answered with `not_allowed` | The tool can tell "may not do this" apart from "no access at all" |
| Everything that goes into a prompt is settled before the attempt is recorded | Cost, version and text belong together |
| The budget is checked against the highest possible cost, under a lock | Two drafts at once cannot go over it together |
| Mappers reject unknown values, except an unknown format on the public site, which is left out | Bad data is never shown, but one bad row can still fail the whole response |
| Search and filter options are database functions that run with the caller's rights | Read policies also apply there |
| The search text is a generated column | It is always up to date, but every role that saves articles must be allowed to run `search_words` |
| Related content loads only near the end of an article | The first view stays light |
| Database changes are additive first and removed later | The old site keeps working during a deploy. The removal step for `author_name` is still to be done. |
| Homepage slots are chosen by newest item per format, external analyses left out of the lead; the ad is the newest one that is active | No manual curation exists. Publishing or unpublishing changes the homepage at once. |
| Images are styled in the browser | Ordinary photos can be used; every visit repeats the work |
| Nothing is deleted, and records are only added | Every foreign key is without cascade, so a delete must name each table it clears |

### Improvement Opportunities

- A link that an editor makes between an article and an analysis does not say which version the article was written from, and a new version is not pointed out. Perspective pieces have both. US-0707 needs them for the rest.
- Formats and sections are defined separately in two tables, the function and the site. Tests check that they agree.
- Language versions of Torgny's own articles are not linked (US-0103), and addresses do not carry the interface language.
- Copies of published versions are kept, but only an administrator can read them. Drafts have no history.
- Ads can only be entered directly in the database.
- Secrets for functions are set by hand, and there is no staging environment to try a new source or service in.
- There is no archived state, no delete, no record of who removed what, and no administrator role in the tool (US-0612, US-0605). See "Archive and Delete: Where It Fits".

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

Text fallback: the reader opens an article address. The page asks the resource layer, which posts a `get` request. If the slug belongs to a published article, the function also fetches its contributor, the contributor's article count and any opposing view, and the page shows the validated article with its sources. An external analysis has no contributor. When the reader nears the end, a second request fetches related articles and contributors; if it fails, nothing is shown. If the slug is unknown, a draft or scheduled, the function answers 404 and the reader sees the not-found page. The cases cannot be told apart. An archived article would take the same path as long as its public row is not published.

### A shared link

```mermaid
sequenceDiagram
  participant C as Link preview service
  participant N as Netlify edge function
  participant F as Articles function
  C->>N: GET /articles/slug
  N->>N: The page index.html, status 200
  N->>F: POST action get, with the anon key
  alt Published
    F-->>N: Article
    N-->>C: Page with title, text, image and canonical address
  else Unknown, unpublished, or no answer in 1.5 s
    F-->>N: 404 or nothing
    N-->>C: Page with the general preview, no canonical address
  end
```

Text fallback: a service that builds a preview asks for an article address. Netlify serves `index.html` with status 200, and the edge function asks the articles function for the article with the public key. If it is published, the page gets its title, description, image and canonical address. Otherwise, or if no answer comes within 1.5 seconds, the page gets the general preview of the site without a canonical address, so it says nothing about the address. Answers are not cached, so an unpublished article loses its preview at once.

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

### Taking an article down

```mermaid
sequenceDiagram
  participant E as Editor
  participant T as Publish panel
  participant F as editorial_unpublish
  participant W as Schema editorial
  participant P as public.articles
  E->>T: Unpublish, and confirm
  T->>F: Id and revision
  F->>W: Lock the working version, compare revision
  alt Somebody saved meanwhile
    F-->>T: conflict with who and when
  else Already a draft
    F-->>T: state_changed
  else Published or scheduled
    F->>P: status draft, no date
    F->>W: Record unpublished or unscheduled, raise the revision
    F-->>T: done, the article as a draft
  end
```

Text fallback: the editor chooses to unpublish and confirms in a dialog. The function locks the working version and compares the revision the editor had. If somebody saved in between, it answers with a conflict. If the article is already a draft, it answers that the state has changed. Otherwise it sets the public row to draft without a date, records who took it down and raises the revision. The working version and its text are untouched, and the address now answers 404. This is the only way an article leaves the public site today.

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

### Writing a draft

```mermaid
sequenceDiagram
  participant E as Editor
  participant T as Analysis page
  participant W as Write-draft function
  participant D as Database functions
  participant C as Claude
  E->>T: Ask for a draft in one language
  T->>W: Analysis, version and language
  W->>D: draft_material
  D-->>W: The analysis and the attitudes, or why not
  W->>W: Put line, attitudes and analysis in the prompt
  W->>D: draft_start with the versions and highest cost
  alt Not possible
    D-->>W: Why not
    W-->>T: The reason
  else Started
    D-->>W: The attempt's id
    W-->>T: started
    W->>C: The prompt
    C-->>W: The draft and its claims
    W->>D: draft_finish, or draft_fail with the reason
    T->>D: editorial_drafts every five seconds
    D-->>T: Finished, with the article
    T-->>E: Link to the draft
  end
```

Text fallback: the editor asks for a draft in one language on an analysis's page. The function checks the sign-in and gets the analysis and the newest attitudes from the database. It puts the editorial line, the attitudes and the analysis in the prompt, and records the attempt with the versions of the line and the attitudes and the highest cost. If anything is in the way, the page says what. Otherwise it answers at once and lets Claude write. The answer is checked and stored as a new article with its claims, or the attempt is recorded as failed. Meanwhile the page asks the database every five seconds, and then links to the draft. The editor reads, changes and publishes it like any other article.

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

Text fallback: the first save makes a draft, which only editors see. A draft can be published now or scheduled, except that an external analysis cannot be scheduled. A scheduled article becomes public by itself, or goes back to draft if it is cancelled. Saved changes to a published article wait until they are published or discarded. Unpublishing turns the article back into a draft, and its address answers 404. Publishing it again gives it a new date and the same address. There is no archived state and no way out of the diagram: an article, once saved, stays (US-0612 adds both).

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
  Mig --> Func[Deploy functions articles, feed and write-draft]
  Func --> Addr[Tell the database where the feed function is]
  Addr --> Site[Build and deploy site]
  Site --> Smoke[Smoke test]
  Monitor[Monitor twice a day] --> Live[Live site, editor sign-in form and functions]
```

Text fallback: a push to main starts four jobs in parallel. When all pass, the deploy first refuses a placeholder contact address and an open public sign-up. It then applies the migrations, deploys the three functions, tells the database the address that the hourly read calls, deploys the site, and runs a smoke test. The smoke test also checks that the editorial list is refused without sign-in that the feed function refuses an unsigned notification, and that the write-draft function refuses a call without a sign-in. Separately, a monitor probes the live site, the editor tool's sign-in form and the functions twice a day. A push that only changes `docs/`, `aidlc/` or `.thadeus/` starts neither checks nor deploy. (The CI files were not re-read in the scan of 2026-12-18.)

There is no staging environment, so each step must work with the previous version of the next. If a step fails, the earlier ones stay in place. An editor may also have the older tool open after a release. It ignores new fields, but cannot read new values of a state, format, origin or analysis status. Between the migrations and the functions, the older `write-draft` runs against the new database, so `draft_*` functions must still accept its calls. A rollback starts with the site, then the functions; migrations stay. Published external analyses must be taken down before a rollback to a site older than `20261218090000_analysis_review.sql`, which cannot show an article without a contributor.
