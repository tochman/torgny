# Dependencies

Versions are in `technology-stack.md`.

## Internal dependencies

```mermaid
flowchart TD
  App[src/app] --> Pages[src/pages]
  App -->|on demand| Tool[src/editorial]
  Pages --> Components[src/components]
  Pages --> Resources[src/resources]
  Pages --> Hooks[src/hooks]
  App --> I18n[src/i18n]
  App --> Components
  App --> Hooks
  Pages --> I18n
  Components --> Resources
  Components --> Hooks
  Components --> I18n
  Components --> Domain[src/domain]
  Components --> Lib[src/lib]
  Resources --> Domain
  Tool --> Resources
  Tool --> Components
  Tool --> Domain
  Tool --> Hooks
  Tool --> I18n
  Tool --> Lib
  Preview[src/preview] --> Domain
  Preview --> I18n
  Pages -->|article title and text| Preview
  Fn[supabase/functions/articles] --> Shared[supabase/functions/_shared]
  Feed[supabase/functions/feed] --> Shared
  Draft[supabase/functions/write-draft] --> Shared
  Commons[supabase/functions/commons-images] --> Shared
  Contact[supabase/functions/contact] --> Shared
  Components -->|the check of a contact message only| Shared
  Domain -->|the editorial line only| Shared
  Tool -->|the parties and the scale only| Shared
  Cypress[cypress] --> Shared
  Scripts[scripts] --> Shared
  Scripts --> Cypress
```

Text fallback: the app uses pages, components, hooks and texts, and loads the editor tool on demand. Pages use components, resources, hooks and texts. Components use texts, domain types and helpers. Among the components, `RelatedContent` loads its own data through resources and uses a hook, and `ContactForm` sends its message through them; the others get their data from a page. `ContactForm` takes the reasons and the check of a message from the shared folder, and `contactResource.ts` its type. Resources use the domain. The editor tool uses resources, `ArticleView` and `AnalysisText` among the components, the domain, the metadata hook, the language and the back-button guard. `src/preview/` uses the domain and the dictionaries, and `ArticlePage` takes `articleTitle`, `articleDescription` and `articleAlternates` from it so that the page and the preview agree. Type imports from the domain elsewhere are left out. The domain takes the text of the editorial line from the shared folder, and the tool the list of parties and the scale. On the backend side, the five functions, Cypress and the stub server use the shared folder, and the stub server also uses the sample data in `cypress/`. The functions share no code with each other outside that folder.

Some links go the other way: `editorialResource.ts` uses the types and answer checks in `src/editorial/model.ts`, `analysisModel.ts` and `attitudesModel.ts`, and the tool uses the language switch and wordmark address in `src/app/`. `ContactForm`, `ReportError` and `TextPage` in `src/components/`, and `src/domain/privacyPolicy.ts`, take the contact address from `src/app/contact.ts`, which imports nothing; the policy and `AboutPage` also take the company's details from there. `src/preview/` is built on its own and uses the domain, the dictionaries and the page list in `src/app/navigation.ts`. In the tests, `cypress/e2e/editor.cy.ts` uses `diffText` from `src/editorial/versions.ts`.

Rules:

- Only `src/resources/` may import Supabase, and only `editorialClient.ts` the full `supabase-js`.
- No public module may import the editor tool, except the delayed import in `App.tsx`. `src/architecture.test.ts` checks both rules. It also checks that nothing in `src/` imports the AI library or the code that writes drafts, that only the tool uses `partyAttitudes`, and that no file gives a party an attitude. What both readers and editors see therefore lives in `src/components/` or `src/domain/`, as the text and sources of an analysis do.
- `src/` and `supabase/functions/` never import each other in shipped code, with three exceptions: `src/domain/editorialLine.ts` passes on `_shared/editorialLine.ts`, so readers and the writer have the same text, `src/editorial/attitudesModel.ts` uses `_shared/partyAttitudes.ts`, and `ContactForm.tsx` with `contactResource.ts` uses `_shared/contactMessage.ts`. One test, `src/domain/article.test.ts`, reads the handler and a migration to check that allowed values agree, and `src/editorial/publishCheck.test.ts` reads its cases from a database test. The contract between them is the JSON described in `api-documentation.md`, so both sides repeat the allowed values. The rule for which addresses can be links is also written twice, in `src/domain/article.ts` and in `editorial.is_safe_address`.

### Between the tables

| From | To | On delete | Note |
|---|---|---|---|
| `editorial.articles` | `public.articles` | none (same id, no key) | Publishing copies the working version and its sources. Unpublishing sets the public row to draft and keeps it. A draft that was never published has no public row. |
| `editorial.articles` | `editorial.analysis_versions` | no action | Only for an external analysis: the version that it publishes. One article for each analysis and language. |
| `editorial.articles`, `public.articles` `paired_article_id` | `public.articles` | set null | The other side of an opposing pair |
| `editorial.articles`, `public.articles` `contributor_id` | `public.contributors` | no action | A contributor with articles cannot be deleted |
| `editorial.articles` `created_by`, `saved_by` | `editorial.editors` | no action | |
| `editorial.article_events` | `editorial.articles` | no action, `article_id` required | The record of publications with a copy of each published version |
| `editorial.article_events` `actor` | `editorial.editors` | no action | Empty for `imported` |
| `editorial.article_events` `content` | nothing | | Holds the ids of a contributor and a paired article as text in JSON. Nothing keeps them valid. |
| `editorial.article_translations` `translation_id`, `original_id` | `editorial.articles` | cascade | A translation and its original. Each article is in one link at most. |
| `editorial.article_translations` `marked_by` | `editorial.editors` | no action | |
| `editorial.article_removals`, `editorial.image_deletions` | `editorial.editors` | no action | Name the article by id without a key, so they outlive it |
| `editorial.article_reports`, `editorial.article_corrections` | nothing, for the article | | Name the article by id without a key, so they outlive it |
| `editorial.article_reports`, `editorial.article_report_decisions`, `editorial.article_corrections` | `editorial.editors` | no action | Who entered, decided, published and withdrew. A decision and a correction also point at the report. |
| `editorial.article_analyses` | `editorial.articles`, `editorial.analyses`, `editorial.editors` | no action, `article_id` required | What an article builds on. Names no version, and must name the editor who linked. |
| `editorial.analysis_versions` | `editorial.analyses` | no action | One row for each version |
| `editorial.analysis_decisions` | `editorial.analysis_versions`, `editorial.editors` | no action | Every decision is about one version |
| `editorial.draft_runs` | `editorial.analysis_versions`, `editorial.articles`, `editorial.editors`, `editorial.party_attitudes` | no action | The version a draft was written from, the article it became (required once finished, unless that article is deleted), who asked, and the version of the attitudes. The version of the editorial line is a number without a table behind it. |
| `editorial.party_attitudes` `saved_by` | `editorial.editors` | no action | |
| `editorial.unavailable_references` | `editorial.analyses`, `editorial.editors` | no action | |
| `editorial.analyses`, `editorial.feed_failures` | `editorial.sources` | no action | |
| `editorial.editors` `user_id` | `auth.users` | no key | The row and the record outlive a deleted account |
| `public.contributors` | nothing | | No link to an account or to an editor |
| `editorial.contact_messages` | nothing | | Stands alone |
| `storage.objects` in `images` | nothing | | Articles and contributors hold the public address as text; no table links them |

The two articles of an external analysis are joined by the value they share, not by a reference. Two own articles are joined by `article_translations`, which points at the working versions, so a draft can be linked. `paired_article_id` points at the public row, which is why a draft cannot be chosen as the other side.

Apart from `article_translations`, which cascades, and `paired_article_id`, which is set to null, no reference gives way at a delete, so an analysis with a version, decision or link cannot be removed by accident, and neither can an article with a record, a link or a draft run.

Twenty columns point at `editorial.editors(user_id)` to say who did something. A person who is not in that table cannot be recorded in any of them.

For the same reason an editor who has done anything in the tool cannot be deleted from `editorial.editors`: the records point at the row without giving way. Removing an editor's name would mean changing the name, not deleting the row.

```mermaid
flowchart LR
  Events[article_events] -->|article_id, required| Working[editorial.articles]
  Links[article_analyses] -->|article_id, required| Working
  Runs[draft_runs] -->|article_id, until deleted| Working
  Translations[article_translations] -->|translation and original, cascade| Working
  Working -.->|same id| Public[public.articles]
  Working -->|paired_article_id, set null| Public
  Public -->|paired_article_id, set null| Public
  Working -->|analysis version| Versions[analysis_versions]
  Working -->|contributor_id| Contributors[public.contributors]
  Public -->|contributor_id| Contributors
  Events -.->|ids in copies| Contributors
  Working -.->|addresses in text| Images[(bucket images)]
  Public -.->|addresses in text| Images
  Events -.->|addresses in copies| Images
  Contributors -.->|portrait address| Images
```

Text fallback: the record of publications, the links to analyses and the draft runs each point at the working version of an article with a key that does not cascade. A link between a translation and its original points at two working versions, and goes when either is deleted. The working version and the public row share an id but no key. Both point at another public row as the other side of a pair, and that key is set to null when the row it points at is deleted. Both point at a contributor. The kept copies name a contributor and a paired article by id inside their JSON, which no key protects; a contributor cannot be deleted in the tool, but a paired article can. The working version of an external analysis points at the analysis version it publishes. Images are not linked by any key: the working version, the public row, every kept copy in the record and the contributors' portraits hold their public addresses as text.

## External dependencies at run time

| Dependency | Why | If it fails |
|---|---|---|
| Supabase edge function and database | All content | Pages show an error with a retry button. The header, menu, footer, About page with the contact section, invitation page, editorial line and privacy policy do not depend on it. |
| Supabase Auth, database API and Storage | The editor tool | Editors cannot sign in, save or upload. What is written stays on the page. Readers are not affected, except that uploaded images need Storage. |
| Riksdagsmonitor's feed | New and changed analyses | What has been received stays. Failed fetches are tried again every hour, and the tool warns when the source has not been read for three hours. Readers are not affected. |
| Anthropic's API | Writing drafts, and help with images | The attempt is recorded as failed with a reason, and the editor can try again. Everything else works. |
| Wikimedia Commons | The image search in the tool | The tool says that Commons is busy, and nothing in the article changes. Images that were picked are Torgny's own copies. |
| Resend | Sends contact messages to the mailbox | The message is saved and tried again every hour for three days. The monitor raises an issue after two hours. |
| Netlify | Delivers the site and link previews | The site is down; the monitor raises an issue. If only the preview function fails, the page is sent without it. |
| Services that show link previews, such as Facebook and X | They fetch a page and its image when a link is shared | The link is shown without a headline or image. Facebook asks for part of a page with `Range`; since 2026-12-29 the function answers with the whole page (US-0002). Facebook also keeps what it has fetched, so a correction shows only when it fetches again. |

Riksdagsmonitor's feed, Anthropic's API, Wikimedia Commons and Resend are the only outside services that the backend calls. For a draft, Anthropic gets the analysis, the editorial line and the attitudes to the parties, and nothing about readers or editors.

The site loads no third-party scripts, and its fonts and sample images come from its own domain. Images uploaded by editors come from Supabase Storage. An article, contributor or ad may point to an image on another https address. The documents and references in an analysis are links to other sites. Torgny never tries them; an editor can mark one that no longer works.

### Services that can handle personal data

Written for the privacy policy (US-1002), from the repository at 2026-12-29, and completed with what the published policy says. "Not stated" means that the repository does not say; it has to be looked up in the service or its agreement. The policy's statements about the services were not checked against them.

| Service | What Torgny sends or keeps there | Location and time stated in the repository |
|---|---|---|
| Netlify | Every page request, with the search words when a search page is loaded or reloaded (`/sok?q=`) | Policy: logs for 30 days, then an archive for up to 13 months; can be handled in the USA, under the Data Privacy Framework |
| Supabase | Every content request, with search words, filters, language and the addresses in a reading list. The database with contributors and editors, the sign-in accounts, the images. | The database is in Stockholm (`src/preview/linkPreview.ts:24-30`, `docs/legal/ansvarig-utgivare.md:92`). The preview's own call to the function is pinned to Frankfurt, `eu-central-1`. Readers' calls are not pinned; the same comment says that Supabase otherwise runs the function near the caller. Policy: logs for up to 7 days, a possible security cookie from Cloudflare, and standard contractual clauses for transfers. |
| Anthropic | For a draft: analysis, editorial line, attitudes. For image help: an article's headline and standfirst, or an image from Commons with its title and description. Names can occur in these texts. | Policy: normally deleted within 30 days; standard contractual clauses for transfers |
| Wikimedia Commons | The editor's search words, from Torgny's function and not from the editor's browser | Not stated |
| GitHub | Source code, CI and alerts. No reader data. | Not stated |
| one.com, the mail provider for `torgny-magasin@auctum.se` | All e-mail to Torgny, also from people who want to write or report an error | The policy names the provider, but no location. E-mail is deleted at most 12 months after the last contact, unless a text came of it. |
| Resend | A visitor's message, with name and e-mail address if given | Policy: keeps an e-mail for up to 30 days; can be handled in the USA, under the Data Privacy Framework and standard contractual clauses |

Supabase also keeps the contact messages, for 12 months. The agreements themselves and backups are not described anywhere in the repository.

### Fulcrum

Another project with its own schema in the same hosted database. Neither uses the other's tables, as far as this repository shows. They depend on each other in two ways that the repository shows: they share the key and the daily limit at Resend (`supabase/README.md:201`), and the list of applied migrations is common, so Torgny's deploy has to accept Fulcrum's. How is in `architecture.md` under "Releasing a change". A hosted Supabase project also has one Auth, so accounts, sign-up and e-mail settings are common to both (platform knowledge; not checked in the hosted project).

### Riksdagsmonitor

Torgny's side is live since 2026-12-15, and the first analyses arrived on 2026-12-16. It depends on Riksdagsmonitor's own story US-0210, which delivers the feed and the notifications. The format is the one in `feedFormat.ts`, schema version 1. A change in it must be agreed with Riksdagsmonitor: a new required field would refuse analyses without it, and a new field is dropped until Torgny knows it.

The feed does not list cited votes, and does not say which language an analysis was written in first or how it was translated (EPIC-07, US-0705, lists what Torgny needs). Getting that, or a checked `dok_id` for each finding, needs a new field agreed with Riksdagsmonitor. EU Parliament Monitor (US-0702) is meant to follow with configuration only, and must then use the same format.

## Package notes

- All direct runtime packages are MIT licensed, apart from the two fonts under OFL-1.1. `axe-core` (development only) is MPL-2.0. TypeScript and Lighthouse CI are Apache-2.0.
- `@supabase/supabase-js` is used in the editor tool, from `package.json`, and in the edge functions, which get their own copy through their `deno.json`. Public pages use the small `functions-js` instead, because the full client would add sign-in, realtime and storage code to every reader's download.
- No package compares texts. Article versions are compared by the project's own `src/editorial/versions.ts`, which only editors download.
- The Deno imports are pinned only to a major version (2 for Supabase, 1 for Anthropic), without a lock file, so a deploy can pick up a newer release.
- The Supabase CLI and Netlify CLI are installed in CI at pinned versions and are not in `package.json`.
- No vulnerability audit was run; this scan only read files.

## Content licences

Sample photos are openly licensed (CC BY, CC BY-SA or public domain) and credited in `public/images/sample/CREDITS.md`. Sample portraits come from Torgny's own design references. Images picked from Wikimedia Commons are public domain, CC0, CC BY or CC BY-SA, with author, licence and a link to their page in the credit.
