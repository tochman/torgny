# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run.

## Summary

The code is small, consistent and well tested for its size. The editor tool, the receipt of analyses and their review have strict access rules that tests enforce. The main weaknesses are repeated lists of allowed values, tables that accept articles the site cannot show when they are entered past the tool, and little that can be tried under real conditions before production. For analyses, the weakness is articles that editors write from them: the link names no version, a new version is not pointed out, and publishing does not look at the analysis. Perspective pieces have all three. For languages, own articles and external analyses are joined in two ways, and search merges only the first. For changes, readers are told of corrections only, and nothing records whether another change was small or material. For personal data, the code collects little and stores nothing about readers, and a published policy names the controller, but there is no rule for how long anything in the database is kept. For contact, everything rests on one address and on texts in code, and nothing in the backend is made for a public call that stores or sends.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers, link previews, and the editor tool with earlier versions, archive, image search, the review of analyses and the attitudes |
| Handlers | `supabase/functions/_shared/*.test.ts` | Articles: every action, validation, hidden drafts, the other language of an analysis, generic 500. Feed: format, signatures, time limits, fetching, the hourly read, a second source. Drafts: the request and its refusals, the prompt, the check of the answer, cost, and the line with its version. Commons images have tests of their own (not read). |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/`; public pages never load the editor tool; only the tool uses `partyAttitudes`; nothing in the site imports the AI library; no file gives a party an attitude |
| Database | `supabase/tests/*.test.sql` | Read policies, no public inserts, constraints, search, sample content. For the tool: who may do what (every `editorial_*` called as a visitor, a stranger, a removed, deleted and blocked user, and an editor, who must be refused by none), saving, publishing, scheduling, unpublishing, discarding and the record with its copies. For dates: what counts as an update, and that readers get only two times, of public articles. For versions: which copies are listed, in which order and to whom. For translations: the link, its mark, what readers get, and the pair as one search hit. For the reader's language: which version is given in lists, counts and search. For the archive: archive, restore, delete, the administrator right, images and the record. For analyses: access, versions, failures, links, withdrawal, the hourly job, decisions, marks, publishing, languages and what readers see. For drafts: access, refusals, budget, locked label and source, and the flag. For the attitudes: the right, versions, conflicts, and a draft started without the new parameter. For Commons: the new field through save, publish and discard, and the shared budget |
| Integration | `editorTool.integration.test.ts`, `feed.integration.test.ts` in `supabase/tests/` | The tool's, the feed's and the writer's own code against a local Supabase, with an invented answer instead of Claude's, from a signed notification to what a reader gets. The tool's test runs until an editor's access is taken away. |
| Browser | `cypress/e2e/` | Homepage, article, section, search, about, privacy policy, contributor profile, the invitation to write, shell, the editor tool and its analyses; axe at 390 and 1440 px on public pages and at every tested width in the tool; no sideways scroll at 320, 834, 1280 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article and `/eu` |

How they run: `checks` runs the unit tests with coverage, `e2e` Cypress, `lighthouse` the speed check, and `database` pgTAP and the integration tests. All four must pass before a deploy. The database jobs need Docker locally; this machine has none, so they run in CI on a pull request.

Patterns for a new test in the tool:

- **Database**: one file for each feature, in a transaction that is rolled back, with helpers in `pg_temp` (`become`, `article`, `id`, `revision`) and ids with a prefix of their own (`b2…` for the archive, `b3…` for versions and translations, `b4…` for the reader's language, `b6…` for the dates). `editor_tool.test.sql` can act as a visitor, an editor and `nobody`, a signed-in person who is not an editor.
- **Component**: the resource is mocked with `vi.hoisted` and `vi.mock`, and the page is rendered with `renderAsEditor` from `src/test/editorialRender.tsx` and data from `editorialFactories.ts`.
- **Browser**: `cy.stubEditorial()` answers in place of Supabase and records every call. For public pages, `cy.stubArticlesApi({ site })` takes other sample data; `SITE_WITH_BOTH_LANGUAGES` has one analysis in two languages and `SITE_WITH_TRANSLATION` an own article with a linked translation, published an hour after it. `SITE_WITH_CORRECTION` has an article with a correction.
- **Dates**: in pgTAP `now()` stands still within a transaction, so events in one test share a time. `makeArticle` and `makeArticleRow` have an `updatedAt` one day after `publishedAt`, and most Cypress articles have an `updated_at` earlier than `published_at`, so a page that showed `updated_at` as it is would change many tests.
- **Reader's language**: tests start in Swedish, because `src/test/setup.ts` clears localStorage and makes the browser ask for Swedish. `window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')` before rendering, or a click on `header-language-switch-en`, gives English. In the handler tests, `linked(translation, original)` gives `fakeRepository` a link.
- **A text page**: `AboutPage.test.tsx` and `ContributorsPage.test.tsx` write out the approved texts in both languages and compare every paragraph, so a text cannot change by accident. `PrivacyPage.test.tsx` writes out the binding statements, the version and the exact links, and compares the shape of the two languages. `contributor.cy.ts:18-35` checks that such a page asks the function for nothing.

Work that calls another service is tested without the network: `handleFeedRequest` gets `fetch`, the clock, the log, the secrets and the storage from outside. `feed.integration.test.ts` uses the same seam with a fake source and the real database. The writer is tested the same way: no test calls Claude, so how well it follows the line and the attitudes is judged only by the editor who reads the draft.

Gaps:

- The 80% line floor counts `src/` only, not the shared handlers.
- `supabase/functions/articles/index.ts`, with the real queries, is tested before a deploy only by `feed.integration.test.ts`, which calls `get`, `list` with and without a search text, and `home`. Its filters by section, coverage area and language are first tried by the smoke test. It is linted, but `tsconfig.app.json` leaves it out of the type check.
- No test looks for dictionary keys that nothing uses, so a removed text can stay behind unnoticed.
- Neither the smoke test nor the monitor calls `get` directly or `contributors`. Both open the profile `/skribenter/bart-ketling`, and only the monitor opens `/skribenter`. The smoke test reads the newest article's page through the link preview, which calls `get`.
- Since the fix for Facebook (US-0002, live 2026-12-29), `edge.test.ts:27-41, 71-91`, the smoke test (`ci.yml:299-307`) and the monitor (`monitor.yml:71-87`) ask for a part of a page with `Range`. Before that nothing did, so everything passed while Facebook got no preview.
- The built link preview function is never run before a deploy; `npm run preview` leaves it out. Only the smoke test tries it on Netlify.
- The Cypress repository for public content decides what is published once and cannot change. The stand-in for the tool remembers changes, but does not check access or what can be published, and has no archive, delete or discard.
- The kept copies are tested by headline, text and action. No test checks every field of a copy.
- No test publishes an article of Torgny's own that is linked to a withdrawn analysis. It is possible today.
- No test follows an unpublished article through every public read path (related content of another article, the opposing side, the other language, search, filters, link preview). Each hides it because each query filters published rows, which the handler tests check with their fake repository only.
- The order of lists and search is written three times: in SQL or the query, in the Cypress repository and in the handler tests' fake. Only the database tests try the real search order, and none tries the real list query.
- Lighthouse collects the accessibility score but does not require one, and nothing limits the size of the bundle.
- Nothing tests text resizing.
- No test looks at the whole public site for a cookie, a new stored item or a request to a new host. What the privacy policy says about them can therefore become untrue without a warning. One statement is guarded: `articleHandler.test.ts:1450-1490` checks that search words are not logged when a search fails.

Some tests describe the product as it is and fail when it changes on purpose:

- `App.test.tsx:77`: nothing on the homepage, header, menu and footer included, mentions "konto", "prenumerera" or "kommer snart". `:266`: six public pages do not link to the editor tool.
- Contact (US-0110, US-0607):
  - `App.test.tsx:241-263`: "Kontakt" in the footer goes to the section on the About page, with focus and scrolling, also from a shared link to `/om-torgny#kontakt`
  - `AboutPage.test.tsx:161-170`: the contact section has exactly two paragraphs, the company and the address, and the address is a `mailto:` link
  - `AboutPage.test.tsx:172-187`: it has exactly seven list items, with their texts, subjects and links
  - `AboutPage.test.tsx:189-196`: the approved sentence about source protection is on the page once, and outside it the page says nothing of "nyhetsbrev", "prenumer", "konto", "anonym" or "källskydd" (in English "account", "source protection" and more), nor of telephone or VAT. A sentence such as "no account is needed" would fail it.
  - `about.cy.ts:25-77`: the footer leads to the section, the address and the tip are `mailto:` links, there are seven items, and the page has no alert when the backend is down. `:96-126` checks axe and widths.
  - `ReportError.test.tsx:18-39`, `article.cy.ts:194`: the link on an article
  - `ContributorsPage.test.tsx:58-88`, `contributor.cy.ts:24-27`: the invitation's address, subject and only links
- The privacy policy: `PrivacyPage.test.tsx`, `privacy.cy.ts`, the title in `linkPreview.test.ts:221-227`, `ci.yml:324-326` and `monitor.yml:89`. The company's name, number, address and e-mail are written out in the first.
- The invitation on `/skribenter`: `ContributorsPage.test.tsx`, `contributor.cy.ts:18-35`, the title in `linkPreview.test.ts:213-219`, which is "Skriv för Torgny", and the title the monitor looks for (`monitor.yml:87`). The label in the navigation: `App.test.tsx:77` ("Skribenter") and `language.test.tsx:148` ("Contributors"). The link on the About page: `AboutPage.test.tsx:23, 40` and `about.cy.ts:21`. The heading in search: `SearchPage.test.tsx:116`.
- `shell.cy.ts:29-67`: every header item fits from 305 px in both languages. The navigation has seven items from 1280 px, so a longer label there may not fit.
- `architecture.test.ts:97`: only `editorialClient.ts` imports the full Supabase client.
- `editorTool.integration.test.ts`: a visitor who tries to sign up is refused.
- `language.test.tsx`: choosing a language stores only that, a guess stores nothing, and a browser that asks for neither language, or for both, gets Swedish.
- `SectionPage.test.tsx:81-88`: a page filters on no language by itself. It, `SearchPage.test.tsx`, `ContributorPage.test.tsx` and `useArticle.test.tsx` compare whole arguments, so something added to a request can fail them.
- `articleHandler.test.ts:694-761` and `home.cy.ts`: each homepage slot is the newest of its format. `articleHandler.test.ts:1015-1031` and `article.cy.ts:55-75`: the exact order of related content.
- `article.cy.ts:98-106,152-179` and `ArticlePage.test.tsx:127`: an address shows its own version, and the interface keeps its language.
- `section.cy.ts`, `search.cy.ts` and `contributor.cy.ts`: numbers of cards.
- The Cypress shell test (`shell.cy.ts:81-103`): no public page, `/skribenter` included, has a disabled button or says "kommer snart" or "prenumerera".
- `editor_tool.test.sql`: the tool has thirty-three functions, an editor is refused by none of them, and only two functions in `editorial` can be run by a signed-in person.
- `source_analyses.test.sql`: there are six `feed_*` functions, and receiving a new version changes no article.
- `perspective_drafts.test.sql`: there are five `draft_*` functions, and the whole answers of `draft_material`, of `draft` in an article and of the provenance are compared.
- `editorialLine.test.ts`: each version of the line has a fingerprint (from an earlier scan; how it treats the attitudes now was not re-read).
- `analysis_review.test.sql`: a new version does not mark an article that builds on the analysis as having changed sources.
- `articleHandler.test.ts:438-444`: two own articles that build on the same analysis are not joined as language versions.
- `ArticleView.test.tsx:176-193`: the link to the other language of an analysis has exactly the text "Samma analys på …", with nothing about a translation or an original.
- `ArticleListPage.test.tsx`: the states and their order in a row.
- `PublishPanel.test.tsx:192-203`: publishing changes asks nothing and sends exactly the id, the revision, `update` and no time.
- `editor_tool.test.sql`: publishing changes keeps the original date, and publishing again gives a new one.
- `article_corrections.test.sql`: a correction leaves the public row as it is.

## Checks

- ESLint with React and TypeScript rules, and strict TypeScript. Both run in CI.
- Prettier is available as a script, but CI does not check formatting.
- Every deploy needs all four check jobs to pass.

## Documentation

The READMEs, API table and design guidelines are good, and comments explain why rather than what. Migrations open with how their parts fit together, and the SQL calls for an administrator are written out in them (`add_editor` in `20261216090000`, `allow_attitudes` in `20261222090000`, `allow_admin` in `20261223090000`). `supabase/README.md` explains the tool, the analyses and their decisions, how to add an editor, how to recover a text, and release and rollback. The migration `20261217090000` explains at its top how to add a source and its secret. These places are out of date:

- `supabase/README.md:40` says that nobody can delete an image. An administrator can since `20261223090000`.
- The list of migrations in `supabase/README.md` lacks `20261223090000_article_archive.sql`.
- `supabase/README.md:241` says `author_name` is dropped. It is not.
- `supabase/README.md:270` lists the homepage slots without `editorial`.
- `README.md` described an older seed with two published articles (from an earlier scan; the file has changed since). There are eight, and one draft.
- `supabase/README.md` does not mention that the database is shared with Fulcrum. Only a comment in `ci.yml` does.
- `docs/legal/ansvarig-utgivare.md:115` asked on 2026-12-29 which legal entity operates Torgny. The published privacy policy answers it.
- The comment in `src/app/contact.ts:2` says that the address is shown on the About page. It is also on articles, the invitation and the privacy policy.

## Technical debt

### Personal data

From the scan for US-1002 on 2026-12-29. The facts behind it are in `architecture.md` under "Personal Data Today".

| Issue | Where | Effect |
|---|---|---|
| No rule for how long anything in the database is kept | No migration deletes by age; the only scheduled job is `feed-read` | Editors' names and records, kept versions and reports stay for good. |
| The 12-month limit for e-mail is a promise without a tool | `privacyPolicy.ts:58`, `:120` | Somebody has to clear the mailbox by hand; nothing reminds them |
| A removed editor's name and account stay | `editorial.remove_editor`, `editorial.editors` (`20261216090000_editor_tool.sql:20-30`) | Taking a name away is manual work in the database, and the records point at the row |
| A contributor cannot be deleted in the tool | No function for it, and the articles point at the row | A request for removal needs an administrator of the database |
| Search words are in the page's address | `/sok?q=`, `SearchPage.tsx:109-130` | The web host receives them when the page is loaded or reloaded, and its log is outside the code |
| Images may come from any https address | `articleBody.ts:34`, `TreatedImage.tsx:34-37`, no `img-src` in `netlify.toml:39-43` | An editor can make readers' browsers contact another host. Whether a live article does is not known. |
| No `Referrer-Policy` for public pages | `netlify.toml:45-57` sets it for `/redaktion` only | The browser's own default decides what the storage and other hosts are told about the page |
| A report's summary is free text | `editorial.article_reports.summary` | The rule never to say who reported rests on the editor |
| The facts are in several places | Comments in `language.ts`, `supabase/README.md`, migrations | The policy must be updated by hand when they change |

### Contact and provider details

From the scan for US-1007 on 2026-12-29, corrected on 2026-12-30 after it was built. Where each part stands is in `code-structure.md` under "Where contact and the company are named".

| Issue | Where | Effect |
|---|---|---|
| `TextPage` knows two links by heart | `TextPage.tsx:5-9` | A page with several addresses, subjects or links between pages needs a change there or a layout of its own |
| The deploy checks only one file for a placeholder address | `ci.yml:141-146` | An address kept anywhere else is not checked |
| Contact cannot be reached from the menu | `SiteMenu.tsx:16-21` | Readers must go to the footer or the About page |
| All mail comes to one address, told apart only by a subject that the sender can change | `contact.ts:5`, `AboutPage.tsx:105-111` | Privacy requests, with a promised answer within a month, can be missed |
| The privacy policy describes how contact works today | `privacyPolicy.ts:54-61, 76, 80` and the same in English | A new address, mailbox, reader or form needs a new version of the policy. Which statements a form touches is in `business-overview.md` under "Contact form (US-1013)". |

### Before a public form can store and send

From the scan for US-1013 on 2026-12-30. What exists to build on is in `architecture.md` under "A Message From a Visitor".

| Issue | Where | Effect |
|---|---|---|
| No limit on how often anybody calls a function | All four functions | A public function that writes and sends could fill the mailbox and use up the mail service's quota |
| No precedent for the caller's address | No function reads it | A limit for each caller has to be made from nothing, and the policy must say so if the address is used |
| The public client waits without a limit | `supabaseClient.ts:39-43` | A visitor could wait for as long as the browser does. `functions-js` 2.120.0 accepts `timeout` for a single call. |
| A refusal looks like a lost connection | `articleResource.ts:84-88` | The visitor could not be told what to change, or that the limit is reached |
| Nothing deletes by age | One job, `feed-read` | The promise of 12 months needs the first deleting job, and a sign when it stops |
| Nobody is told about a single failure | `monitor.yml` runs twice a day and looks only from outside | A message that is saved but not sent can stay unseen |
| `verify_jwt`, deploy line and secret are set in three places | `config.jsonc:470-487`, `ci.yml:195-206`, the Supabase dashboard | One that is forgotten shows only in production. The deploy does not check that a secret exists. |
| The body reader is written three times | `readText` in `draftHandler.ts:107-122` and `commonsHandler.ts:75`, `readBytes` in `feedHandler.ts` | Another function would copy it again |
| A live check of a form can send a real message | `ci.yml:253-397`, `monitor.yml` | The checks must stay with calls that are refused |
| A release goes in the order database, functions, site | `supabase/README.md:287` | The form and the policy are both in the site and go live together, after the function. The date in the policy must be the day of the release. |

### Language versions

US-0103 and US-0104 solved most of what earlier scans found. What remains is below. How it works is in `architecture.md` under "Connecting Language Versions" and "What a Reader's Language Affects".

| Issue | Where | Effect |
|---|---|---|
| Two mechanisms for language versions | `editorial.article_translations`; `provenance->analysis->>id` in `articles/index.ts:94` and `language_versions`, without an index | External analyses are not merged in search and have no `hreflang` alternates. Slow lookups are possible if many are published. |
| Lists and search work out every public link for each request | `articles_for_reader` calls `language_versions()`, and `search_articles` calls `article_translations()`, both without ids (`20261227090000_reader_language.sql`) | Fine at today's size; slower as links grow |
| Topics are free text in each language | `articles.topic` | Related content by topic seldom crosses languages, and the topic filter mixes them |
| The preview lacks the other language | `ArticlePreview.tsx` | Editors see the mark of a translation but not the link that readers get |

### Versions of an article

Most of what the scan of 2026-12-21 found was solved by US-0609. What remains:

| Issue | Where | Effect |
|---|---|---|
| The same text can be kept several times | `editorial_publish`, `20261219090000_perspective_drafts.sql:1077, 1087`; every `reschedule` adds a copy | The list of versions shows them all |
| All versions are sent with their whole text | `editorial_versions`, `20261225090000_article_versions.sql` | Fine at today's size; heavier for an article that is updated often |
| The newest copy can differ from what is published | `20261221090000_drafts_as_analysis.sql:78-82` changed the format of published articles without an event | Comparing with the newest copy instead of `public.articles` can mislead |
| Overwritten working text is lost | `editorial_save`, `editorial_discard` in `20261224090000_commons_images.sql` | The tool asks before a version replaces text that is in no kept version |
| The list of actions is closed | `article_events_action_check`, `20261216090000_editor_tool.sql:83` | A new kind of event there needs a changed constraint, and `editorial.last_change` would report it as the latest change |
| "Restore" and "version" have several meanings | See "Naming" in `code-structure.md` | New names must be chosen with care |

### Corrections and complaints

US-0607 and US-0108 solved most of what the scans for them found. What remains is below. How it works is in `architecture.md` under "Updates, Corrections and Contact Today".

| Issue | Where | Effect |
|---|---|---|
| `updated_at` changes on any row update | `20261214130000_create_articles.sql:36-50` | Cannot be shown as the date of a change. Readers get `changed_at` instead, from `changes_published`. |
| Nothing says whether a change was small or material | `editorial.article_events`, `20261216090000_editor_tool.sql:79-92` | By decision, every published change counts as an update. Only a correction says what it was. |
| A corrected text and its correction are two steps | `PublishPanel.tsx`, `CorrectionsSection.tsx` | One can be forgotten, and nothing ties them together. The publish panel does not mention corrections. |
| An update can be published without a difference | `editorial_publish`, `20261219090000_perspective_drafts.sql:1080-1094` | It becomes `changes_published` all the same, and readers see "Uppdaterad". The tool offers it only when something differs. |
| `first_published_at` is filled late for a scheduled article | `editorial.lock_article`, `20261216090000_editor_tool.sql:427-431` | Empty until the next change in the tool, although the article is public |
| A change on the day of publication has the same date | `DATE_OPTIONS`, `language.ts:37-41` | No style shows both date and time |
| Two kept versions cannot be compared with each other | `VersionsDialog.tsx`: `Comparison` gets a version and the text in the form | What one publication changed is not shown directly |
| Kept copies are not proof of what was public | Scheduled copies are kept too, and unpublishing keeps none | A history for readers cannot be taken straight from them |
| A permanent delete removes all copies | `editorial_delete`, `20261223090000_article_archive.sql` | It conflicts with the six-month documentation in `docs/legal/ansvarig-utgivare.md`, if Torgny gets a certificate. Corrections stay. |
| "Correction" has two meanings in the tool | `src/editorial/texts.ts` | A source's changes to an analysis, and Torgny's own, which are always "rättelse till läsarna" |

### Accounts and references to articles

From the scan for US-0106 on 2026-12-25. The facts behind it are in `architecture.md` under "Accounts Today" and "What a Reference to an Article Meets".

| Issue | Where | Effect |
|---|---|---|
| Closed sign-up is a condition for safe editors' accounts | `ci.yml:147-162`, `add_editor` in `20261216090000_editor_tool.sql:142-168`, `supabase/README.md:180-184` | Opening it for readers stops every deploy until the check is changed. The instructions would also have an administrator delete a reader's account when that reader becomes an editor. |
| Settings for sign-in are not in the release | `supabase/config.jsonc`, set by hand in the hosted project | Whether confirmation, e-mail sending and redirect addresses are right there cannot be tested or reviewed in the repository |
| Nothing sends e-mail | No SMTP in `config.jsonc`, where the limit is two messages an hour | Confirmation and recovery for readers need a sender |
| One Auth for two projects | Fulcrum, `ci.yml:169-172` | Open sign-up for Torgny would be open for Fulcrum too. What `authenticated` may do there is unknown here. |
| A refused request looks like a network failure | `articleResource.ts:82-86` | A reader whose session has ended would be told that the connection failed |
| No reader's data has been stored before | | There are no rules for closing an account or for how long an account's data is kept, and the privacy policy says that no account is needed, so it would have to change |

### Archive and delete

Built in `20261223090000_article_archive.sql`. What remains:

| Issue | Where | Effect |
|---|---|---|
| The tool refuses an unknown state | `ARTICLE_STATES` and `isState` in `src/editorial/model.ts` | A new state in `editorial_list` would fail the whole list in a tool that is already open. The archive is a separate field for that reason. |
| A new table that points at an article must be added to the delete | `editorial_delete`, `20261223090000_article_archive.sql:410-493` | Only the link between translations cascades, so a forgotten table of another kind stops every permanent delete |
| The guard names the columns it lets through | `refuse_archived_change`, `20261223090000_article_archive.sql:111-114` | A new column that points at another article cannot be cleared on an archived one until it is added there |
| Images are linked by text only | `lead_image_url` and the body in both article tables, `article_events.content`, `public.contributors.portrait_url` | "Used only by this article" is worked out by searching every address in every text and copy |
| Pairs are cut without notice | `paired_article_id … on delete set null` in `20261215090000_content_model.sql:64` and `20261216090000_editor_tool.sql:60` | Deleting an article unpairs the other side silently |
| The tool does not know a person's rights | `editorial_me` returns a name only, `20261216090000_editor_tool.sql:571-579`; `session.tsx` | Each page that offers an administrator's action must learn the right from its own answer |
| The editor check is written twice | `editorial.is_editor`, `editorial.is_editor_now` | A change of who counts as an editor, or a new role, must be made in both |

### The editorial line and the attitudes

| Issue | Where | Effect |
|---|---|---|
| The values that stood in code are still in the Git history | Earlier versions of `partyAttitudes.ts`, `editorialLine.test.ts`, notes in `docs/epics/`, AI-DLC records | They are internal by decision but can be read. Removing them from the files does not remove them from the history. |
| The line is still code | `supabase/functions/_shared/editorialLine.ts` | Changing it takes a release. Whether it shall move to the tool is open. |
| The list of parties is written twice | `editorial.parties()` and `attitude_steps()` in `20261222090000`, `partyAttitudes.ts` | A change of party or scale must be made in both |
| The guard against importing the attitudes goes by file name | `src/architecture.test.ts` | If the file is renamed, the check for the public site no longer finds it. The check that the tool uses it then fails, which gives a warning. |

### Analyses and the articles built on them

| Issue | Where | Effect |
|---|---|---|
| A link names no version | `20261217090000_source_analyses.sql:93-105` | Nobody can see which version an article by an editor was written from. For a perspective piece `draft_runs` says it. |
| Readers get the version that is latest at publication | `20261220090000_analysis_languages.sql`, `editorial.provenance` | Except for a perspective piece's own analysis. An article written from an older version says that it builds on the newer one |
| A new version is not pointed out on articles that editors wrote | `20261217090000_source_analyses.sql:168-216`, `391-400`; `20261218090000_analysis_review.sql:236-257` | Only a withdrawal flags. The choice was made so that corrections do not mark every article; US-0707 asks for more. |
| Publishing an own article ignores its analyses | `editorial.publish_problems` | Only the withdrawal of a perspective piece's analysis stops a first publication. Other articles can build on an undecided, rejected or withdrawn analysis without a warning in the publishing step |
| Votes are not received, and document ids are not checked | `feedFormat.ts:57-70`, `136-152` | A claim cannot always be tied to a `dok_id` or a vote |
| Earlier versions of an analysis cannot be seen | `20261218090000_analysis_review.sql:310-363` | They are stored, but no page shows their texts, their times of receipt or what changed. The time that is shown is the first receipt, not that of the shown version. |
| Dropped fields leave no trace | `feedFormat.ts:2` | If a source adds a field, nobody is told. The file as received is not kept. |
| `aiGenerated` is checked but not stored | `feedFormat.ts:268` | That an analysis is made with AI rests on the code, not on the stored record |
| Resolved failures are deleted | `20261217090000_source_analyses.sql:189`, `248` | There is no history of problems with a source |
| A changed file under the same version is ignored | `20261217090000_source_analyses.sql:193-195` | Torgny trusts the source to change the version when the content changes |

### The rest

Line numbers here are from earlier scans and may have moved.

| Issue | Where | Effect |
|---|---|---|
| The tables accept what the site rejects | Checks in the migrations against `toArticleSummary` and `toArticle` in `src/domain/article.ts:382-538` | The tool checks before it publishes. A row entered directly can still have an empty headline or an unsafe image address, and one such row fails a whole list or the homepage. |
| Slug length differs | No limit in the tables; 200 characters in `articleHandler.ts:220` and in the tool | A longer slug that is entered directly is listed but cannot be opened |
| Allowed values are repeated | Checks in `public.articles` and `editorial.articles`, `articleHandler.ts`, `src/domain/article.ts`, `dictionaries.ts` | Adding a format or section means a migration for two tables and three code changes. Tests fail when they disagree. |
| Unknown values make the mappers throw | `oneOf`, `sections` and `coverageArea` in `src/domain/article.ts:306-331`, `src/editorial/model.ts`, `src/editorial/analysisModel.ts` | One row with an unknown language, origin, section or coverage area fails a whole list or the homepage. In the tool, so does an unknown state, format or analysis status. On the site an unknown format is only left out. |
| Drafts have no history | `editorial.articles` | Only published versions are copied. An earlier draft cannot be found again. |
| The record belongs to articles only | `editorial.article_events`, `editorial.article_removals` | Nothing else that happens in the editorial work can be recorded there, such as a change of a contributor or a setting |
| Functions are replaced in later migrations | Over twenty functions so far, listed in `code-structure.md`. `article_json` has been replaced five times and `editorial_save` four. | The current text of a function is in the last migration that names it. Each change copies the whole function. |
| Contributors have no record of who saved them | `20261216090000_editor_tool.sql:1079` | The notice about somebody else's change cannot say who |
| Migration dates are ahead of time | Up to `20261229090000_article_dates.sql` | A new migration named after today's date would sort before it. `supabase db push` then refuses it or applies it out of order (platform knowledge). |
| The list of migrations is shared with another project | `ci.yml:169-189` | Fulcrum's migrations are accepted by the beginning of their name. A migration there with another name stops Torgny's deploy, and their dates can interfere with the order. |
| HTTP errors are merged | `articleResource.ts`, `invoke` | For public content, refused access or an invalid request looks like a network problem. Only 404 is told apart. It matters for the first form that readers send. |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:91-94`, `articleHandler.ts:428-430` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:210-223` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| The tool's lists are read whole | `editorial_list`, `editorial_analyses` | Fine at today's size. Analyses may arrive every day, so their list will need paging first. Drafts made by a job would do the same to the list of articles. |
| Search has no index | `articles.search_vector` | Fine at today's size; slower as articles grow |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter and related content. Two language versions with their own words for a topic are in different topics. |
| Contributor language is not marked everywhere | `ArticleView.tsx:197,279` | Screen readers may read a role or biography on an article page in the wrong language |
| Two text parsers | `src/domain/articleBody.ts`, `src/domain/analysisText.ts` | They accept different marks, so text that an editor copies from an analysis to an article loses some |
| Retry button is repeated | `ArticleFeedList` and four pages | Changes must be made five times |
| Unused code | `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts` | Small clutter. `Ad.body` is also fetched but never shown. Since US-0213 nothing on the site calls the function's action `contributors`. |

Link previews now come from a Netlify edge function (`src/preview/edge.ts`), so the earlier note that previews without JavaScript show only defaults no longer holds for articles and contributors, also when a page is asked for with `Range` (US-0002). The function sends every answer but status 200 on without a preview and without a log line (`edge.ts:32-36`), so a fault there leaves no trace in the log; the smoke test and the monitor now look for it. `twitter:image` has the same image as `og:image` (`linkPreview.ts:291`).

The code had no TODO, FIXME or HACK comments when last counted. It had two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and two lint suppressions for type declarations in `cypress/support/`. Two `ponytail:` notes mark deliberate simplifications: `src/preview/linkPreview.ts:294`, where the tags are found with regular expressions as `index.html` writes them, and `src/editorial/ReportsPage.tsx:48`, where every report is loaded at once.

## Security

- The browser holds only the public anon key and, for an editor, their own session. No secrets are in the repository.
- Readers' identity is not used anywhere: the code sets no cookies, and no function reads or stores an IP address. What the hosting services log by themselves is outside the repository.
- Public roles can only read. Drafts and scheduled articles are kept out by the read policy, and drafts also by each query.
- Readers can read every column of a published row in `public.articles` past the content API. A new column there is public from the start. The same holds for every row in `public.contributors`, also for a contributor without a published article.
- Editorial content and received analyses are in a private schema. Each of the tool's functions checks the caller in the database at every request, so a removed editor is refused at once. The tests call every function as a visitor, a stranger and a removed editor.
- Kept versions can hold texts that have been taken down or that were scheduled and never public. `editorial_versions` has the same check as the other functions, and nothing of them may be logged.
- A right beyond being an editor is checked in the database by the function that needs it, not in the tool. `remove_editor` takes the rights away together with the access, so they do not return if the person is added again.
- An administrator can remove only image files that a permanent delete has listed.
- Provenance is copied to the public table without notes, editors' names or attitudes. A test checks it.
- New database functions are open to everybody until a migration closes them. The tests catch this for the schema `editorial` and for names that start with `editorial_`, `feed_` or `draft_`, but not for other functions in `public`. `language_versions` and `articles_for_reader` are open on purpose and run with the caller's rights, so the read policy covers them. `article_translations` is open on purpose too and runs with the owner's rights, so its own check for public articles is all that protects drafts; `article_translations.test.sql` covers it. The same holds for `article_corrections` and `article_dates`, with tests of their own. Functions for another job need a test of their own.
- A new table in `public` is, by Supabase's default, open to `anon` and `authenticated` until its migration says otherwise (`auto_expose_new_tables` in `supabase/config.jsonc:24-28`), so row level security and its policies are what protect it. No test looks for a table without them outside the schema `editorial`.
- Sign-up is closed, and the deploy stops if it is open. There is no two-step verification, which matters more now that an administrator's account can delete for good.
- The deploy gives each secret to single steps only, because `npm ci` and `npx` run other people's code.
- Input is validated before any query. Text is rendered as plain text, never as HTML. Links in articles are limited to safe addresses, and in analyses to https.
- The public site's mapper accepts an image address that starts with `//`, which points to another site. The editor tool refuses such an address, and the link preview uses only images on the site or in the bucket.
- The function `articles` accepts calls from any origin and has no rate limit or size limit of its own. There is no spam protection either: nothing the site offers readers today stores or sends anything.
- `netlify.toml` stops other sites from framing any page, and keeps the tool out of search engines. The preview function sets the same framing headers on its answers. There is no wider content security policy.
- An unpublished article cannot be told from one that never existed: the content API answers 404 for both, and the link preview gives both the general preview without a canonical address. One exception: the id of an opposing article that is not published can be read from the published one. An uploaded image stays reachable at its address after its article is taken down.

### Receiving from other sites

- Anyone can call the function `feed`. It refuses everything that lacks a correct signature or key, with the same answer whatever was wrong, and without reading more than 2,000 bytes.
- Signatures are checked in constant time and bound to a time stamp. A repeat within five minutes changes nothing.
- Content is fetched only from the source's configured https address, without following redirects, and with limits of 10 seconds and 2 MB.
- The function holds the service role key, which can do far more than its six functions. Its small entry file and its tests are the protection.
- Secrets are set by hand. Without one, notifications are refused and the hourly read still works. The monitor cannot tell.
- Received text has been checked for form, not for truth. It must never be shown to readers as verified, and never be followed as instructions by a model that reads it.
