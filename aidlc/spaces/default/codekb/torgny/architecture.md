# Architecture

## Architecture Analysis

### System Overview

Torgny is a single-page React application on Netlify with a Supabase backend. Its parts share a database:

- The public site reads all its content through one Supabase edge function, `articles`.
- The tool at `/redaktion` signs editors and contributors in with Supabase Auth and calls database functions directly. It is the only way to write content, apart from direct database access and migrations. An editor and a contributor get different pages and different functions.
- `feed` receives analyses from other sites and stores them where only the editors can see them. The database starts an hourly read of each source.
- `write-draft`, called from the tool, has Claude write a draft from a selected analysis and stores it as an unpublished article.
- `commons-images`, called from the tool, searches Wikimedia Commons, copies a chosen file to the image storage, and asks Claude for search words and alt text (US-0614).
- `contact` takes messages from the form on the About page, saves them in the private schema and sends them to Torgny's mailbox with Resend (US-1013).
- `claps` counts readers' claps for articles (US-0311).
- `access` sends invitations and links for passwords, and makes and deletes contributors' accounts; `mail` sends the e-mails about their texts; `pictures` gives readers the pictures in their published texts (US-0201).

A received analysis never becomes an article by itself. An editor must select that version, prepare an article from it and publish it. A contributor's text never becomes public by itself either.

The database itself is shared with another project, Fulcrum, which has its own schema in it. See "Releasing a change".

### Architectural Style

Serverless client and API: static files, nine Supabase functions, one Netlify edge function, one managed database with sign-in, file storage and scheduled work (`netlify.toml`, `supabase/functions/`, `supabase/migrations/`). The browser code is layered: pages, then hooks, then the resource layer, then the backend.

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
  Editor[Editor's browser] --> Tool[Tool]
  Writer[Contributor's browser] --> Tool
  Tool --> EdRes[Resources for the tool]
  EdRes --> Auth[Supabase Auth]
  EdRes -->|editors| Rpc[Database functions editorial_*]
  EdRes -->|contributors| CRpc[Database functions contributor_*]
  EdRes --> Img[(Image storage)]
  Rpc --> Work[(Private schema editorial)]
  CRpc --> Work
  Rpc -->|publish| Db
  Source[Riksdagsmonitor] -->|signed notification| Feed[Feed edge function]
  Cron[Jobs in the database] --> Feed
  Feed -->|fetches index and analyses| Source
  Feed --> Work
  EdRes -->|asks for a draft| Draft[Write-draft edge function]
  Draft -->|prompt and answer| Claude[Anthropic's API]
  Draft --> Work
  EdRes -->|searches and picks images| Commons[Commons-images edge function]
  Commons --> Wiki[Wikimedia Commons]
  Commons --> Claude
  Commons --> Img
  Commons --> Work
  Pages -->|contact form| Contact[Contact edge function]
  Cron --> Contact
  Contact --> Work
  Contact --> Resend[Resend]
  Pages -->|claps| Claps[Claps edge function]
  Claps --> Work
  EdRes -->|invite, choose password| Access[Access edge function]
  Access --> Auth
  Access --> Work
  Access --> Resend
  Work -->|after a decision, and every hour| MailFn[Mail edge function]
  MailFn --> Resend
  Resend --> Mailbox[Torgny's mailbox]
  Resend --> Inbox[Contributor's e-mail]
  Reader -->|/bilder/| Pictures[Pictures edge function]
  Pictures --> Img
  Cron --> Pictures
  Stub[Cypress and Lighthouse stubs] --> Handler
  Admin[Administrator] -->|SQL editor and migrations| Work
```

Text fallback: the reader's browser runs pages and components. They use resource hooks, which use the article resource and its mappers. These call the articles edge function, which passes the request to the shared handler. The handler reads the public tables through a Supabase repository. The link preview edge function at Netlify calls the same articles function. Editors and contributors run the tool, which uses its own resources. These sign in with Supabase Auth, upload images to storage, and call the `editorial_*` functions for an editor and the `contributor_*` functions for a contributor. Both work in the private schema `editorial`, and only an editor's publication writes to the public tables. Every edge function but `articles` reaches the private schema through database functions of its own, which the diagram leaves out. Riksdagsmonitor sends signed notifications to the feed function, and a job in the database calls it every hour. Write-draft sends the analysis and the attitudes to Anthropic and stores the answer as an article. Commons-images searches Wikimedia Commons, copies the chosen file and asks Claude for help with words. The contact form calls the contact function, which saves and then sends with Resend; an hourly job asks it to try again. The clap icon calls the claps function, which saves through the database. The access function sends invitations and password links and makes accounts. After a decision, and every hour, the database calls the mail function, which sends what waits to contributors or to Torgny's mailbox. Readers get contributors' pictures at `/bilder/` through the pictures function, which a nightly job also asks to delete unused files. The stubs run the articles handler over sample data. An administrator reaches the database through the SQL editor and migrations.

### Data Flow

Reading:

1. A page calls a hook in `src/resources/useArticle.ts`. On a first visit, a script in `index.html` may already have sent the same request.
2. The hook calls `src/resources/articleResource.ts`, which sends a POST with an `action` to the function.
3. `articleHandler.ts` validates the request and asks its repository for published rows.
4. The answer is snake_case JSON. `src/domain/article.ts` validates every field and maps it to the domain types.
5. The result is a typed success or one of three errors: `not_found`, `network` or `invalid_data`. Pages show content, a not-found page or a retry.

Editing:

1. A page in `src/editorial/` calls a resource through the session's `run`.
2. The resource calls a database function with the person's own sign-in. The function first checks that the caller is an editor, or a contributor with access and accepted terms, right now.
3. The answer is one JSON value, checked by `model.ts`, `contributorModel.ts`, `analysisModel.ts` or `attitudesModel.ts`. Outcomes such as a conflict or a list of problems are normal answers, not errors.
4. Publishing keeps a copy of the version, and copies the working version and its sources to `public.articles`, where readers get them.

Receiving an analysis:

1. A source announces an id and a version, or the hourly read finds a version in the source's index that Torgny does not have.
2. The function fetches the analysis from the address configured for that source. An address in a notification is never used.
3. `feedFormat.ts` checks every field. What Torgny does not know is dropped. The first wrong field refuses the whole analysis, which is then recorded as a failure. Documents and references are the exception: a malformed one is kept as it was given, so that an editor can judge it.
4. `feed_store` adds the version. Earlier versions stay. The analysis itself holds which version is current and which is the latest with text.

Reviewing and publishing an analysis:

1. An editor records a decision on the version that the page shows. If a newer one has arrived, the decision is refused.
2. `editorial_prepare_analysis` makes an article from a selected version, one for each language, or moves the existing article to a newer selected version. The text is the source's and is locked.
3. The editor chooses section, topic, coverage area and image, and publishes. The decision is checked again.

Writing a draft is described under "How a Draft Is Written", and a contributor's text under "Contributors and Their Texts".

### Contributors and Their Texts

Built in US-0201, live since 2026-12-31, in the six migrations from `20261231090000` to `20261231140000`. Changes to a published text came with US-0211 in `20270101090000`, see the next section. What the writer sees is in the scan of the intent writers-guide, `developer-scan.md`; the limits are in `business-overview.md`.

**A person.** A row in `editorial.contributors`: invited until the terms are accepted, then active, and removed when `removed_at` is set. It holds the account, the address and the profile (`profile_id`). The profile is a row in `public.contributors`, hidden until `visible_from`, which a trigger sets when the first text becomes public.

**Two copies of a text.** The writer's is in `editorial.contributor_texts`, the editors' in `editorial.articles` with the same id from the first submission. Neither side ever reads the other's. The id is the only link between them and the public row.

| Step | The writer's copy (`state`) | The editors' article (`held_by`) |
|---|---|---|
| Written, saved | `draft` | None, or the earlier one, `contributor` |
| Submitted | `waiting`, locked | Gets the text, `editors` |
| Taken back | `draft` | `contributor` |
| Returned | Gets the editor's saved text, `returned` | `contributor` |
| Declined | Gets the editor's saved text, `declined` | `contributor` |
| Published or given a time | Gets the published text, `accepted`, locked | `editors` |
| An editor publishes changes later | Gets the published text, `accepted` still. No record and no e-mail. | `editors` |
| Taken down, or time cancelled | Gets the text, `draft` | `editors` still, until the writer saves a change; then `contributor` |

`editorial.review_records` records each step with who and when, and a comment for a return or a decline. A trigger on it puts an e-mail in `editorial.outgoing_mail`, where at most one waits for each text, and calls the function `mail`. An e-mail holds personal data only while it waits.

**Links in e-mails.** 32 random bytes in the part of the address after `#`, which no server gets. The database holds only a fingerprint. The page takes the code out of the address at once and sends it to `access`. A link is held for 60 seconds while a password is chosen, so that two tries cannot make two accounts. Supabase's own links are not used.

**Pictures** lie in the private bucket `contributor-pictures` as `<text>/<file>`, and the text refers to them as `/bilder/<text>/<file>`. In the tool `PrivatePictures.tsx` fetches them with the person's sign-in. For readers Netlify passes the address to the function `pictures`, which asks the database at each request; caches keep an answer for at most about five minutes.

**What goes at night.** `editorial.text_fate` decides what happens to each text after the access is removed. `texts-clean`, `people-clean`, `accounts-clean` and `pictures-clean` do the work, record their runs, and the monitor asks whether any is late.

### A Contributor's Text After Publication

Since US-0211, live 2027-01-01, a contributor writes a change to a published text and an editor publishes it or sends it back. It is built in `20270101090000_published_changes.sql`, which was read in full; the pages in the tool were not.

- **A change is a row of its own.** `editorial.text_changes` holds at most one for each text, as `draft`, `waiting` or `returned`, with an explanation to the editors. The writer's copy, the working version and the public row are untouched until an editor publishes it, so editors can go on working with the article. `contributor_save`, `contributor_submit` and `contributor_delete` still answer `state_changed` for a published text; the change has functions of its own.
- **What can be changed**: headline, standfirst, body and lead image. The change keeps a fingerprint of the public text it was started from.
- **Publishing** (`editorial_publish_change`) lays the change over what readers see, runs the ordinary checks, writes through `editorial.release`, keeps a copy as `changes_published`, refreshes the writer's copy, and writes a correction in the same step if the editor says that readers need one. It answers `has_changes` when editors have saved something that is not published, until they accept that it goes.
- **The record** is `editorial.change_records`, apart from `review_records`. It gives three kinds of e-mail of its own, and one about the change can wait beside one about the text.
- **The change goes** when it is published, when the writer deletes it, when the text is deleted, and 30 days after the access was removed. Taking the text down closes one that waits.

**What held before and still does**

- A saved change to a public article stays in `editorial.articles` until somebody publishes it. Only `editorial.release` writes the public text, in one step, so readers never see half a change.
- The publication action `update` keeps the address, the byline, the origin and the publication date, leaves a full copy and moves "Uppdaterad".
- The action `publish` is refused for an article that is already published. For an editor's own changes `update` is the only way, and for a contributor's text it makes no record of a decision, so the writer gets no e-mail. Since US-0211 the writer sees in the tool that the text was changed, and when.

**Why a change is not kept in the text's own row.** From the scan before US-0211. The parts below are for a text that is not public. The functions for pictures, for the nights and for erasing a person have since been told about changes.

| Part | What it does | If a public text went through it |
|---|---|---|
| One row with one `state` and `revision` in `contributor_texts` | Holds the writer's only copy | There is no place for a change beside the published text |
| `contributor_submit` | Writes the writer's text over the editors' working version | Changes that an editor has saved but not published are lost |
| `contributor_save`, and `hand_back` for return, decline and take back | Sets `held_by` to `contributor` | Editors can no longer open, correct, archive or take down the article |
| `editorial_archive` | Refuses while the text waits | A public text could not be archived while a change waits |
| `editorial.take_down` | Writes the public text over both copies | A waiting change is lost |
| `text_fate`, `clean_text`, `remove_access` | Treat every state but `accepted` as not public | A public text with a change would be handled as one that was taken down |
| `picture_problems` | Allows other pictures only when the working version has them | A picture that is public could be refused |
| `pictures_to_delete`, `may_open_picture` | Look in the writer's copy, the working version, the public row and the kept copies | Pictures of a change that is kept anywhere else are deleted after a day and cannot be seen by editors |
| `editorial_delete`, `delete_text`, `erase_person` | Name each table they clear | A new table must be added to them |
| `outgoing_mail` | One waiting e-mail for each text, a newer one replaces it | The same for a change |

The language of a text that is linked to a translation is locked by a trigger, which answers with an error and not with a list of problems. The editors' page locks the field; the writer's does not. By reading the code this can already happen: a linked text that is taken down and submitted again in another language is refused by the trigger.

### Static Files and a Film

What is in `public/` is published at its path, without a fingerprint in the name: the wordmark, `images/`, and since 2027-01-01 `guide/` with the guidebook (a PDF of 5.6 MB), four films, their still pictures and their subtitles in Swedish and English (US-0214). They are made by hand from `docs/guide/`, which explains how.

| What | Holds today |
|---|---|
| Framing | `X-Frame-Options: DENY` and `frame-ancestors 'none'` for every address, so a file of Torgny's own, such as a PDF, cannot be shown in a frame, not even on the site. It can be opened or downloaded. |
| Players | No other content security policy, so neither `<video>` nor an outside player is stopped. The films are shown with `<video>` in `GuideFilms.tsx`. |
| Parts of a file | The link preview function removes `Range` on every address it stands in front of. `/guide/*`, `/images/*` and the other addresses in `excludedPath` (`edge.ts`) are not touched, so the films can be played in Safari and searched in. |
| Caching | `netlify.toml` sets nothing, so Netlify's default applies |
| A missing file | `index.html` with status 200. The monitor therefore asks for a part of each file and checks status 206 and the type. |
| Storage at Supabase | Both buckets refuse anything but JPEG and WebP of at most 5 MB |
| Release | A change in `public/` runs every check and a full deploy |
| Speed | Lighthouse tests `/skribenter` since US-0214, not the tool |
| Policy | A file on the site adds no recipient of data. An embedded player from another company would, see `business-overview.md`, "Privacy policy". |

### Personal Data Today

From the focused scan for US-1002 on 2026-12-29, extended with contributors on 2027-01-01 and with claps on 2027-01-02. What follows is what the code shows. What the hosting services do by themselves cannot be seen in the code; what the policy states about them is listed last.

**In the browser**

| Key in localStorage | Who | Holds | Until | Sent |
|---|---|---|---|---|
| `torgny.interfaceLanguage` | Reader | `sv` or `en`, only after the reader has chosen | The browser's storage is cleared | The language in use goes with content requests |
| `torgny.readingList` | Reader | For each saved article: address, the other language version's address, headline, language | The reader removes the article, or clears the storage | The addresses, when `/laslista` is opened |
| `torgny.claps` | Reader | For each clapped article: a random code and the number of claps | The reader takes the claps back, or clears the storage | The code and the number, when the reader claps or takes back |
| `torgny.editorial` | Editor, contributor | The sign-in session | Sign-out | To Supabase, with the person's requests |
| `torgny.editor.section.<name>` | Editor | Whether a part of the page is open | The storage is cleared | No |

The code uses no cookies, `sessionStorage`, IndexedDB, service worker or Cache API. The client for public pages has no sign-in and stores nothing (`supabaseClient.ts`). How the site's own stores work is in `code-structure.md` under "Something kept in the browser".

**From a reader's browser**

```mermaid
flowchart LR
  B[Reader's browser] -->|page address, with search words on the search page| N[Netlify]
  B -->|search words, filters, language, saved addresses| F[Articles function at Supabase]
  B -->|image address| S[(Image storage at Supabase)]
  N -->|article or contributor address only| F
  N -->|address of a contributor's picture| P[Pictures function at Supabase]
  F -->|query| D[(Database)]
  B -->|message, and name and e-mail if given| C[Contact function at Supabase]
  B -->|article, random code and number of claps| K[Claps function at Supabase]
  K -->|claps, and a hashed address for under 24 hours| D
  C -->|saved for 12 months| D
  C -->|e-mail| R[Resend]
  R --> M[The mailbox for contact]
  B -.->|or through the reader's own mail program| M
```

Text fallback: a reader's browser gets pages, scripts and fonts from Netlify, and the address of a search page holds the search words. It sends search words, filters, language and the addresses in the reading list to the articles function at Supabase, which queries the database and stores nothing about the reader. Images come from the storage at Supabase or from the site, and contributors' pictures through Netlify from a function. Netlify's link preview function asks the articles function for an article or a contributor by address only. A clap goes to the claps function with a random code, which saves it together with a count under a hash of the IP address, kept under 24 hours. A message from the contact form goes to the contact function at Supabase, which saves it in the database for 12 months and sends it with Resend to the mailbox. The e-mail links on articles, the invitation and the policy open the reader's own mail program instead, and that mail never passes the site.

There is no analytics (planned in US-1014), tracking, advertising network, embed, outside script or outside font. Ads are rows in Torgny's own table with a plain link. An editor can enter an image address on another https host, and readers' browsers would then contact it; images from Wikimedia Commons are copied instead.

**On the server**

- The database holds nothing about readers except messages from the contact form, in `editorial.contact_messages`, and claps, in `editorial.article_claps` and `editorial.clap_addresses`. Which tables hold data about contributors, editors, photographers and people named in texts is in `api-documentation.md` under "Personal data in the database".
- Only `claps` reads an IP address, from `CF-Connecting-IP`. It saves a hash made with a secret key, and never logs the address, the hash or the code. `articles` logs the action and the database's error; for `saved`, and for a request with search words, only the error's code. `feed` logs source, id and reason, `write-draft` and `commons-images` ids, and `contact`, `access`, `mail` and `pictures` ids and codes, never what was written, a name, an address, a password or the code of a link. `link-preview` logs the kind of error.
- Search words never reach the function's log. An error can quote the request, so since US-1002 only its code is logged when a search fails (`articleHandler.ts:880-887`). The privacy policy depends on this.
- Claude gets analyses, the line and the attitudes for a draft, and an article's headline and standfirst or an image for image help. Nothing about a reader, an editor or an account is sent, but texts can name people.

**How long.** Contact messages 12 months. Counts by hashed address under 24 hours. Claps until the reader takes them back or the article is deleted for good. Contributors' data as in `business-overview.md`. Nothing else is deleted by age. An article's data goes with a permanent delete by an administrator, except the record of who deleted it, reports and corrections. An editor who is removed loses access, but the name and the account stay.

**Where.** The database is in Stockholm, according to `linkPreview.ts:24-30` and `docs/legal/ansvarig-utgivare.md:92`. The preview's call and the pictures run in `eu-central-1`; readers' other calls are not pinned to a region.

**What the privacy policy states, and the code cannot show** (`src/domain/privacyPolicy.ts`): the controller is Auctum Solutions AB; one person there reads the mailbox, which is at one.com; e-mail is deleted at most 12 months after the last contact unless a text came of it; Resend keeps an e-mail for up to 30 days; how long Netlify and Supabase keep their logs, and Supabase its backups; that Supabase's server can set a security cookie from Cloudflare; and what transfers outside the EU rest on. What is said of each service is in `dependencies.md` under "Services that can handle personal data".

**Not known from the repository**: whether measurement is turned on in a dashboard; the agreements themselves; anything about GitHub.

### Article Versions

Built in US-0609, live since 2026-12-22. Functions named here stand where `code-structure.md` says under "Newest definitions".

**Three texts of one article** (a contributor's has a fourth, above)

| Text | Where | Who sees it |
|---|---|---|
| Working version | `editorial.articles`, one row, with a `revision` that goes up at every change | Editors |
| Published version | `public.articles`, the same id | Readers, when it is published and its time has come |
| Kept versions | `editorial.article_events.content`, one jsonb copy for each publication | Editors, through `editorial_versions` |

**When a copy is made.** `editorial_publish` adds an event with a copy each time it publishes, schedules, changes the time or publishes changes, in the same transaction. No trigger does it. Articles from before the tool got one copy from `editorial.import_articles`, with the action `imported` and no person. Taking down, cancelling a schedule and discarding add an event without a copy. An ordinary save adds nothing, so a working text that is overwritten cannot be found again.

**What a copy holds.** `editorial.published_copy` takes the sixteen fields of `editorial.content_of` and, when there is one, the provenance that readers saw. The contributor and the other side of a pair are ids. Images are addresses, and those in the text are part of the body. The links to analyses, the claims of a draft and the revision are not in it. The fields are listed in `api-documentation.md` under "What a kept version holds".

**What to know about the copies**

- There is no number on a version. The order is the event's `id`.
- Changing the time of a scheduled article makes another copy of the same text. A scheduled version may never have been public.
- Older copies lack fields that were added later. `toArticleVersions` in `model.ts` fills them in as empty.
- The newest copy can differ from the published version, because a migration changed the format of published articles without an event (`20261221090000_drafts_as_analysis.sql:78-82`) and an administrator can do the same. The published version is the row in `public.articles`.

**Comparing and putting back** happen in the browser. `VersionsDialog.tsx` compares a kept version with what is in the form, saved or not. `versions.ts` marks differences by paragraph and then by word, and `restoredContent` decides what goes into the form. The editor then saves with `editorial_save`, which has the checks for address, label, length and conflict. No function in the database restores anything.

| Field or case | What putting back does |
|---|---|
| `slug`, `origin` | Kept as they are now |
| `format` | Kept on a perspective piece, whose oldest copies have the format `editorial` |
| `contributor_id`, `paired_article_id` | Left empty when the contributor or the article is gone or cannot be chosen |
| `language` | Comes back with the version, so it can change the article's language. A linked article cannot be saved with another language. |
| An external analysis, an archived article | Can be compared, not put back |
| Text that is in no kept version | The dialog asks first |

Whatever is not in `ArticleContent` is untouched when a version is put back.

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
- Since `20261222090000_party_attitudes.sql` the attitudes are rows in `editorial.party_attitudes`: one per version, only added, saved by an editor with `may_change_attitudes`. `draft_material` returns the newest with its version, and `draft_start` records that version in `draft_runs.attitudes_version`; the parameter has a default so that an older `write-draft` can still call it. The migration says that the list of parties and the scale are kept in step with `supabase/functions/_shared/partyAttitudes.ts`.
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

- Every article has one language, and two language versions are two articles with their own address. The reader's language decides which version is offered, but never changes an article or an address. `/articles/:slug` has no language in it, and `<html lang>` follows the interface while the article element carries its own.
- The two articles from one analysis share `analysis_id` in the private schema, where a unique index allows one article for each language (`20261218090000_analysis_review.sql:75-77`). The public provenance holds the same id. `findLanguageVersion` in `articleHandler.ts:451-457` uses it to find the other language each time an article is read, among published rows only. The link is therefore gone as soon as the other article is taken down, and nobody has to update anything. `built_on` also holds ids, but those do not join articles; a test says so.
- The two can be on different versions of the analysis, because each is moved by itself.
- The feed has the fields `sv` and `en` and nothing about original language or translation. Torgny cannot know which one came first, so the texts say "the same analysis in English" and never "translation" or "original" (`dictionaries.ts:96-98`).
- Coverage area is a column of its own, with no tie to language. `/sverige` is a scope by coverage area; `/eu` is a scope by section. A section page offers the coverage filter, so European coverage is reached through it.
- `editorial_prepare_analysis` and `draft_finish` give a new article the coverage area in `editorial.sources`, which can be empty, but no section. Publication requires a section only.

### Connecting Language Versions

Built in US-0103, live since 2026-12-22, in `20261226090000_article_translations.sql`. A link joins two of Torgny's own articles: one is the original, the other a translation with a mark for how it was made. External analyses keep their own way, by the shared id above, and cannot be in such a link.

**A note beside the text.** The link is one row in `editorial.article_translations`, not a field of either article. Saving, publishing, archiving and kept versions leave it alone, and a change to it reaches readers at once. An article is in one link at most.

| Event | What happens to the link |
|---|---|
| Save, publish changes, put back a version | Nothing. A trigger refuses to change the language of a linked article (lines 72-91), and the tool locks the field. |
| The text of either changes after the mark was set | The link holds a fingerprint of both working texts, so the tool warns, also before the change is published. The mark stays until an editor sets it again. |
| Unpublish, archive | The row stays. Readers no longer get the article that is gone; a translation keeps its mark. |
| Permanent delete of either | The row goes with it, through keys that cascade |
| Address of the other article | Looked up by id, so a changed address needs nothing |

**What readers get.** `public.article_translations(p_ids)` runs with the owner's rights and mentions only articles that are public right now (lines 273-298). Anybody may call it, and without ids it gives every public link.

- `get` answers `translation`, and `TranslationInfo` (`ArticleView.tsx:335-360`) shows the mark in the interface language and the link in the language it leads to. The preview in the tool shows the mark but not the link.
- Search makes two linked hits one, before counting and paging: the one in the reader's language, or without one the better match, or the original when they are equal (newest in `20261227090000`). The hit gets `other_language`, a link under the card. With a language filter only that language is a hit.
- `related` leaves out the article's own linked version (`articleHandler.ts`, `handleRelated`).
- The article page and the link preview write `hreflang` alternates for a linked pair. There is no `x-default` and no `og:locale:alternate`.

**What it does not do.** External analyses are joined in another way: search gives two hits for the two languages of one, and there are no alternates. Lists, the homepage, counts and related content treat both kinds alike since US-0104.

### What a Reader's Language Affects

Built in US-0104, live since 2026-12-23.

| Question | Today |
|---|---|
| Where the choice is | localStorage, `torgny.interfaceLanguage`, read once at start (`language.ts:65-74`). Not in the address or a cookie. Other open tabs do not follow. |
| Without a choice | English when the browser asks for English in any form, not for Swedish, and is no robot. Otherwise Swedish. The guess is not stored, so a stored value is always a choice. |
| How the server knows | `reader_language` in the request, on every action except `get` and `filters`. The hooks send it, and ask again when it is switched. |
| What it affects | Interface texts and dates, and which of two published versions stands in lists, homepage slots, counts, related content and search. An article without a version in the reader's language stays. |
| What goes before it | The filter `?language=` in a list, which shows every article in that language |
| Opening the other language's address | Shows exactly that article; the interface keeps its language. Nothing redirects. |
| Link previews of fixed pages | Always Swedish |

**In the database.** `language_versions` joins both kinds of versions: linked translations and the two languages of an analysis. `articles_for_reader` gives the published articles that match the filters, without those that also match in the reader's language; the caller sorts, counts and pages. `search_articles` has the reader's language as its last parameter. All three run with the caller's rights, so the read policy still applies.

**In the handler.** The other side of an opposing pair and related articles are changed one by one to the reader's version (`inReaderLanguage` in `articleHandler.ts`). Related articles that can be read in the reader's language come first. Without `reader_language` everything answers as before.

Homepage cards name an article's language when it is not the reader's. Lists page by offset and answer with a total, so the choice of version must be made before paging.

### Updates, Corrections and Contact Today

Corrections were built in US-0607, live since 2026-12-23, and the dates of updates and first publication in US-0108, live since 2026-12-25. Where each part stands in the code is in `code-structure.md` under "Where updates, corrections and contact are handled".

**What readers can see.** On the article's page, in the byline (`Dates` in `ArticleView.tsx:202-243`):

- the date of `published_at`
- "Först publicerad", when the article has been published again and the first date is another day
- "Uppdaterad", with the date of the latest published change
- "Rättad", with the date of the newest correction, a link to a section below the text with what was changed and why

An update and a correction from the same day, Swedish time, show only the correction. The box on an external analysis shows the source's own changed date. Cards, link previews and meta tags say nothing about changes, and no page has structured data with dates.

**Where the dates come from.** `public.article_dates` (`20261229090000_article_dates.sql`) works them out at each request and stores nothing: `first_published_at` when it is earlier than `published_at`, and `changed_at`, the time of the latest `changes_published` after `published_at`. `get` passes both on, and the tool's preview asks the same function.

**What happens to the dates**

| Step | `published_at` | `updated_at` | Event |
|---|---|---|---|
| First publication | now | the same | `published` |
| Scheduling | the chosen time | when it was scheduled, so earlier than `published_at` | `scheduled` |
| New time, or changed text, while scheduled | the new time, or as before | now | `scheduled` |
| Publishing changes, also when an earlier version was put back or an analysis was moved to a newer version | as before | now | `changes_published` |
| Unpublishing, archiving | null | now | `unpublished` or `unscheduled`, without a copy |
| Taking out of the archive | null still | as before | none |
| Publishing again | now, not the original | now | `published` |
| Saving, discarding | as before | as before | none, or `changes_discarded` |
| Correction, link between languages | as before | as before | none |

**Why `updated_at` is not a date for readers.** A trigger sets it on every update of the row: migrations that filled or changed columns, a new time, taking down and publishing again, a pair that is cut when the other side is deleted, and an update where only the sources or nothing at all differ. `20261220090000_analysis_languages.sql:116-130` turns the trigger off for that reason. The function must still send the field, because `toArticle` requires it.

**What says that readers got another text.** Only the event `changes_published`, which `editorial_publish` writes when the article was public. It has a time, a person and a copy, and exists for every such change since the tool came. Earlier changes are unknown: those articles have one event, `imported`, with the time of the import. An event does not say whether the change was small or material, and it is also written when only sources differ. Two copies in a row can be compared, but older ones lack later fields.

**The original date.** After publishing again it is left only in `editorial.articles.first_published_at`, which readers get through `article_dates`. For a scheduled article that field is empty until somebody next changes it in the tool (`lock_article`). Corrections belong to the article's id and stay, so a correction can then be older than the date shown as published.

**Corrections.** `editorial.article_corrections` holds what was changed and why, beside the article. Publishing one applies at once and changes neither the text, the date nor the place in lists; the corrected text is published by itself, before or after. A correction cannot be edited, only withdrawn with a note. Reports of errors are entered by an editor from e-mail and closed with an outcome. Neither says who reported.

**How editor data reaches readers.** There are two ways, since the content function has only the anon key:

| Way | Example | When it applies |
|---|---|---|
| A public function with the owner's rights, which checks by itself that the article is public | `article_translations`, `article_corrections`, `article_dates` | At once, without publishing |
| A column in `public.articles`, filled by `editorial.release` | `provenance` | At publication |

**Language versions.** Each is an article of its own with its own dates, events and corrections. The answer about the other version has only its address, headline and language, so nothing about its changes can be shown by mistake.

**What comes in from readers.** Messages from the form in the contact section of the About page, which the footer links to, are stored and sent; see "A Message From a Visitor". E-mail links, all to the one address in `contact.ts`, stand on every article, with its headline and address filled in; on the invitation to write, with a subject (US-0213); and, without a subject, in the privacy policy and the terms. How a reader gets to them is under "Finding contact information". A message about an error does not become a report in the tool by itself; an editor enters it. The same holds for a contributor who wants to change a published text.

**External analyses.** Their text cannot be changed in the tool, so an error in one can only be put right by a new version from the source. A correction can be published on one, since nothing checks the origin.

### A Message From a Visitor

Built in US-1013, live since 2026-12-30, in `20261230090000_contact_messages.sql` and `supabase/functions/contact/`.

| Part | How it works |
|---|---|
| Form | `ContactForm.tsx` in the contact section. It checks with `checkContact` from `_shared/contactMessage.ts`, the same code as the function. |
| Call | `contactResource.ts`, with a limit of 15 seconds. The result is `received`, `limit` or `failed`. |
| Against robots | A hidden field that only a robot fills in, and at least 3 seconds from when the form was shown. A request is at most 40 KB. No IP address, captcha or cookie. |
| Limits | 20 messages an hour and 50 in 24 hours, for everybody together, counted under an advisory lock (`contact_save`). The same message from the same address within 24 hours is saved once. |
| Order | Saved first, then answered, then sent with `EdgeRuntime.waitUntil`. A mail service that is down loses nothing. |
| Sending | `fetch` to Resend with 10 seconds, no redirects, and an `Idempotency-Key` made from the message's id. The mailbox and the sender are constants in `mailer.ts`, the Swedish text in `contactHandler.ts`. The key is the secret `RESEND_API_KEY`. |
| Trying again | The job `contact-retry`, 37 minutes past every hour, asks the function for `retry` when something is due, for three days |
| Telling a person | The action `status` says only whether a message has waited more than two hours. The monitor asks and opens an issue. |
| Deleting | The job `contact-delete`, at 02:23 UTC, after 12 months |

E-mail to contributors goes other ways, through `access` and `mail`, with `_shared/mailer.ts`. The Resend key and its daily limit are shared with Fulcrum (`supabase/README.md`).

**What holds for such a path**

- Database errors can quote content. The repositories therefore throw only `database error <code>` (`draftRepository.ts:9-14`, `feedRepository.ts:14-19`), and logs get ids and reasons. In the browser `articleResource.ts` logs the whole error object, which does not hold the request's body.
- The answer goes before the work is done, so the page says that the message is received, not that it is sent. For drafts, the tool learns the result by asking the database afterwards.
- If a function is ended between storing and sending, only the stored row tells. A contact message is therefore tried again when its last attempt began more than 50 minutes ago, and a draft attempt that is not finished in 8 minutes counts as failed when it is next read (`20261219090000:117-126`).
- The migrations, tests and handlers are in a public repository, so any rule against spam can be read there.

### How Claps Work

Built in US-0311, live since 2027-01-02. Read in the scan for US-1014: the browser's part in full, the function and the migration only in parts.

| Part | How it works |
|---|---|
| Icon | `ArticleClaps.tsx`, between the article and the save button (`ArticlePage.tsx:28-33`). The total is fetched first when the reader comes near it. Quick presses are gathered for one second into one call. |
| In the browser | `clapMemory.ts`: a random code for each article and the number of claps. When storage is blocked they are remembered while the page is open. |
| Call | `clapsResource.ts`, with `get`, `save` and `take_back`, 15 seconds. The client uses `keepalive`, so a call is finished after the reader has left (`supabaseClient.ts:32-38`). |
| Counting | The browser sends how many claps it has given in all, so a repeated call changes nothing |
| Limits | 50 for each code and article, and 1,000 in 24 hours for each address, counted under an advisory lock (`20270102090000_article_claps.sql:184-193`) |
| Address | A hash made with the secret `CLAP_ADDRESS_KEY`. The job `clap-addresses-delete` removes counts before they are 24 hours old. |
| Editors | Turn claps off and on with `editorial_set_claps`, in `ClapsSection.tsx` |
| Release and monitor | The release stops without the secret (`ci.yml:185-197`) or when the function is not ready (`:248-260`). The monitor asks for `status` (`monitor.yml:270-287`). |

### What a Visitor Can Make the Server Store

Two things: a message with the contact form, and claps. Anything similar meets these limits, from the scan for US-0311:

- **No visitor is recognised.** The contact form is limited for everybody together. Claps are limited by a code that the browser makes up, and by a hashed address. Another use of the address would need a new text in the privacy policy.
- **The same call again** is recognised by its content within 24 hours (`contact_save`), or changes nothing because it holds the whole number (`claps_save`).
- **The public key opens the database's own address too.** What is granted to `anon` can be called past any edge function. A function for an edge function only is granted to `service_role`, as `contact_*` and `claps_*`.
- **A number on `public.articles`** would be readable by all, move `updated_at` at every change through a trigger, and wait for the same row lock as an editor who publishes. Claps therefore have tables of their own.

### Page Views and Navigation

From the scan for US-1014 on 2027-01-02. Nothing measures visits today. This is what something that counts page views meets.

**Start.** `index.html:14-53` begins the first content request, `main.tsx:11-15` renders `App` in `StrictMode`, and `App.tsx:114-121` puts the routes in `LanguageProvider` and `BrowserRouter`. In development `StrictMode` runs effects twice.

**The border to the tool.** `/redaktion/*` is a route of its own outside `Layout` (`App.tsx:73-80`), and every public route is inside it. Code in `Layout` therefore never runs in the tool, for editors, contributors or links in e-mails. But moving between them does not always reload the page:

- "To the site" in the tool is a client-side link (`Frame.tsx:59-65`), and the browser's back and forward can lead from the site to the tool. No public page links to the tool.
- A script that was loaded on a public page is then still alive in the tool, with what it listens to. Leaving `Layout` must turn it off, or the page must be reloaded.
- A password link is `/redaktion/losenord#kod=<code>` (`accessMail.ts:8`). The tool takes the code out of the address when it has been loaded (`EditorialApp.tsx:65-72`), which is after the page has started.
- React Router and `previewFor` ignore the case of addresses and a slash at the end. A check of the address would have to do the same. The route does it by itself.

**A new page.** `useScrollToNewPage.ts:19-42`, called in `Layout.tsx:10`, is the one place that follows navigation. A new page is a new `pathname`. Filters, search words and `#kontakt` change the address but not the page. There are no redirects on the public site. It remembers the last path in a ref, which also makes the second run in `StrictMode` harmless.

**When the title is right.** `useDocumentMeta.ts:112-139` sets it in an effect and puts the old one back when the page is left.

| Page | Title when the address changes |
|---|---|
| Home, sections, search, reading list, about, invitation, editorial line, not found | Right: a page's effects run before those of `Layout` |
| `/articles/:slug`, `/skribenter/:slug` | The old one or "Torgny". The right one comes when the content is loaded (`ArticlePage.tsx:15-25, 44-50`, `ContributorPage.tsx:16-21, 77-83`) |
| `/integritetspolicy`, `/skribentvillkor` | The same, until the page's code is loaded |
| An article or contributor that could not be loaded | Never set (`ArticlePage.tsx:52-71`, `ContributorPage.tsx:84-100`) |

- The title is no sign of a new page: it also changes with the interface language.
- The first page's title comes from the server and is written differently. It has the origin before an article's headline, and is always Swedish on fixed pages (`linkPreview.ts:88-93, 115-129, 205-211`).
- `useDocumentMeta` is also used by the tool, so a counter inside it would count the tool.

**What is in the address.** `/sok?q=` holds the search words (`SearchPage.tsx:117, 125-130`), and the filters stand in the query (`useArticleFilters.ts:42-66`). Every public page but not found gives `useDocumentMeta` a canonical address without query and hash. `document.referrer` is the whole earlier address when the visitor comes from Torgny itself by a full load, so it can hold search words too. An unknown address shows `NotFoundPage`, with whatever the visitor wrote in it.

**Headers.** The only content security policy is `frame-ancestors 'none'`, in `netlify.toml:47-51` and again in `edge.ts:12-15`, so nothing stops a script from Google and nothing must be opened. A stricter policy would need `googletagmanager.com` and `google-analytics.com` in both places, and would have to allow the script in `index.html`. `Referrer-Policy: no-referrer` holds for the tool only (`netlify.toml:55-65`).

### What an Article Page Costs, and What Is Cached

| Step | Calls `get` | Cached |
|---|---|---|
| Link preview at Netlify, before the page is sent | Yes, at most 1.5 seconds (`linkPreview.ts:171-203`) | No (`edge.ts:60-61`) |
| The early request in `index.html`, or else `useArticle` | Yes, once | No; the early answer is used once, within 30 seconds |
| Related content, within 600 px of the end | No, `related` | No |

Opening an article therefore calls `get` twice, each with six queries at once and a count (`articleHandler.ts:500-514`). One that fails takes the whole article with it. The function sends no cache header, and no page asks again by itself, so a number in the answer is right when the page opens and then stands still. Related content shows the other way: a request of its own, which takes no space until it is ready and is left out without a word when it fails.

### Texts That Need a Release

From the scan for US-1007 on 2026-12-29. No text on a fixed page can be changed without a release. The contact address, the About page, the invitation, the privacy policy, the terms and the editorial line are all code, as are the words of every e-mail, and no table or tool page holds page text. The guidebook and the films are files, and are also made again by hand. What editors can change is articles, contributors, corrections and the attitudes to the parties.

The nearest pattern for a value that an authorised editor changes in the tool is the attitudes (US-0713):

- a table where every save is a new row with a version, a person and a time (`20261222090000_party_attitudes.sql:69-78`)
- a right of its own in `editorial.editors`, given by an administrator in the SQL editor (`:84-119`)
- one function to read and one to save, which refuses when somebody else has saved
- one page in the tool, `AttitudesPage.tsx`

It lacks one thing: readers never get the attitudes. To reach readers, a value also needs a public function with the owner's rights, as `article_dates` has, and an action in the `articles` function, or a public table with a read policy, as `public.contributors` has.

What that would cost: today the text pages fetch nothing and work when Supabase does not, and tests hold them to it. Contact details from the database would need a fallback in the code. The link preview and the deploy's check for a placeholder address read the code too, and would not see a value in the database.

### Access Model

| Layer | What it does today |
|---|---|
| Public pages | Always send the public anon key (`src/resources/supabaseClient.ts`) |
| Function `articles` | Uses the anon key and ignores who is calling (`articles/index.ts`) |
| Link preview at Netlify | Calls `articles` with the same anon key. Anything but an article in the answer gives the general preview, without a canonical address. The call is pinned to the region `eu-central-1`, near the database, without failover (`linkPreview.ts:24-30`). |
| `public.language_versions`, `articles_for_reader`, `search_articles` | Run with the caller's rights, so the read policy applies. Open to `anon` and `authenticated`. |
| `public.article_translations` | Runs with the owner's rights and may be called by anybody. Its own check that both articles are public is the only guard. |
| `public.article_corrections` | The same. It gives only corrections that are not withdrawn, of an article that is public right now, and never anything about reports. |
| `public.article_dates` | The same. It gives two times of an article that is public right now, and never who changed it. |
| Function `feed` | The platform's key check is off. The function itself checks the source's signature, or the key of the hourly read. It uses the service role key. |
| Functions `write-draft`, `commons-images` | The platform's key check is off. The function itself checks the editor's sign-in, and the database that the person is an editor right now. Service role key, and the key to Anthropic. |
| Function `contact` | The platform's key check is off. Anybody may send, ask for a retry or ask for the status; the checks and limits are above. Service role key and the key to Resend. |
| Function `claps` | The same. Anybody may read a total, save claps and take back those of a code that they know. The limits are above. Service role key and the key for the hash. |
| Function `access` | The same. Inviting needs an editor's sign-in. Opening and using a link needs its code. Anybody may ask for a new password, for the status and for the cleaning, which do only what is due. |
| Function `mail` | The same. Anybody may ask it to send what already waits; the database has the limits. |
| Function `pictures` | The same. Gives a file only when the database says that its text is public right now. |
| Public tables | Row level security on `articles`, `contributors` and `ads`. Select policies are the same for `anon` and `authenticated`, and the grant covers every column. Contributors only from their `visible_from`. No write policy exists. |
| Schema `editorial` | Not exposed by the API. No role has rights on its tables, not even `service_role`, and row level security is on without policies. Four of its functions can be run by a signed-in person, for the storage rules: `is_editor`, `may_remove_image`, `may_open_picture` and `may_add_picture`. |
| Database functions `editorial_*` | Run with the owner's rights. Only `authenticated` may call them, and each checks the caller against `editorial.editors` and `auth.users` at every request. |
| Database functions `contributor_*`, `tool_me` | The same, against `editorial.contributors`: a person with access and accepted terms, and only for own texts. `tool_me` says who the person is: editor, contributor or nobody. |
| Triggers on a contributor's article | `refuse_contributor_change` stands under every function: whose the text is and its origin never change, the public row can be written only while editors hold the article, and its byline must be the working version's |
| Kept versions | `editorial_versions` gives them to editors, without the sources that readers saw |
| Rights within the tool | Two, both columns on `editorial.editors`, given and taken in the SQL editor: `may_change_attitudes` with `editorial.allow_attitudes`, and `is_admin` with `editorial.allow_admin`. A function that needs one answers `not_allowed` to an editor without it, rather than refusing the call, so the tool does not say "no access". `remove_editor` clears both. |
| Database functions `feed_*`, `draft_*`, `contact_*`, `claps_*`, `access_*`, `mail_*`, `commons_caller`, `image_help_*` and those for `pictures` | Run with the owner's rights. Only `service_role` may call them. Those behind an editor's request also check that the person is an editor. |
| Bucket `images` | Anyone can open an image by its address. Only editors can add one. Only an administrator can delete one, and only a file that a permanent delete has listed. Nobody can list or replace through the API. |
| Bucket `contributor-pictures` | Private. Its writer can always open a file, and add one while the text can be changed. Editors can open those of texts that they hold. |

There are two kinds of people in the tool, editors with two extra rights, and contributors. Any other account sees a page without access. A removed person is refused at the next request, although the token is valid for up to an hour. A release stops if public sign-up is open. The tool learns about an editor's extra right only from the answer of the page that needs it (`may_change` in `editorial_attitudes`, and a field in `editorial_get` for deleting).

### Accounts Today

From the focused scans of 2026-12-25 and 2026-12-30, corrected for contributors on 2027-01-01. Readers have no accounts; they can save articles, but only in their own browser (`src/lib/readingList.ts`).

**Sign-in.** E-mail and password only (`signInWithPassword`). The session is kept in localStorage as `torgny.editorial`, so one browser holds one signed-in person. `detectSessionInUrl: false` (`editorialClient.ts:30`) means that a link from Supabase's own messages, or an answer from an outside provider, is not picked up. Torgny's own links for invitation and password are described above. When the session ends while somebody is writing, the sign-in form is laid over the page, and the text stays.

**How an account is made.** An editor's: an administrator adds the person in the Supabase dashboard with a password and a confirmed address, and then runs `select editorial.add_editor(email, name)` in the SQL editor. A contributor's: the function `access`, when the person chooses a password with the link. There is no registration.

**A forgotten password.** "Glömt lösenordet?" sends a link to anybody who has access to the tool, editor or contributor, whose address is confirmed.

**Who a person is.** An account is a row in `auth.users`. An editor is also a row in `editorial.editors`, whose `user_id` has no key to it, and a contributor one in `editorial.contributors`. There is no table for readers or their settings.

**A signed-in person who is neither** can exist: somebody removed, a Fulcrum account, or an account made by hand. This is what `authenticated` gives such a person:

| Surface | Answer |
|---|---|
| Public tables and functions | The same as for `anon` |
| `tool_me` | Nobody. The tool then shows "no access". |
| `editorial_*`, `contributor_*` | Refused with 42501 |
| `editorial.is_editor` and the other three for the storage | May be run, and answer no. The API does not expose the schema. |
| Files in the buckets | Cannot be added, listed or removed; each policy asks one of those functions |
| `write-draft`, `commons-images` | 401 without a valid sign-in, 403 for a person who is not an editor |
| `articles` | Does not look at who is calling |

No policy, grant or function of Torgny's treats `authenticated` alone as trusted. Fulcrum shares the database and Supabase Auth, so an account made for Torgny is also `authenticated` there. Its rules are not in this repository.

**What closed sign-up protects.** `editorial.add_editor` finds a person by e-mail address and refuses only an address that is not confirmed (`20261216090000_editor_tool.sql:142-168`). If sign-up were open and confirmation off, a stranger could register an editor's address first and keep the password. Therefore the deploy stops when sign-up is open, and `supabase/README.md` tells the administrator to delete an account that is already there. With readers' accounts, both rules would have to change. Whether the hosted project requires confirmation cannot be seen here; the local setting is off.

**What the platform shares.** One Auth for the whole project, so closed sign-up, the length of passwords, the sender and the allowed redirect addresses are common with Fulcrum. This is platform knowledge; what the live project has must be looked up there.

### What a Reference to an Article Meets

There is no id for an article across languages. `public.articles.id` names one language version, and it is the same as in `editorial.articles`. What joins two versions is in "Connecting Language Versions". An editor can make, change or remove a link at any time, so two versions can become one article, and one can become two, after somebody has referred to them.

| Event | The row in `public.articles` | What a reader can find out from the id |
|---|---|---|
| Unpublished or archived | Stays as a draft without a date | Nothing. It cannot be told from an unknown id. |
| Published again | Same id and address, new date | Visible again |
| Deleted permanently | Gone, with the link to the other language | Nothing. The headline and address are left only in private tables. |

- An ordinary foreign key to `public.articles` would stop `editorial_delete`, which deletes the row and clears only the tables it names. With `on delete cascade` the reference disappears without a word.
- `article_translations` and `language_versions` start only from articles that are public. From a version that has been taken down, neither leads to the other language, even when that one is public.
- The content API has no action that takes a list of ids. Since US-0106 the action `saved` takes a list of addresses.

### Archive and Delete

Built in US-0612, in `20261223090000_article_archive.sql`; `editorial_delete` and `editorial_archive` have since been replaced for contributors' texts.

**Archived is a mark, not a state.** `editorial.articles.archived_at` holds when it happened. The computed state stays `draft`, because archiving takes the public row down the way `editorial_unpublish` does. An older open tool therefore keeps working and ignores the new field `archived`.

**No changes while archived.** The trigger function `editorial.refuse_archived_change` guards the three tables that every writing function goes through: the working version, the public row and new links to analyses. It raises 22023, except when `archived_at` itself is cleared or a pair is cut. No writing function has to check by itself. An article that its contributor holds cannot be archived, and a contributor who saves or submits a text takes it out of the archive.

**Delete.** `editorial_delete` is for an administrator and only for an archived article, or a contributor's text that the writer can no longer delete. In one transaction it removes the article's rows and every kept version, keeps the address in `editorial.deleted_slugs`, and lists the images that nothing else uses in `editorial.image_deletions`. The search for other uses includes the text of every other article and its kept versions, so an image that two language versions share stays. A link to a translation is not named there; its keys cascade. Reports and corrections are not named either: they have no key to the article and are kept, with the headline and address from `article_removals`. The tool then removes the files through the Storage API, which a policy allows for listed files only, and `pictures` removes what is left at night. A draft run keeps its cost and loses its claims.

**Record.** `editorial.article_removals` holds who, when and why for every archive, restore and delete, with no key to the article, so it stays after a delete. It is apart from `article_events`, which is about publication and goes with the article.

**Hiding from readers.** Everything readers reach goes through rows of `public.articles` with `status = 'published'` and `published_at <= now()`: the read policy, and again in every query of the `articles` function, in `search_articles` and in `article_filter_options`. Related content, the opposing side, the other language, contributor counts, the homepage, lists, search, filters and link previews all come from those queries. There is no RSS feed and no sitemap.

### Key Design Decisions

| Decision | Consequence |
|---|---|
| Only `src/resources/` may import Supabase, enforced by ESLint and `src/architecture.test.ts` | The backend can change behind one folder |
| Public pages use `functions-js`; only the tool uses the full `supabase-js` | Readers never load code for sign-in or storage. A test checks this. |
| The tool is loaded on demand, with its own texts and styles | Readers do not pay for it, and it can fail while the site works. The monitor checks it separately. |
| The handlers have no Deno or Supabase imports | They are unit tested in Node. The article handler is also reused by both stubs, so tests follow the real contract. |
| The `articles` function uses the public anon key, and row level security filters published rows; queries filter again | A mistake in a query does not expose drafts |
| The tool calls database functions directly, not an edge function | Each save or publication is one transaction, and the rules are in one place |
| Working versions and received analyses live in a private schema, apart from what readers see | Neither can leak through the API. Changes to a published article wait until they are published. |
| A contributor's text has two copies, one for each side | An editor cannot read a draft before it is submitted, and a writer cannot change what an editor is deciding about. What changes hands is written in each step. |
| A contributor's text is held by one side at a time | No two people can write over each other. |
| A change to a published text is a row beside it | The text stays open to the editors while the writer works, and a change started from an older text is noticed by its fingerprint. See "A Contributor's Text After Publication". |
| Editors and contributors have functions with different names | The access tests cover each kind, and neither can be called by the other |
| A link's code stands after `#`, and only its fingerprint is stored | No log or database gives a working link |
| E-mails about texts are queued by the database in the same transaction as the decision | A decision is never lost or told wrongly because the mail service is down |
| Contributors' pictures go through a function on the site's own address | A picture is public only while its text is, and every first request costs a call |
| A scheduled article is a published row with a future date | Nothing has to run at that moment; the read policy shows it when the time comes |
| Unpublishing sets the public row back to draft, and keeps it | The address answers 404, the working version is untouched, and publishing again gives the same address |
| Every save carries the revision it started from | Nobody overwrites somebody else's text |
| A copy is kept at publication, as one JSON value in the event | One row says who, when and what. A new field needs no change of the table, but older copies lack it. |
| An earlier version is put back in the form, not in the database | The ordinary save checks it, and the editor sees it before anything is stored |
| The other language is looked up when an article is read, not stored on the page | A version that is taken down is never linked to |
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
| Archived is a mark that a trigger guards, not a new state | No writing function can forget the check, and an older open tool can still read the list |
| Everything that goes into a prompt is settled before the attempt is recorded | Cost, version and text belong together |
| The budget is checked against the highest possible cost, under a lock | Two drafts at once cannot go over it together |
| Mappers reject unknown values, except an unknown format on the public site, which is left out | Bad data is never shown, but one bad row can still fail the whole response |
| Search and filter options are database functions that run with the caller's rights | Read policies also apply there |
| The search text is a generated column | It is always up to date, but every role that saves articles must be allowed to run `search_words` |
| Related content loads only near the end of an article | The first view stays light |
| Database changes are additive first and removed later | The old site keeps working during a deploy. The removal step for `author_name` is still to be done. |
| Homepage slots are chosen by newest item per format, external analyses left out of the lead; the ad is the newest one that is active | No manual curation exists. Publishing or unpublishing changes the homepage at once. |
| Images are styled in the browser | Ordinary photos can be used; every visit repeats the work |
| Records are only added, and foreign keys do not cascade, except those of `article_translations`, `text_changes` and `change_records` | A delete must name each table it clears |
| A link between languages stands beside the articles, not in them | It applies at once, and no version, save or publication can change it by accident |
| A correction stands beside the article, without a key to it | It reaches readers without publishing the text, no save or earlier version can change it, and it outlives a permanent delete. Nothing ties it to the publication that changed the text. |
| The reading list and the language are kept in the reader's browser only | Torgny holds nothing about a reader, but a list cannot follow the reader to another device |
| Claps are sent as a whole number under a code for each article | A call can be repeated, and two articles cannot be tied to one reader, but a reader who clears the browser can clap again |
| A contact message is saved before it is sent | A mail service that is down loses nothing, but Torgny then holds personal data, with a job that deletes it after 12 months. The link on articles is still an e-mail link. |
| The limits on the contact form are common to everybody | No IP address is needed, but one person can use up the hour for all |
| The company's details and the address are constants in `contact.ts` | The contact section, the policy and the terms cannot come apart, but a change there also changes their published text |
| The guidebook and the films are finished files on Torgny's own site | No other company gets readers' data, and CI needs no tools for them, but they are made again by hand when the tool changes |

### Improvement Opportunities

- An article has no id that is common to its language versions, which anything that refers to an article over time would need (US-0106). Claps add up linked versions when they are read.
- Nothing but claps lets the server limit one visitor without limiting all. See "What a Visitor Can Make the Server Store".
- Nobody at Torgny can see how many read it. See "Page Views and Navigation".
- Readers have no accounts, and closed sign-up is part of what protects an editor's access. See "Accounts Today".
- Addresses do not carry the interface language.
- Two mechanisms join language versions: a link for own articles, a shared id for external analyses. Search and alternates know only the first.
- Drafts have no history: only published versions are kept. What a contributor submitted and what an editor made of it cannot be compared afterwards.
- A link that an editor makes between an article and an analysis does not say which version the article was written from, and a new version is not pointed out. Perspective pieces have both. US-0707 needs them for the rest.
- Formats and sections are defined separately in two tables, the function and the site. Tests check that they agree.
- Ads can only be entered directly in the database.
- Secrets for functions are set by hand, and there is no staging environment to try a new source or service in.
- Nothing decides how long personal data about editors is kept, and no test guards what the privacy policy says about storage and requests, except that search words are not logged.
- The same step has different words in the tool, the e-mails, the terms and the policy. See `business-overview.md`.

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
    F->>D: Contributor, article count, opposing view, other language, corrections and dates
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
  else Unknown, draft, scheduled or archived
    D-->>F: Nothing
    F-->>S: 404
    S-->>P: not_found
    P-->>R: Not-found page
  end
```

Text fallback: the reader opens an article address. The page asks the resource layer, which posts a `get` request. If the slug belongs to a published article, the function also fetches its contributor, the contributor's article count, any opposing view and the other language, by the link for an own article and by the shared id for an external analysis, its corrections, and when it was first published and last updated. The page shows the validated article with its sources. An external analysis has no contributor. When the reader nears the end, a second request fetches related articles and contributors; if it fails, nothing is shown. If the slug is unknown, a draft, scheduled or archived, the function answers 404 and the reader sees the not-found page. The cases cannot be told apart.

### Signing in

```mermaid
sequenceDiagram
  participant P as Person
  participant T as Tool
  participant A as Supabase Auth
  participant D as Postgres
  P->>T: E-mail and password at /redaktion
  T->>A: signInWithPassword
  alt Wrong address or password
    A-->>T: Refused
    T-->>P: The same message for both
  else Correct
    A-->>T: Session, kept on the device
    T->>D: tool_me
    alt Editor right now
      D-->>T: Editor, with name
      T-->>P: The editors' pages
    else Contributor with access
      D-->>T: Contributor, with name, byline and terms to accept
      opt Terms not accepted
        T-->>P: The terms
        P->>T: Accept
        T->>D: contributor_accept_terms
      end
      T-->>P: The contributor's pages
    else Any other account
      D-->>T: Nobody
      T-->>P: No access, with sign-out
    end
  end
```

Text fallback: a person enters an e-mail address and a password at `/redaktion`. Supabase Auth refuses a wrong address and a wrong password alike, and the tool says the same for both. When they are correct, the session is kept on the device and the tool asks the database who this is. An editor gets the editors' pages. A contributor first accepts the terms if any are waiting, and then gets the contributor's pages. Any other account gets a page that says there is no access, and can sign out. Readers have no sign-in of their own.

### Inviting a contributor

```mermaid
sequenceDiagram
  participant E as Editor
  participant T as Tool
  participant X as Access function
  participant D as Database
  participant R as Resend
  participant W as Writer
  E->>T: Name, address, language, perhaps a profile
  T->>X: invite, with the editor's sign-in
  X->>D: access_invite
  alt Refused, known already, or limit reached
    D-->>X: Why
    X-->>T: The reason
  else Send
    X->>R: The invitation
    X->>D: access_sent
    X-->>T: sent or not_sent
    R->>W: Link, 7 days
    W->>T: Opens /redaktion/losenord#kod
    T->>X: open, with the code
    X-->>T: Valid or invalid
    W->>T: Chooses a password
    T->>X: use, with code and password
    X->>D: access_reserve, then access_finish
    Note over X: The account is made in Supabase Auth in between
    X-->>T: done, with the address
    T->>T: Signs in
  end
```

Text fallback: an editor fills in the form, and the tool calls the access function with the editor's sign-in. The database refuses, says that the person is known already or that the limit is reached, or lets the invitation go. Resend sends it with a link that holds for seven days. The writer opens the link, the page checks the code with the function, and the writer chooses a password. The function reserves the link, makes the account in Supabase Auth, finishes the link and answers with the address, and the page signs the writer in. The terms come next, as under "Signing in". A person whose address already has another account gets an e-mail without a code, and signs in with the password they have.

### How a contributor's text is published

```mermaid
sequenceDiagram
  participant W as Writer
  participant T as Tool
  participant D as Database
  participant M as Mail function
  participant E as Editor
  W->>T: Writes, adds pictures, saves
  T->>D: contributor_save
  W->>T: Submits
  T->>D: contributor_submit
  D->>M: An e-mail waits, to Torgny's mailbox
  E->>T: Opens Inkommet, reads, perhaps changes
  T->>D: editorial_waiting, editorial_get, editorial_save
  alt Publishes or sets a time
    T->>D: editorial_publish
    D->>M: An e-mail to the writer
  else Returns with a comment
    T->>D: editorial_return
    D->>M: An e-mail to the writer
    W->>T: Reads the comment, changes, submits again
  else Declines with a comment
    T->>D: editorial_decline
    D->>M: An e-mail to the writer
  else The writer takes it back first
    T->>D: contributor_take_back
  end
```

Text fallback: the writer writes, adds pictures and saves, and submits when the text is ready. The database puts an e-mail to Torgny's mailbox in the queue and asks the mail function to send it. An editor finds the text in "Inkommet", reads it and may change it. Publishing it, or setting a time, returning it with a comment or declining it with one each puts an e-mail to the writer in the queue. A returned text can be changed and submitted again. Until an editor has decided, the writer can take the text back. The first publication also makes the writer's profile visible.

### How a contributor's published text is changed

```mermaid
sequenceDiagram
  participant W as Writer
  participant D as Database
  participant E as Editor
  participant P as public.articles
  W->>D: contributor_save_change
  W->>D: contributor_submit_change, with an explanation
  Note over D,P: Readers still see the old text
  D-->>E: E-mail to Torgny, and the change in the inbox
  E->>D: editorial_change, and perhaps editorial_save_change
  alt Published
    E->>D: editorial_publish_change, with or without a correction
    D->>P: The new text, same address and date
    D->>D: Copy kept, correction written, change removed
    D-->>W: E-mail
  else Sent back
    E->>D: editorial_return_change, with a comment
    D-->>W: E-mail
  end
```

Text fallback: the writer saves a change to the published text and submits it with an explanation. Readers still see the old text. Torgny's mailbox gets an e-mail, and an editor looks at the change beside the published text and may adjust it. If the editor publishes it, the public text is replaced in one step with the same address and publication date, a full copy is kept, a correction to readers is written if the editor says that one is needed, and the writer gets an e-mail. If the editor sends it back, the writer gets the comment by e-mail and can go on with the change. Until an editor has decided, the writer can take it back. An editor can still change the article directly, as before; the writer then gets no e-mail.

### Sending a message with the contact form

```mermaid
sequenceDiagram
  participant V as Visitor
  participant F as Contact form
  participant C as Contact function
  participant D as Database
  participant R as Resend
  V->>F: Reason and message, perhaps name and e-mail
  F->>C: send, with the hidden field and the time spent
  alt Looks like a robot, or a wrong field
    C-->>F: 400
    F-->>V: It failed, with the address to write to
  else Accepted
    C->>D: contact_save
    alt Limit reached
      D-->>C: limit
      C-->>F: limit
    else Saved, or already saved
      D-->>C: The message
      C-->>F: received
      F-->>V: Thank you
      C->>R: E-mail to the mailbox
      C->>D: contact_result, sent or a code
    end
  end
  Note over C,D: Every hour contact-retry asks for what was not sent
```

Text fallback: a visitor chooses a reason and writes a message, perhaps with name and e-mail address. The form calls the contact function with the hidden field and the time spent. If it looks like a robot or a field is wrong, the function answers 400 and the form shows the address to write to. Otherwise the database saves the message, unless the limit is reached or the same message is already saved. The visitor gets the answer, and the function then sends the e-mail with Resend and records that it was sent, or a code for why not. Every hour a job asks the function to try again with what was not sent, for three days.

### A shared link

```mermaid
sequenceDiagram
  participant C as Link preview service
  participant N as Netlify edge function
  participant F as Articles function
  C->>N: GET /articles/slug
  opt Asked for a part with Range
    N->>N: Remove the header
  end
  N->>N: Get index.html, whole
  alt Not a page, or not status 200
    N-->>C: The answer as it is, without a preview
  else Whole page, status 200
    N->>F: POST action get, with the anon key
    alt Published
      F-->>N: Article
      N-->>C: Page with title, text, image and canonical address
    else Unknown, unpublished, or no answer in 1.5 s
      F-->>N: 404 or nothing
      N-->>C: Page with the general preview, no canonical address
    end
  end
```

Text fallback: a service that builds a preview asks for an article address. If it asks for a part of the page with the header `Range`, as Facebook does, the edge function removes the header, so that the whole page is fetched and sent (US-0002, live since 2026-12-29). Netlify serves `index.html` with status 200, and the edge function asks the articles function for the article with the public key. If it is published, the page gets its title, description, image and canonical address, and the address in each language when it has a linked version. Otherwise, or if no answer comes within 1.5 seconds, the page gets the general preview of the site without a canonical address, so it says nothing about the address. An answer that is not a page with status 200 is sent on as it is. Answers are not cached, so an unpublished article loses its preview at once.

**Which requests get a preview** (scan for US-0002, 2026-12-29, updated after the fix)

| Request to a public page | Today |
|---|---|
| GET | Status 200, with the preview |
| GET with `Range` | Status 200 and the whole page, with the preview (`edge.ts:17-31`). The smoke test and the monitor ask this way. |
| GET with `If-None-Match` or `If-Modified-Since` | Should be a whole page with the preview. [Netlify's documentation](https://docs.netlify.com/build/edge-functions/api/) says that `context.next()` leaves conditions out unless `sendConditionalRequest` is set. Not tried live. |
| HEAD | The function is declared for GET only. No body, so nothing is missing. |

What a change here has to respect:

- A 206 cannot be given the preview as it is: its body may be a part of the file, and `Content-Range` describes the file without the preview. The whole page must be fetched and sent with status 200, as today.
- `context.next(request)` is documented, with a changed body as the example. That a removed header reaches the file server is not documented; the live checks are what show that it does.
- `/assets/*`, `/images/*`, `/bilder/*`, `/guide/*`, `/.netlify/*` and `/torgny-wordmark.svg` never pass the function and can be fetched in parts whatever it does.
- An error while a new request is made must not cost the reader the page. `onError: 'bypass'` covers it, but then without a preview.
- The function sees the reader's request, but passes on only an article's or contributor's address, and logs only the kind of error.

### Finding contact information

```mermaid
flowchart LR
  Footer[Footer on every public page] -->|Kontakt| About[About page, section kontakt]
  Footer -->|Integritetspolicy| Policy[Privacy policy]
  Footer -->|Om Torgny| AboutTop[About page, top]
  Menu[Menu] -->|Om Torgny| AboutTop
  Menu -->|Integritetspolicy| Policy
  AboutTop -->|further down| About
  AboutTop -->|Skriv för Torgny| Invite[Invitation to write]
  Nav[Header and menu, Skribenter] --> Invite
  Invite -->|beside the address| Policy
  Invite -->|villkoren| Terms[Terms for contributors]
  Article[Article] --> Report[Link for reporting an error]
  Policy --> Company[Company, organisation number, address]
  About -->|company| Company
  About -->|Skriv en artikel| Invite
  About -->|integritetspolicy| Policy
  About -->|contact form, saved and sent with Resend| Mail[One mailbox]
  Invite -->|subject filled in| Mail
  Report -->|subject, headline and address filled in| Mail
  Policy -->|empty e-mail| Mail
  ToolFooter[Footer of the contributor's pages] --> Terms
  ToolFooter --> Policy
  ToolFooter --> About
  ToolFooter -->|Guide för skribenter, new tab| Invite
```

Text fallback: the footer on every public page links to the contact section of the About page, to the top of that page and to the privacy policy. The menu links to the About page and the privacy policy but has no entry for contact. "Skribenter" in the header and menu, and a link on the About page, lead to the invitation to write, which also links to the privacy policy and, since US-0214, to the terms for contributors. Every article has a link for reporting an error. The invitation, the article's link and the privacy policy open the reader's own mail program with the same address. The invitation fills in a subject, and the article's link a subject, headline and address. The contact section has a form instead, which ends in the same mailbox, and shows the address. It and the privacy policy both say which company is behind Torgny, from one constant. The contact section also links to the invitation, and the form to the policy. In the tool, the contributor's pages have a footer with the terms, the policy, contact and the guide on the invitation page, which opens in a new tab; the invitation e-mail also links to the terms and the invitation page.

The footer's link carries the section in the address, `/om-torgny#kontakt`. `useScrollToNewPage` scrolls to the section and gives it focus, also when the link is followed on the page itself or opened from outside.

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

Text fallback: opening a section loads the values its filters can offer, and the first nine articles with the total. The page gets the values through its own hook, `useFilterOptions`. "Show more" loads the next nine, adds them and moves focus to the first new card. Choosing a format, coverage area, topic or language changes the address and starts the list again from the beginning. The search page works the same way, with the search text as one more condition and a separate request for matching contributors. Two linked language versions that both match are one hit there, but two articles in a section.

### Publishing an article

```mermaid
sequenceDiagram
  participant E as Editor
  participant T as Tool
  participant F as Database functions
  participant W as Schema editorial
  participant P as public.articles
  E->>T: Write and save
  T->>F: editorial_save with the revision
  F->>W: Is this an editor right now
  F->>W: Store the working version
  F-->>T: Saved, or conflict, or problems
  E->>T: Publish
  T->>F: editorial_publish with the revision
  F->>W: Check, and keep a copy of the version
  F->>P: Copy the text, the sources and the date
  F-->>T: Done, with the new state
```

Text fallback: saving stores a working version in the private schema, unless somebody else has saved meanwhile. Publishing checks the article, keeps a copy of the version and writes the text, the sources and the date to the table that readers see. Linked analyses are copied as sources but are not part of the check. Every function repeats the check that the caller is an editor. If the session ends, the tool keeps the text and asks for a new sign-in.

### Where the texts of an article are

```mermaid
flowchart LR
  Form[Form in the tool] -->|save, no copy kept| Working[Working version]
  Working -->|publish, schedule or update| Public[Published version]
  Working -->|the same step keeps a copy| Kept[(Kept versions)]
  Public -->|discard changes| Working
  Kept -->|compare and put back, unsaved| Form
  Kept -->|permanent delete| Gone[Removed]
  Own[Contributor's copy] -->|submit| Working
  Working -->|return, decline, take back| Own
  Public -->|publish, update, take down| Own
```

Text fallback: an editor saves the form to the working version, and no copy of what it replaces is kept. Publishing, scheduling or updating writes the working version to the published one and keeps a copy in the same step. Discarding changes goes the other way, from the published version to the working one. An editor can compare a kept version with the form and put it back there, where it is unsaved until the editor saves. A permanent delete removes the kept versions. A contributor's own copy is written to the working version when the text is submitted. It gets the working text when an editor returns or declines the text or the writer takes it back, and the published text when the text is published, updated or taken down.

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

Text fallback: the editor chooses to unpublish and confirms in a dialog. The function locks the working version and compares the revision the editor had. If somebody saved in between, it answers with a conflict. If the article is already a draft, it answers that the state has changed. Otherwise it sets the public row to draft without a date, records who took it down and raises the revision. The working version and its text are untouched, and the address now answers 404. Corrections are hidden with the article and shown again if it is published again. Archiving takes the public row down in the same way. A contributor's text also becomes the writer's draft again, changes that were not published are dropped, and the writer gets an e-mail.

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
  Draft -->|archive| Archived[Archived]
  Scheduled -->|archive| Archived
  Published -->|archive| Archived
  Changes -->|archive| Archived
  Archived -->|restore| Draft
  Archived -->|delete, administrator only| Deleted[Deleted]
```

Text fallback: the first save makes a draft, which only editors see. A draft can be published now or scheduled, except that an external analysis cannot be scheduled. A scheduled article becomes public by itself, or goes back to draft if it is cancelled. Saved changes to a published article wait until they are published or discarded. Unpublishing turns the article back into a draft, and its address answers 404. Publishing it again gives it a new date and the same address. An article in any state can be archived, which also takes it down. It then comes back as a draft, or an administrator deletes it for good. A contributor's text has more steps before this, in the table under "Contributors and Their Texts".

### Opening a page and moving on

```mermaid
sequenceDiagram
  participant R as Reader
  participant L as Layout
  participant P as Page
  participant M as useDocumentMeta
  R->>L: Open a public address
  L->>P: Show the page for the route
  alt Text page or list
    P->>M: Title and canonical address at once
  else Article or contributor
    P->>P: Load the content
    P->>M: Title and canonical address when it is ready
  end
  R->>L: Follow a link, without a reload
  L->>L: New pathname, start at the top
  M->>M: Put the old title back
  L->>P: Show the next page
  R->>L: Change a filter or search words
  L->>L: Same pathname, same page
```

Text fallback: a public address is drawn inside `Layout`. Text pages and lists give their title and canonical address at once, articles and contributors when their content has come. A followed link changes the pathname without a reload: `Layout` starts at the top, the old title is put back, and the next page sets its own. A changed filter or search word changes only the query, and it is still the same page. The tool is outside `Layout`.

### Releasing a change

```mermaid
flowchart TD
  Push[Push to main] --> Checks[Lint, types, unit tests and build]
  Push --> E2E[Browser tests]
  Push --> LH[Lighthouse]
  Push --> DBT[Database and integration tests]
  Checks --> Guard[Contact address, approved terms and policy, closed sign-up]
  E2E --> Guard
  LH --> Guard
  DBT --> Guard
  Guard --> Accept[Accept Fulcrum's migrations]
  Accept --> Mig[Apply migrations]
  Mig --> Func[Deploy the nine functions]
  Func --> Addr[Tell the database where the feed function is]
  Addr --> Site[Build and deploy site]
  Site --> Smoke[Smoke test]
  Monitor[Monitor twice a day] --> Live[Live site, guidebook and films, sign-in form and functions]
```

Text fallback: a push to main starts four jobs in parallel. When all pass, the deploy first refuses a placeholder contact address, terms or a policy that are not marked as approved, a missing key for claps, and an open public sign-up. It then makes an empty file for each migration of Fulcrum, applies Torgny's migrations, deploys the nine functions, tells the database the address that the hourly read calls, checks that claps can be accepted, writes the project's id in `netlify.toml`, builds and deploys the site, and runs a smoke test. The smoke test also checks that the functions refuse what they should. Separately, a monitor probes the live site, the guidebook and the films, the tool's sign-in form and the functions twice a day. A push that only changes `docs/`, `aidlc/` or `.thadeus/` starts neither checks nor deploy.

**The shared database.** Fulcrum's migrations are in the same list as Torgny's, and `supabase db push` refuses migrations that it has no file for. The deploy therefore reads the applied migrations whose names begin with `fulcrum` and writes an empty file for each (`ci.yml`, "Accept the migrations of Fulcrum"). Any other unknown migration still stops the deploy. The files exist only in that run. The dates of Fulcrum's migrations are not visible in this repository. Since the push also expects new files to sort last (platform knowledge), a later date there could stop one of Torgny's.

There is no staging environment, so each step must work with the previous version of the next. If a step fails, the earlier ones stay in place. An editor may also have the older tool open after a release. It ignores new fields, but cannot read new values of a state, format, origin or analysis status. Between the migrations and the functions, the older functions run against the new database, so the database must still accept their calls. A rollback starts with the site, then the functions; migrations stay. Published external analyses must be taken down before a rollback to a site older than `20261218090000_analysis_review.sql`, which cannot show an article without a contributor.
