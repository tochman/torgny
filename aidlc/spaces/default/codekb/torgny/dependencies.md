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
  Fn[functions/articles] --> Shared[supabase/functions/_shared]
  Feed[functions/feed] --> Shared
  Draft[functions/write-draft] --> Shared
  Commons[functions/commons-images] --> Shared
  Contact[functions/contact] --> Shared
  Claps[functions/claps] --> Shared
  Access[functions/access] --> Shared
  Mail[functions/mail] --> Shared
  Pictures[functions/pictures] --> Shared
  Components -->|the check of a contact message only| Shared
  Domain -->|the editorial line only| Shared
  Tool -->|parties, password rules, e-mail check| Shared
  Cypress[cypress] --> Shared
  Scripts[scripts] --> Shared
  Scripts --> Cypress
```

Text fallback: the app uses pages, components, hooks and texts, and loads the tool on demand. Pages use components, resources, hooks and texts. Components use texts, domain types and helpers. Among the components, `RelatedContent` loads its own data through resources and uses a hook, `ContactForm` sends its message and `ArticleClaps` its claps through them; the others get their data from a page. Resources use the domain. The tool uses resources, `ArticleView`, `AnalysisText` and `TextPage` among the components, the domain, the metadata hook, the language and the back-button guard. `src/preview/` uses the domain and the dictionaries, and `ArticlePage` takes `articleTitle`, `articleDescription` and `articleAlternates` from it so that the page and the preview agree. Type imports from the domain elsewhere are left out. On the backend side, the nine functions, Cypress and the stub server use the shared folder, and the stub server also uses the sample data in `cypress/`. The functions share no code with each other outside that folder.

Some links go the other way: the resources for the tool use the types and answer checks in `src/editorial/` (`model.ts`, `analysisModel.ts`, `attitudesModel.ts`, `contributorModel.ts`), and the tool uses the language switch and wordmark address in `src/app/`. `ContactForm`, `ReportError` and `TextPage` in `src/components/`, and `privacyPolicy.ts` and `contributorTerms.ts` in `src/domain/`, take the contact address from `src/app/contact.ts`, which imports nothing; the policy, the terms and `AboutPage` also take the company's details from there. `src/preview/` is built on its own and uses the domain, the dictionaries and the page list in `src/app/navigation.ts`. In the tests, `cypress/e2e/editor.cy.ts` uses `diffText` from `src/editorial/versions.ts`.

Rules:

- Only `src/resources/` may import Supabase, and only `editorialClient.ts` the full `supabase-js`.
- No public module may import the tool, except the delayed import in `App.tsx`. Contributors never load the editors' pages, or the other way round. No public page but their own carries the terms or the privacy policy, which are loaded on demand. `src/architecture.test.ts` checks these rules. It also checks that nothing in `src/` imports the AI library or the code that writes drafts, that only the tool uses `partyAttitudes`, and that no file gives a party an attitude. What both readers and editors see therefore lives in `src/components/` or `src/domain/`.
- `src/` and `supabase/functions/` never import each other in shipped code, with a few exceptions from `_shared/`: `editorialLine.ts` through `src/domain/editorialLine.ts`, `partyAttitudes.ts` through `src/editorial/attitudesModel.ts`, `contactMessage.ts` in `ContactForm.tsx`, `contactResource.ts`, `InviteDialog.tsx` and `AskForPassword.tsx`, and `passwordRules.ts` in the tool's password page. Three tests cross the line: `src/domain/article.test.ts` reads the handler and a migration to check that allowed values agree, `src/editorial/publishCheck.test.ts` reads its cases from a database test, and `src/guide/guide.test.ts` compares the guidebook in `docs/guide/` with the tool's texts, named migration files and the words of the e-mails. The contract between them is the JSON described in `api-documentation.md`, so both sides repeat the allowed values. The rule for which addresses can be links is also written twice, in `src/domain/article.ts` and in `editorial.is_safe_address`.

### Between the tables

| From | To | On delete | Note |
|---|---|---|---|
| `editorial.articles` | `public.articles` | none (same id, no key) | Publishing copies the working version and its sources. Unpublishing sets the public row to draft and keeps it. A draft that was never published has no public row. |
| `editorial.articles` | `editorial.analysis_versions` | no action | Only for an external analysis: the version that it publishes. One article for each analysis and language. |
| `editorial.articles`, `public.articles` `paired_article_id` | `public.articles` | set null | The other side of an opposing pair |
| `editorial.articles`, `public.articles` `contributor_id` | `public.contributors` | no action | A profile with articles cannot be deleted |
| `editorial.articles` `created_by`, `saved_by` | `editorial.editors` | no action | |
| `editorial.contributors` `account_id` | `auth.users` | set null | The person's account. `invited_by` points at `editorial.editors`. |
| `editorial.contributors` `profile_id` | `public.contributors` | no action | The tie between a person with access and what readers see. One person for each profile. |
| `editorial.contributor_texts` | `editorial.contributors` | no action | The writer's own copy. The article gets the same id when the text is first submitted, without a key. |
| `editorial.articles` `from_contributor` | `editorial.contributors` | no action | Who submitted the article. `held_by` says whether the editors or the contributor can change it now. |
| `editorial.review_records` | `editorial.contributor_texts` | no action | Every submission, decision and comment. `actor` has no key, since it is a contributor or an editor. |
| `editorial.text_changes`, `editorial.change_records` | `editorial.contributor_texts` | cascade | A change to a published text, and what has happened to changes (US-0211). `actor` has no key. |
| `editorial.access_links` | `editorial.contributors`; `account_id` to `auth.users` | no action; cascade | Links that were sent |
| `editorial.terms_acceptances` | `editorial.contributors`, `editorial.terms_versions` | no action | Which terms were accepted when |
| `editorial.outgoing_mail` | `editorial.review_records`, `editorial.contributor_texts`, `editorial.contributors` | set null | E-mails that wait. The row outlives the text, so that a deletion gives no room for more. |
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
| `public.contributors` | nothing | | Holds no account or e-mail address; the tie is in `editorial.contributors` |
| `editorial.contact_messages` | nothing | | Stands alone |
| `storage.objects` in `images` and `contributor-pictures` | nothing | | Articles and contributors hold the address as text; no table links them |

The two articles of an external analysis are joined by the value they share, not by a reference. Two own articles are joined by `article_translations`, which points at the working versions, so a draft can be linked. `paired_article_id` points at the public row, which is why a draft cannot be chosen as the other side.

A contributor's text is three rows with the same id and no key between them: the writer's copy, the working version and the public row. Each has room for one content; a change to a published text is a fourth row, in `text_changes`. Anything else that holds a text or its pictures must be known by name to `editorial.delete_text`, `editorial.erase_person`, `editorial_delete`, and the functions that open and clean pictures, see "A Contributor's Text After Publication" in `architecture.md`.

Among the tables from before contributor publishing, apart from `article_translations`, which cascades, and `paired_article_id`, which is set to null, no reference gives way at a delete, so an analysis with a version, decision or link cannot be removed by accident, and neither can an article with a record, a link or a draft run. Contributors' texts are deleted by functions that name what goes (`editorial.delete_text`).

At least twenty columns point at `editorial.editors(user_id)` to say who did something. An editor who has done anything in the tool can therefore not be deleted from that table: removing the name would mean changing it, not deleting the row. What a contributor does is recorded in tables of its own.

```mermaid
flowchart LR
  Events[article_events] -->|article_id, required| Working[editorial.articles]
  Links[article_analyses] -->|article_id, required| Working
  Runs[draft_runs] -->|article_id, until deleted| Working
  Translations[article_translations] -->|translation and original, cascade| Working
  Texts[contributor_texts] -->|same id| Working
  Texts --> People[editorial.contributors]
  People -->|profile_id| Contributors[public.contributors]
  Records[review_records] --> Texts
  Mail[outgoing_mail] --> Records
  Working -.->|same id| Public[public.articles]
  Working -->|paired_article_id, set null| Public
  Public -->|paired_article_id, set null| Public
  Working -->|analysis version| Versions[analysis_versions]
  Working -->|contributor_id| Contributors
  Public -->|contributor_id| Contributors
  Events -.->|ids in copies| Contributors
  Working -.->|addresses in text| Images[(buckets)]
  Public -.->|addresses in text| Images
  Events -.->|addresses in copies| Images
  Contributors -.->|portrait address| Images
```

Text fallback: the record of publications, the links to analyses and the draft runs each point at the working version of an article with a key that does not cascade. A link between a translation and its original points at two working versions, and goes when either is deleted. A contributor's own copy of a text has the same id as the working version and belongs to a person, who is tied to a public profile; the record of submissions and decisions belongs to the text, and an e-mail to a record. The working version and the public row share an id but no key. Both point at another public row as the other side of a pair, and that key is set to null when the row it points at is deleted. Both point at a profile. The kept copies name a contributor and a paired article by id inside their JSON, which no key protects. The working version of an external analysis points at the analysis version it publishes. Images are not linked by any key: the writer's copy, the working version, the public row, every kept copy in the record and the contributors' portraits hold their addresses as text.

## External dependencies at run time

| Dependency | Why | If it fails |
|---|---|---|
| Supabase edge function and database | All content | Pages show an error with a retry button. The header, menu, footer, About page with the contact section, invitation page with the guide, editorial line, terms and privacy policy do not depend on it. |
| Supabase Auth, database API and Storage | The tool | Nobody can sign in, save or upload. What is written stays on the page. Readers are not affected, except that uploaded images need Storage. |
| Riksdagsmonitor's feed | New and changed analyses | What has been received stays. Failed fetches are tried again every hour, and the tool warns when the source has not been read for three hours. Readers are not affected. |
| Anthropic's API | Writing drafts, and help with images | The attempt is recorded as failed with a reason, and the editor can try again. Everything else works. |
| Wikimedia Commons | The image search in the tool | The tool says that Commons is busy, and nothing in the article changes. Images that were picked are Torgny's own copies. |
| Resend | Every e-mail that Torgny sends | Contact messages and e-mails about texts are saved and tried again every hour for about three days; the monitor raises an issue. An invitation that is not sent says so in the list, and the editor sends it again. Nobody is told about a password link that was not sent. |
| Netlify | Delivers the site, the guidebook and films, contributors' pictures and link previews | The site is down; the monitor raises an issue. If only the preview function fails, the page is sent without it. |
| Services that show link previews, such as Facebook and X | They fetch a page and its image when a link is shared | The link is shown without a headline or image. Facebook asks for part of a page with `Range`; the function answers with the whole page (US-0002). Facebook also keeps what it has fetched, so a correction shows only when it fetches again. |

Riksdagsmonitor's feed, Anthropic's API, Wikimedia Commons and Resend are the only outside services that the backend calls. For a draft, Anthropic gets the analysis, the editorial line and the attitudes to the parties, and nothing about readers, editors or contributors' accounts.

Google Analytics is planned (US-1014) and not in use. It would be the first script from another company on the site, and the first outside service that a reader's browser calls besides Supabase and Netlify. Google's script can be loaded with a `<script>` element, without a package. No rule in ESLint or `src/architecture.test.ts` says which files may name an outside service other than Supabase and the AI library.

The site loads no third-party scripts, and its fonts, sample images, guidebook and films come from its own domain. Images uploaded by editors come from Supabase Storage, contributors' pictures from `/bilder/` on the site's own address. An article, contributor or ad may point to an image on another https address. The documents and references in an analysis are links to other sites. Torgny never tries them; an editor can mark one that no longer works.

ElevenLabs made the voice of the films. It is used by hand when a voice is made again, gets only the script, and has nothing to do with the running site.

### Services that can handle personal data

Written for the privacy policy (US-1002), from the repository at 2026-12-29, and completed with what the published policy says, last version 4, where Google is not mentioned. "Not stated" means that the repository does not say; it has to be looked up in the service or its agreement. The policy's statements about the services were not checked against them.

| Service | What Torgny sends or keeps there | Location and time stated in the repository |
|---|---|---|
| Netlify | Every page request, with the search words when a search page is loaded or reloaded (`/sok?q=`) | Policy: logs for 30 days, then an archive for up to 13 months; can be handled in the USA, under the Data Privacy Framework |
| Supabase | Every content request, with search words, filters, language and the addresses in a reading list. Claps with a random code, and a hash of the IP address for under 24 hours. The database with contributors, editors and contact messages, the sign-in accounts, the images. | The database is in Stockholm (`src/preview/linkPreview.ts:24-30`, `docs/legal/ansvarig-utgivare.md:92`). The preview's call and `/bilder/` are pinned to Frankfurt, `eu-central-1`. Readers' calls are not pinned; the same comment says that Supabase otherwise runs the function near the caller. Policy: logs for up to 7 days, backups up to 7 days, a possible security cookie from Cloudflare, and standard contractual clauses for transfers. |
| Anthropic | For a draft: analysis, editorial line, attitudes. For image help: an article's headline and standfirst, or an image from Commons with its title and description. Names can occur in these texts. | Policy: normally deleted within 30 days; standard contractual clauses for transfers |
| Wikimedia Commons | The editor's search words, from Torgny's function and not from the editor's browser | Not stated |
| GitHub | Source code, CI and alerts. No reader data. | Not stated |
| one.com, the mail provider for `torgny-magasin@auctum.se` | All e-mail to Torgny, also from people who want to write or report an error, and news of submitted texts with the writer's name and headline | The policy names the provider, but no location. E-mail is deleted at most 12 months after the last contact, unless a text came of it. |
| Resend | A visitor's message, with name and e-mail address if given; contributors' addresses and names, with invitations, password links and decisions | Policy: keeps an e-mail for up to 30 days; can be handled in the USA, under the Data Privacy Framework and standard contractual clauses |

The agreements themselves are not in the repository.

### Fulcrum

Another project with its own schema in the same hosted database. Neither uses the other's tables, as far as this repository shows. They share the key and the daily limit at Resend (`supabase/README.md`), the list of applied migrations, so Torgny's deploy has to accept Fulcrum's (see "Releasing a change" in `architecture.md`), and Auth: accounts, sign-up, passwords and e-mail settings are common. Since US-0201 the code allows for it: an address with an account that Torgny did not make is invited without a password link, a new password chosen through Torgny applies there too, and an account is deleted only when Torgny made it and nothing else uses it.

### Riksdagsmonitor

Torgny's side is live since 2026-12-15, and the first analyses arrived on 2026-12-16. It depends on Riksdagsmonitor's own story US-0210, which delivers the feed and the notifications. The format is the one in `feedFormat.ts`, schema version 1. A change in it must be agreed with Riksdagsmonitor: a new required field would refuse analyses without it, and a new field is dropped until Torgny knows it.

The feed does not list cited votes, and does not say which language an analysis was written in first or how it was translated (EPIC-07, US-0705, lists what Torgny needs). Getting that, or a checked `dok_id` for each finding, needs a new field agreed with Riksdagsmonitor. EU Parliament Monitor (US-0702) is meant to follow with configuration only, and must then use the same format.

## Package notes

- All direct runtime packages are MIT licensed, apart from the two fonts under OFL-1.1. `axe-core` (development only) is MPL-2.0. TypeScript and Lighthouse CI are Apache-2.0.
- `@supabase/supabase-js` is used in the tool, from `package.json`, and in the edge functions, which get their own copy through their `deno.json`. Public pages use the small `functions-js` instead, because the full client would add sign-in, realtime and storage code to every reader's download.
- No package compares texts. Article versions are compared by the project's own `src/editorial/versions.ts`, which only editors download.
- The Deno imports are pinned only to a major version (2 for Supabase, 1 for Anthropic), without a lock file, so a deploy can pick up a newer release.
- The Supabase CLI and Netlify CLI are installed in CI at pinned versions and are not in `package.json`.
- No vulnerability audit was run; the scans only read files.

## Content licences

Sample photos are openly licensed (CC BY, CC BY-SA or public domain) and credited in `public/images/sample/CREDITS.md`, so a picture of the site with them, in a guide for example, needs the credits too. Sample portraits come from Torgny's own design references. Images picked from Wikimedia Commons are public domain, CC0, CC BY or CC BY-SA, with author, licence and a link to their page in the credit.
