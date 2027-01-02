# Code Quality Assessment

This assessment comes from reading the code. No test, build or linter was run. Line numbers in files that were not read in full in the latest scan may have moved.

## Summary

The code is small, consistent and well tested for its size. The tool, the receipt of analyses and contributors' texts have strict access rules that tests enforce. The main weaknesses are repeated lists of allowed values, tables that accept articles the site cannot show when they are entered past the tool, functions in the database whose whole text is in no file, and little that can be tried under real conditions before production. For analyses, the weakness is articles that editors write from them: the link names no version, a new version is not pointed out, and publishing does not look at the analysis. Perspective pieces have all three. For languages, own articles and external analyses are joined in two ways, and search merges only the first. For changes, readers are told of corrections only, and nothing records whether another change was small or material. For anything but claps that readers without accounts do, the server cannot tell one from another. For personal data, the code collects little about readers and has rules for how long messages, addresses behind claps and contributors' data are kept; the rest has none. For accounts, the project's Auth is shared with another product. The guide for writers repeats what the code says, and a test compares only a part of it.

## Tests

| Kind | Where | Covers |
|---|---|---|
| Unit and component | `src/**/*.test.ts(x)` | Mappers, allowed values that agree with the handler and database, resource layer, hooks, language, pages, components, image and motion helpers, link previews, the films for writers, and the tool with earlier versions, archive, image search, the review of analyses, the attitudes, and every part for contributors |
| The guide | `src/guide/guide.test.ts` | That labels, limits and e-mails marked in the guidebook are those of the code, its contents, and the size and lengths of the files. Not ordinary sentences, pictures, or what is said in the films. |
| Handlers | `supabase/functions/_shared/*.test.ts` | Articles: every action, validation, hidden drafts, the other language of an analysis, generic 500. Feed: format, signatures, time limits, fetching, the hourly read, a second source. Drafts: the request and its refusals, the prompt, the check of the answer, cost, and the line with its version. Commons images, contact, access, mail and pictures have tests of their own for handler and repository, and the e-mails for their words (not read). |
| Architecture | `src/architecture.test.ts` | Supabase imports stay in `src/resources/`; public pages never load the tool; contributors never load the editors' pages, nor the other way round; the terms and the policy come only with their own pages; only the tool uses `partyAttitudes`; nothing in the site imports the AI library; no file gives a party an attitude |
| Database | `supabase/tests/*.test.sql` | Read policies, no public inserts, constraints, search, sample content. For the tool: who may do what (every `editorial_*` called as a visitor, a stranger, a removed, deleted and blocked user, and an editor, who must be refused by none), saving, publishing, scheduling, unpublishing, discarding and the record with its copies. For dates: what counts as an update, and that readers get only two times, of public articles. For versions: which copies are listed, in which order and to whom. For translations: the link, its mark, what readers get, and the pair as one search hit. For the reader's language: which version is given in lists, counts and search. For the archive: archive, restore, delete, the administrator right, images and the record. For analyses: access, versions, failures, links, withdrawal, the hourly job, decisions, marks, publishing, languages and what readers see. For drafts: access, refusals, budget, locked label and source, and the flag. For the attitudes: the right, versions, conflicts, and a draft started without the new parameter. For Commons: the new field through save, publish and discard, and the shared budget. For the contact form: who can reach messages, repeated ones, the limits, new attempts, the alert and deletion. For contributors, six files: links and limits, terms, saving and submitting, decisions and profiles, pictures, e-mails, and what goes when somebody leaves |
| Integration | `editorTool.integration.test.ts`, `feed.integration.test.ts`, `contributorWriting.integration.test.ts` in `supabase/tests/` | The code of the tool, the feed and the writer against a local Supabase, with an invented answer instead of Claude's, from a signed notification to what a reader gets, and a contributor's path with races repeated 20 times. The tool's test runs until an editor's access is taken away. |
| Browser | `cypress/e2e/` | Homepage, article, section, search, reading list, claps, about, privacy policy, contributor profile, the invitation to write with the guide's files, shell, the editor tool, its analyses and the attitudes, and six specs for contributors; axe at 390 and 1440 px on public pages and at every tested width in the tool; no sideways scroll at 320, 834, 1280 and 1920 px |
| Speed | `lighthouserc.json` | Largest paint within 2.5 s and layout shift within 0.1 on the homepage, the lead article, `/eu` and `/skribenter`, as the median of three runs on a phone. Measured for claps on 2027-01-02: home 1.89 to 2.00 s, the article 2.40 to 2.41 s, `/eu` 2.26 to 2.33 s, `/skribenter` 0.76 s. The article has 0.09 s left. |

How they run: `checks` runs the unit tests with coverage, `e2e` Cypress, `lighthouse` the speed check, and `database` pgTAP and the integration tests. All four must pass before a deploy. The database jobs need Docker locally; this machine has none, so they run in CI on a pull request.

Patterns for a new test in the tool:

- **Database**: one file for each feature, in a transaction that is rolled back, with helpers in `pg_temp` (`become`, `article`, `id`, `revision`) and ids with a prefix of their own (`b2…` for the archive, `b3…` for versions and translations, `b4…` for the reader's language, `b6…` for the dates). `editor_tool.test.sql` can act as a visitor, an editor and `nobody`, a signed-in person who is not an editor.
- **Component**: the resource is mocked with `vi.hoisted` and `vi.mock`, and the page is rendered with `renderAsEditor` from `src/test/editorialRender.tsx` and data from `editorialFactories.ts`.
- **Browser**: `cy.stubEditorial()` answers in place of Supabase and records every call, for an editor and a contributor (`cy.signInAsEditor()`, `cy.signInAsContributor()`). For public pages, `cy.stubArticlesApi({ site })` takes other sample data; `SITE_WITH_BOTH_LANGUAGES` has one analysis in two languages and `SITE_WITH_TRANSLATION` an own article with a linked translation, published an hour after it. `SITE_WITH_CORRECTION` has an article with a correction.
- **Dates**: in pgTAP `now()` stands still within a transaction, so events in one test share a time. `makeArticle` and `makeArticleRow` have an `updatedAt` one day after `publishedAt`, and most Cypress articles have an `updated_at` earlier than `published_at`, so a page that showed `updated_at` as it is would change many tests. The stand-in for the tool has a fixed `NOW`.
- **Reader's language**: tests start in Swedish, because `src/test/setup.ts` clears localStorage and makes the browser ask for Swedish. `window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')` before rendering, or a click on `header-language-switch-en`, gives English. In the handler tests, `linked(translation, original)` gives `fakeRepository` a link.
- **A text page**: `AboutPage.test.tsx` and `ContributorsPage.test.tsx` write out the approved texts in both languages and compare every paragraph, so a text cannot change by accident. `PrivacyPage.test.tsx` writes out the binding statements, the version and the exact links, and compares the shape of the two languages. `contributor.cy.ts` checks that such a page asks the function for nothing.

Work that calls another service is tested without the network: `handleFeedRequest` gets `fetch`, the clock, the log, the secrets and the storage from outside, and the functions after it do the same. `feed.integration.test.ts` uses the same seam with a fake source and the real database. No test calls Claude, so how well it follows the line and the attitudes is judged only by the editor who reads the draft, and none calls Wikimedia or Resend.

Gaps:

- The 80% line floor counts `src/` only, not the shared handlers.
- `supabase/functions/articles/index.ts`, with the real queries, is tested before a deploy only by `feed.integration.test.ts`, which calls `get`, `list` with and without a search text, and `home`. Its filters by section, coverage area and language are first tried by the smoke test. It is linted, but `tsconfig.app.json` leaves it out of the type check.
- No test looks for dictionary keys that nothing uses, so a removed text can stay behind unnoticed.
- Neither the smoke test nor the monitor calls `get` directly or `contributors`. The smoke test reads the newest article's page through the link preview, which calls `get`. Neither asks for anything from `commons-images`.
- The built link preview function is never run before a deploy; `npm run preview` leaves it out. Only the smoke test tries it on Netlify, where it also asks for a part of a page with `Range` since US-0002.
- The Cypress repository for public content decides what is published once and cannot change. The stand-in for the tool remembers changes, but does not check access or the whole of what can be published, and has no discard.
- The kept copies are tested by headline, text and action. No test checks every field of a copy.
- No test publishes an article of Torgny's own that is linked to a withdrawn analysis. It is possible today.
- No test follows an unpublished article through every public read path (related content of another article, the opposing side, the other language, search, filters, link preview). Each hides it because each query filters published rows, which the handler tests check with their fake repository only.
- The order of lists and search is written three times: in SQL or the query, in the Cypress repository and in the handler tests' fake. Only the database tests try the real search order, and none tries the real list query.
- Lighthouse collects the accessibility score but does not require one, and nothing limits the size of the bundle or of a file in `public/`.
- Nothing tests text resizing.
- Cypress answers the calls it knows with `cy.intercept` and lets every other request through: `cypress.config.ts` has no `blockHosts`. A call to an outside service would really be made.
- No test looks at the whole public site for a cookie, a new stored item or a request to a new host. What the privacy policy says about them can therefore become untrue without a warning. One statement is guarded: `articleHandler.test.ts:1450-1490` checks that search words are not logged when a search fails.
- No e-mail can be looked at as the recipient sees it. Only its words are tested.
- The films have been tried by hand in Chromium and Safari, not in Firefox.

Some tests describe the product as it is and fail when it changes on purpose:

- `App.test.tsx:77`: nothing on the homepage, header, menu and footer included, mentions "konto", "prenumerera" or "kommer snart". The same file has the public pages that must not link to the tool.
- Contact (US-0110, US-0607):
  - `App.test.tsx`: "Kontakt" in the footer goes to the section on the About page, with focus and scrolling, also from a shared link to `/om-torgny#kontakt`
  - `AboutPage.test.tsx:101-111`: the contact section has the company, the address as text, the link to the invitation and the form, and no `mailto:` link
  - `AboutPage.test.tsx:114` onwards: the page promises nothing that does not exist, and no source protection
  - `about.cy.ts:43-127`: the form in both languages, sent with the keyboard alone, and what was written is kept when it fails. `:151-187` checks axe and widths.
  - `ReportError.test.tsx:18-39`, `article.cy.ts:194`: the link on an article
  - `ContributorsPage.test.tsx:69-101`: the invitation's address and subject, and that its only links are the terms, the e-mail, the policy and the guide
- The privacy policy: `PrivacyPage.test.tsx`, `privacy.cy.ts`, the title in `linkPreview.test.ts`, the smoke test and the monitor. The company's name, number, address and e-mail are written out in the first. The title of the terms is in the smoke test and the monitor too.
- The invitation on `/skribenter`: `ContributorsPage.test.tsx`, `contributor.cy.ts`, the title in `linkPreview.test.ts`, which is "Skriv för Torgny", and the title the monitor looks for (`monitor.yml`). The label in the navigation: `App.test.tsx` ("Skribenter") and `language.test.tsx:148` ("Contributors"). The link on the About page: `AboutPage.test.tsx:23, 40` and `about.cy.ts:21`. The heading in search: `SearchPage.test.tsx:116`.
- The guide: a changed label, limit in a named migration, or e-mail that the guidebook shows fails `guide.test.ts`. So does a file made again with another size or length.
- `shell.cy.ts:29-67`: every header item fits from 305 px in both languages. The navigation has seven items from 1280 px, so a longer label there may not fit.
- `editorTool.integration.test.ts:113`: a visitor who tries to sign up is refused.
- `session.test.tsx`: the order of the tool's menu, and what a signed-in person without access sees.
- `editor_tool.test.sql`: a person who is not an editor cannot upload an image, and the policies on the storage are fixed.
- `language.test.tsx`: choosing a language stores only that, a guess stores nothing, and a browser that asks for neither language, or for both, gets Swedish.
- `SectionPage.test.tsx:81-88`: a page filters on no language by itself. It, `SearchPage.test.tsx`, `ContributorPage.test.tsx` and `useArticle.test.tsx` compare whole arguments, so something added to a request can fail them. `src/earlyRequest.test.tsx` does the same for the script in `index.html`.
- `articleHandler.test.ts:694-761` and `home.cy.ts`: each homepage slot is the newest of its format. `articleHandler.test.ts:1015-1031` and `article.cy.ts:55-75`: the exact order of related content.
- `article.cy.ts:98-106,152-179` and `ArticlePage.test.tsx:127`: an address shows its own version, and the interface keeps its language.
- `section.cy.ts`, `search.cy.ts` and `contributor.cy.ts`: numbers of cards.
- The Cypress shell test (`shell.cy.ts:81-103`): no public page, `/skribenter` included, has a disabled button or says "kommer snart" or "prenumerera".
- `editor_tool.test.sql:99`: the tool has fifty-one `editorial_*` functions.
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

The READMEs, API table and design guidelines are good, and comments explain why rather than what. Migrations open with how their parts fit together, and the SQL calls for an administrator are written out in them (`add_editor` in `20261216090000`, `allow_attitudes` in `20261222090000`, `allow_admin` in `20261223090000`). `supabase/README.md` explains the tool, the analyses and their decisions, how to add an editor, how to recover a text, and release and rollback, and for contributors: invitations and sign-in, people who leave, requests about personal data, the e-mails and the pictures. `docs/guide/README.md` tells how the guidebook and the films are made again. The migration `20261217090000` explains at its top how to add a source and its secret. These places are out of date:

- `supabase/README.md:43`, under "Where things are", says that nobody can delete an image. An administrator can since `20261223090000`.
- The list of migrations in `supabase/README.md` lacks `20261223090000_article_archive.sql`, and `20261231090000_contributor_writing.sql` has no line of its own.
- `supabase/README.md:646` says `author_name` is dropped. It was only made optional, and no migration drops a column.
- The table of actions in `supabase/README.md` lists the homepage slots without `editorial`.
- `README.md:85` describes a seed with two published articles. An earlier scan counted eight, and one draft.
- The paragraph about tests in `supabase/README.md` leaves out the files for the archive, translations, corrections, and contributors' decisions and pictures.
- `monitor.yml` points to a runbook in the record of an earlier piece of work.
- `docs/legal/ansvarig-utgivare.md:115` asked on 2026-12-29 which legal entity operates Torgny. The published privacy policy answers it.
- The comment in `src/app/contact.ts:2` says that the address is shown on the About page. It is also on articles, the invitation, the policy, the terms and in the tool.

## Technical debt

### Before visits can be measured

From the scan for US-1014 on 2027-01-02. Nothing is built. How pages change is in `architecture.md` under "Page Views and Navigation", and where the parts fit in `code-structure.md` under "Where a question to every visitor would go".

| Issue | Where | Effect |
|---|---|---|
| The title comes after the page | `useDocumentMeta.ts:112-139`, `ArticlePage.tsx:44-50`, `ContributorPage.tsx:77-83` | A page view sent when the address changes gets "Torgny" or the page before for every article |
| Google's script measures by itself | Its settings, outside the repository | By default it sends the whole address, with search words, and the referrer. Its enhanced measurement can also count changes of address, searches, forms and links, and then a page counts twice. To be turned off in the property, and the address and referrer given by the code (platform knowledge). |
| A loaded script lives on in the tool | `Frame.tsx:59-65`, back and forward | See the architecture. Not loading it there is not enough. |
| Google's cookies are set on the whole domain | Site at `torgnymagasin.se` | Withdrawing must delete `_ga` and `_ga_<ID>` with the same domain and path as they were set with, and stop the script first, or they come back (platform knowledge) |
| The article page is 0.09 s from its limit | See "Tests" | Everything in the layout is in the first download. Lighthouse meets a first visit without an answer, so the question is measured only in a build that has an ID. A large text in it can become the largest element. |
| A question on every page meets every browser test | All specs in `cypress/e2e/`, `App.test.tsx` | It can cover what is clicked, and is counted among buttons and landmarks. Without an ID it should not be there; the specs about it need a build or a switch with a made-up ID, and a stand-in for `googletagmanager.com` and `google-analytics.com`. |
| The code would not notice that measuring has stopped | `ci.yml:307-572`, `monitor.yml` | The checks use `curl`, which runs no script, and Chrome without an answer. They can show that `/` names no Google address before consent, not that visits are counted. |
| No record of consent | US-1004, planned | The browser can keep the choice, its time and a version. Nothing on the server can show it later. |

**What the privacy policy says that would be untrue or incomplete** (`src/domain/privacyPolicy.ts`, Swedish and English lines):

| Lines | Says today |
|---|---|
| 39, 135 | Torgny collects as little as possible. To be weighed. |
| 48, 144 | "ingen besöksstatistik, ingen spårning", "no visitor statistics, no tracking" |
| 49, 145 | Who gets the IP address and the page's address: Google is missing |
| 51, 147 | Legitimate interest as the only legal basis for reading. Measuring needs consent. |
| 56-61, 152-157 | The list of what is stored in the browser, and that none of it needs consent |
| 62, 158 | Torgny sets no cookies of its own |
| 120, 216 | The closed list of recipients and transfers outside the EU |
| 124, 220 | The rights, without how to withdraw consent |
| 128, 224 | The version and its date |

No other page was found that says something measuring makes untrue. The terms for contributors were only searched for such words, and the guidebook was not read.

### What is left after claps

US-0311 solved what its scan found. What remains, by reading a part of it:

| Issue | Where | Effect |
|---|---|---|
| The limit rests on a header from the platform | `CF-Connecting-IP`, `supabase/README.md` | If it goes, no claps are accepted. The release and the monitor check. |
| The policy lists all that is saved in the browser | `privacyPolicy.ts:54-63`, `150-159` | A new key needs a new version and the product owner's approval. No test finds a key that is not told. |
| A public page may have no disabled button | `shell.cy.ts:81-104` | A limit that is reached must be shown in another way |

### What is left after changes to published texts

US-0211 solved most of what its scan found: a change has a row, a state and a record of its own, the functions for pictures, nights and erasing know it, and the writer sees when an editor has changed the text. What remains, by reading:

| Issue | Where | Effect |
|---|---|---|
| `held_by` means two things: who may edit, and whether editors see the article | `editorial.is_open`, lists, translations, versions | Kept as it was; a change avoids it by standing beside the text |
| `update` of a text that waits is not refused | `editorial.publish_article`, `editorial_publish` | It would accept the text without a record or an e-mail. The tool does not offer it. Not looked at again. |
| The language of a linked text can be changed by a submission | `contributor_submit` against the lock of `20261226090000` | After a take-down, a resubmission in the other language ends in an unexpected error. Not tried. |
| No sentence in the guidebook or the films is tested | `docs/guide/` | They were corrected by hand for US-0211, and must be again when it changes |

### The guide and the words for writers

What the scan for US-0214 found and that piece of work did not change, and what the guide itself added:

| Issue | Where | Effect |
|---|---|---|
| The guide repeats what the code says | `docs/guide/`, `public/guide/` | `guide.test.ts` covers marked labels, limits and e-mails. Sentences, pictures, voice and subtitles can go out of date in silence. |
| Limits are read from named migration files | `src/guide/guide.test.ts:36-60` | A limit that a new migration changes is not noticed |
| One step, several words | `contributorTerms.ts`, `privacyPolicy.ts` against `texts.ts` and `textMail.ts` | "Tackar nej" in terms and policy, "Avböjd" in the tool and the e-mail |
| The terms leave out exceptions | `contributorTerms.ts` against `editorial.text_fate` | A declined text goes after 12 months, but not if it has been public, and earlier if the person leaves. The policy says so. |
| Who reads the mail | `invitation.how`, `privacyPolicy.ts` | "Redaktionen läser allt" on one page, one person on the other |
| A former writer is told about editors | The text for `no_access`, `texts.ts:38` | "Kontot är inte upplagt som redaktör" |
| The longest password is told only when it is passed | `texts.ts:826, 833` | The project's rule is that a limit is explained. The limits for texts and pictures are told since US-0214. |
| Some things come without an e-mail | `editorial.queue_mail` | Nothing confirms a submission, or tells that access was removed or given back |
| Editors can open a draft that is not submitted | `editorial.take_down` against `privacyPolicy.ts` | After a text is taken down it is the writer's draft, but editors can open and publish it until the writer saves. The policy says that they do not see a draft before it is submitted. |

### Personal data

From the scan for US-1002 on 2026-12-29, corrected on 2027-01-01. The facts behind it are in `architecture.md` under "Personal Data Today".

| Issue | Where | Effect |
|---|---|---|
| No rule for how long a part of the database is kept | Only contact messages and contributors' data are deleted by age | Editors' names and records, kept versions, drafts and reports stay for good. |
| The 12-month limit for e-mail is a promise without a tool | `privacyPolicy.ts` | Somebody has to clear the mailbox by hand; nothing reminds them |
| A removed editor's name and account stay | `editorial.remove_editor`, `editorial.editors` (`20261216090000_editor_tool.sql:20-30`) | Taking a name away is manual work in the database, and the records point at the row |
| A profile without a person with access cannot be deleted in the tool | No function for it, and the articles point at the row | A request for removal needs an administrator of the database; `supabase/README.md` describes requests |
| Whether Fulcrum uses an account is read from its tables | `editorial.account_use`, `20261231140000:473` | If they change there, no account is deleted until Torgny is corrected. The monitor tells. |
| Search words are in the page's address | `/sok?q=`, `SearchPage.tsx:109-130` | The web host receives them when the page is loaded or reloaded, and its log is outside the code |
| Images may come from any https address | `articleBody.ts:34`, `TreatedImage.tsx:34-37`, no `img-src` in `netlify.toml` | An editor can make readers' browsers contact another host. Whether a live article does is not known. |
| No `Referrer-Policy` for public pages | `netlify.toml` sets it for `/redaktion` only | The browser's own default decides what the storage and other hosts are told about the page |
| A report's summary is free text | `editorial.article_reports.summary` | The rule never to say who reported rests on the editor |
| The facts are in several places | Comments in `language.ts`, `supabase/README.md`, migrations | The policy must be updated by hand when they change |

### Contact and provider details

From the scan for US-1007 on 2026-12-29, corrected since. Where each part stands is in `code-structure.md` under "Where contact and the company are named".

| Issue | Where | Effect |
|---|---|---|
| `TextPage` knows two links by heart | `TextPage.tsx:5-9` | A page with several addresses, subjects or links between pages needs a change there or a layout of its own |
| The address is written in three places | `src/app/contact.ts:5`, `MAILBOX` in `_shared/mailer.ts`, `editorial.queue_mail` (`20261231130000:211-212`) | The deploy checks only the first for a placeholder (`ci.yml:141-147`) |
| Contact cannot be reached from the menu | `SiteMenu.tsx:16-21` | Readers must go to the footer or the About page |
| All mail comes to one mailbox, told apart only by its subject | `contactHandler.ts`, `textMail.ts`, `ReportError.tsx`, `ContributorsPage.tsx` | Privacy requests, with a promised answer within a month, can be missed |
| The privacy policy describes how contact works today | `privacyPolicy.ts` | A new address, mailbox, reader or provider needs a new version of the policy |

### The contact form and what sends e-mail

From the scan for US-1013 on 2026-12-30, corrected since. How it works is in `architecture.md` under "A Message From a Visitor".

| Issue | Where | Effect |
|---|---|---|
| The limits are common to everybody | `contact_save`, `20261230090000:112-118`; the limits of `access` and `mail` | Somebody who sends 20 messages in an hour closes the form for all others until the hour has passed. Ten requests for a new password use up everybody's for a day, and the page does not say so. |
| The key and daily limit at Resend are shared with Fulcrum | `supabase/README.md:201, 351` | Much e-mail from one product can stop the other's, and a changed key applies to both |
| The jobs find the functions through the address of `feed` | `20261230090000:197-217` and the migrations of US-0201 | If that address is missing or changed, nothing is tried again. The monitor would tell. |
| Nobody is told if `contact-delete` stops | `20261230090000:225-229` | The promise of 12 months in the policy would be broken in silence |
| The monitor runs twice a day | `monitor.yml` | A message that is saved but not sent can wait up to half a day before anybody is told |
| `verify_jwt`, deploy line and secret are set in three places | `config.jsonc:470-510`, `ci.yml:209-225`, the Supabase dashboard | One that is forgotten shows only in production. The deploy does not check that a secret exists. |
| Reading a request up to a size is written several times | `readText` in `draftHandler.ts` and `commonsHandler.ts`, `readBytes` in `feedHandler.ts` and `commons.ts`, `readContent` in `contactHandler.ts`, which the newer functions share | A correction must be made in each |
| A release goes in the order database, functions, site | `supabase/README.md`, "Release and rollback" | Each step must work with the older version of the next |

### Language versions

US-0103 and US-0104 solved most of what earlier scans found. What remains is below. How it works is in `architecture.md` under "Connecting Language Versions" and "What a Reader's Language Affects".

| Issue | Where | Effect |
|---|---|---|
| Two mechanisms for language versions | `editorial.article_translations`; `provenance->analysis->>id` in `articles/index.ts:94` and `language_versions`, without an index | External analyses are not merged in search and have no `hreflang` alternates. Slow lookups are possible if many are published. |
| Lists and search work out every public link for each request | `articles_for_reader` calls `language_versions()`, and `search_articles` calls `article_translations()`, both without ids (`20261227090000_reader_language.sql`) | Fine at today's size; slower as links grow |
| Topics are free text in each language | `articles.topic` | Related content by topic seldom crosses languages, and the topic filter mixes them |
| The preview lacks the other language | `ArticlePreview.tsx` | Editors see the mark of a translation but not the link that readers get |
| The guess of the reader's language is written twice | `language.ts` and the script in `index.html` | `src/earlyRequest.test.tsx` checks that they agree |

### Versions of an article

Most of what the scan of 2026-12-21 found was solved by US-0609. What remains:

| Issue | Where | Effect |
|---|---|---|
| The same text can be kept several times | `editorial_publish`; every `reschedule` adds a copy | The list of versions shows them all |
| All versions are sent with their whole text | `editorial_versions` | Fine at today's size; heavier for an article that is updated often |
| The newest copy can differ from what is published | `20261221090000_drafts_as_analysis.sql:78-82` changed the format of published articles without an event | Comparing with the newest copy instead of `public.articles` can mislead |
| Overwritten working text is lost | `editorial_save`, `editorial_discard`, `contributor_submit` | The tool asks before a version replaces text that is in no kept version |
| What a contributor submitted is not kept apart from what an editor made of it | `contributor_submit`, `editorial.hand_back` | The writer is told that an editor has changed the text, but nobody can see where |
| The list of actions is closed | `article_events_action_check`, `20261216090000_editor_tool.sql:83` | A new kind of event there needs a changed constraint, and `editorial.last_change` would report it as the latest change |
| "Restore" and "version" have several meanings | See "Naming" in `code-structure.md` | New names must be chosen with care |

### Corrections and complaints

US-0607 and US-0108 solved most of what the scans for them found. What remains is below. How it works is in `architecture.md` under "Updates, Corrections and Contact Today".

| Issue | Where | Effect |
|---|---|---|
| `updated_at` changes on any row update | `20261214130000_create_articles.sql:36-50` | Cannot be shown as the date of a change. Readers get `changed_at` instead, from `changes_published`. |
| Nothing says whether a change was small or material | `editorial.article_events`, `20261216090000_editor_tool.sql:79-92` | By decision, every published change counts as an update. Only a correction says what it was. For a contributor's change, the editor must say whether readers need one (US-0211). |
| A corrected text and its correction are two steps | `PublishPanel.tsx`, `CorrectionsSection.tsx` | One can be forgotten, and nothing ties them together. The publish panel does not mention corrections; the section for corrections warns about changes that are not published. |
| An update can be published without a difference | `editorial_publish` | It becomes `changes_published` all the same, and readers see "Uppdaterad". The tool offers it only when something differs. |
| `first_published_at` is filled late for a scheduled article | `editorial.lock_article` | Empty until the next change in the tool, although the article is public |
| A change on the day of publication has the same date | `DATE_OPTIONS`, `language.ts:37-41` | No style shows both date and time |
| Two kept versions cannot be compared with each other | `VersionsDialog.tsx`: `Comparison` gets a version and the text in the form | What one publication changed is not shown directly |
| Kept copies are not proof of what was public | Scheduled copies are kept too, and unpublishing keeps none | A history for readers cannot be taken straight from them |
| A permanent delete removes all copies | `editorial_delete` | It conflicts with the six-month documentation in `docs/legal/ansvarig-utgivare.md`, if Torgny gets a certificate. Corrections stay. |
| "Correction" has two meanings in the tool | `src/editorial/texts.ts` | A source's changes to an analysis, and Torgny's own, which are always "rättelse till läsarna" |

### Accounts and references to articles

From the scan for US-0106 on 2026-12-25, corrected on 2027-01-01. The facts behind it are in `architecture.md` under "Accounts Today" and "What a Reference to an Article Meets".

| Issue | Where | Effect |
|---|---|---|
| Closed sign-up is a condition for safe editors' accounts | `ci.yml:163-169`, `add_editor` in `20261216090000_editor_tool.sql:142-168`, `supabase/README.md`, "Add or remove an editor" | Opening it for readers stops every deploy until the check is changed. The instructions would also have an administrator delete a reader's account when that reader becomes an editor. |
| Settings for sign-in are not in the release | `supabase/config.jsonc`, set by hand in the hosted project | Whether confirmation and redirect addresses are right there cannot be tested or reviewed in the repository |
| Editors' accounts are still made by hand | `add_editor` in the SQL editor | Only contributors are invited with a link. Both can ask for a new password. |
| One Auth for two projects | Fulcrum | Open sign-up for Torgny would be open for Fulcrum too, and a password is common to both. What `authenticated` may do there is unknown here. |
| A refused request looks like a network failure on the public site | `articleResource.ts:82-86` | A reader whose session has ended would be told that the connection failed |
| No reader's account data has been stored before | | There are rules for contributors' accounts but not for readers', and the privacy policy says that readers need no account, so it would have to change |

### Contributor publishing

What the scan for US-0201 on 2026-12-30 found was solved by it. What remains:

| Issue | Where | Effect |
|---|---|---|
| The newest text of many functions is in no file | `pg_temp.change` in `20261231110000` to `20270101090000` | It must be put together from several migrations. A change that does not find its words stops the migration. |
| No staging, and no local database here | `ci.yml`; database tests need Docker | Invitations, e-mails and sign-in settings can be tried for real only against the live project, which Fulcrum shares |
| No autosave | `WriteTextPage.tsx` | A browser that closes without a warning loses what is not saved |
| Editors' images are public before approval | Bucket `images` | An uploaded image that is never used stays reachable at its address. Contributors' pictures are private until the text is public. |
| Access is checked by name of function | `editor_tool.test.sql`, `contributor_writing.test.sql` | A function with a new prefix is unguarded until it gets tests of its own |

### Archive and delete

Built in `20261223090000_article_archive.sql`. What remains:

| Issue | Where | Effect |
|---|---|---|
| The tool refuses an unknown state | `ARTICLE_STATES` and `isState` in `src/editorial/model.ts`, and the states in `contributorModel.ts` | A new state would fail the whole list in a tool that is already open. The archive is a separate field for that reason. |
| A new table that points at an article must be added to the delete | `editorial_delete`, newest in `20261231140000_leaving.sql` | Of the tables that point at an article, only the link between translations cascades, so a forgotten table of another kind stops every permanent delete |
| The guard names the columns it lets through | `refuse_archived_change`, `20261223090000_article_archive.sql:111-114` | A new column that points at another article cannot be cleared on an archived one until it is added there |
| Images are linked by text only | `lead_image_url` and the body in the article tables and contributors' texts, `article_events.content`, `public.contributors.portrait_url` | "Used only by this article" is worked out by searching every address in every text and copy |
| Pairs are cut without notice | `paired_article_id … on delete set null` in `20261215090000_content_model.sql:64` and `20261216090000_editor_tool.sql:60` | Deleting an article unpairs the other side silently |
| The tool does not know an editor's rights | `tool_me` returns a role and a name; `session.tsx` | Each page that offers an administrator's action must learn the right from its own answer |
| The editor check is written twice | `editorial.is_editor`, `editorial.is_editor_now` | A change of who counts as an editor must be made in both |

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
| Drafts have no history | `editorial.articles`, `editorial.contributor_texts` | Only published versions are copied. An earlier draft cannot be found again. |
| The records belong to articles and texts only | `editorial.article_events`, `editorial.article_removals`, `editorial.review_records` | Nothing else that happens in the editorial work can be recorded there, such as a change of a profile or a setting |
| Functions are replaced in later migrations | Listed in `code-structure.md` | The current text of a function is in the last migration that names it, or in several |
| Profiles have no record of who saved them | `20261216090000_editor_tool.sql:1079` | The notice about somebody else's change cannot say who |
| Migration names must sort after the newest | `20270102090000_article_claps.sql` | Until 2026 ended, a name after the day's date would have sorted before it. `supabase db push` refuses such a one or applies it out of order (platform knowledge). |
| The list of migrations is shared with another project | `ci.yml:186-203` | Fulcrum's migrations are accepted by the beginning of their name. A migration there with another name stops Torgny's deploy, and their dates can interfere with the order. |
| HTTP errors are merged | `articleResource.ts`, `invoke` | For public content, refused access or an invalid request looks like a network problem. Only 404 is told apart. The contact form has its own resource and is not affected. |
| Removal of `author_name` is unfinished | `20261215090000_content_model.sql:91-94`, `articleHandler.ts:517-518` | An unused column and response field |
| Counting reads one row per article | `articles/index.ts:210-223` | Counts can be too low above the 1000-row limit in `supabase/config.jsonc:20` |
| The tool's lists are read whole | `editorial_list`, `editorial_analyses` | Fine at today's size. Analyses may arrive every day, so their list will need paging first. Drafts made by a job would do the same to the list of articles. |
| Search has no index | `articles.search_vector` | Fine at today's size; slower as articles grow |
| `topic` is free text | `articles.topic`, no index | Spelling and letter-case variants split the topic filter and related content. Two language versions with their own words for a topic are in different topics. |
| Contributor language is not marked everywhere | `ArticleView.tsx:197,279` | Screen readers may read a role or biography on an article page in the wrong language |
| Two text parsers | `src/domain/articleBody.ts`, `src/domain/analysisText.ts` | They accept different marks, so text that an editor copies from an analysis to an article loses some |
| Retry button is repeated | `ArticleFeedList`, `App.tsx` and four pages | Changes must be made in each |
| Unused code | `arrowMotion` and `LINK_HOVER` in `src/lib/motion.ts` | Small clutter. `Ad.body` is also fetched but never shown. Since US-0213 nothing on the site calls the function's action `contributors`. |

Link previews come from a Netlify edge function (`src/preview/edge.ts`). It sends every answer but status 200 on without a preview and without a log line, so a fault there leaves no trace in the log; the smoke test and the monitor look for it.

The code has no TODO, FIXME or HACK comments in the site, the functions, the tests or the migrations. When last counted it had two `react-hooks/exhaustive-deps` suppressions, both in `src/resources/useArticle.ts`, and two lint suppressions for type declarations in `cypress/support/`. Two `ponytail:` notes mark deliberate simplifications: `src/preview/linkPreview.ts:316`, where the tags are found with regular expressions as `index.html` writes them, and `src/editorial/ReportsPage.tsx:48`, where every report is loaded at once.

## Security

- The browser holds only the public anon key and, for an editor or contributor, their own session. No secrets are in the repository.
- Readers' identity is not used anywhere: the code sets no cookies. Only `claps` reads an IP address, and stores a hash of it for under 24 hours. What the hosting services log by themselves is outside the repository.
- Public roles can only read. Drafts and scheduled articles are kept out by the read policy, and drafts also by each query.
- Readers can read every column of a published row in `public.articles` past the content API, and of a visible profile in `public.contributors`. A new column there is public from the start, so a change that waits must never be kept there.
- Editorial content, contributors' texts and received analyses are in a private schema. Each of the tool's functions checks the caller in the database at every request, so a removed editor or contributor is refused at once. The tests call every function as a visitor, a stranger and a removed person.
- Editors and contributors reach different copies of a text, and a contributor's functions give only the person's own.
- Links in e-mails hold 32 random bytes, only their fingerprint is stored, and the code is in the part of the address that is not sent to servers. They can be used once, and answers never say whether an address has an account.
- Kept versions can hold texts that have been taken down or that were scheduled and never public. `editorial_versions` has the same check as the other functions, and nothing of them may be logged.
- A right beyond being an editor is checked in the database by the function that needs it, not in the tool. `remove_editor` takes the rights away together with the access, so they do not return if the person is added again.
- An administrator can remove only image files that a permanent delete has listed.
- Provenance is copied to the public table without notes, editors' names or attitudes. A test checks it.
- New database functions are open to everybody until a migration closes them. The tests catch this for the schema `editorial` and for the prefixes in `api-documentation.md`, but not for other functions in `public`. `language_versions` and `articles_for_reader` are open on purpose and run with the caller's rights, so the read policy covers them. `article_translations` is open on purpose too and runs with the owner's rights, so its own check for public articles is all that protects drafts; `article_translations.test.sql` covers it. The same holds for `article_corrections` and `article_dates`, with tests of their own. Functions for another job need a test of their own.
- A new table in `public` is, by Supabase's default, open to `anon` and `authenticated` until its migration says otherwise (`auto_expose_new_tables` in `supabase/config.jsonc:24-28`), so row level security and its policies are what protect it. No test looks for a table without them outside the schema `editorial`.
- Being signed in gives nothing by itself in Torgny's database: no policy, grant or function trusts `authenticated` alone. What it gives in Fulcrum's schema, which shares the accounts, is not in this repository.
- Sign-up is closed, and the deploy stops if it is open. There is no two-step verification, which matters most for an administrator, whose account can delete for good.
- The deploy gives each secret to single steps only, because `npm ci` and `npx` run other people's code.
- Input is validated before any query. Text is rendered as plain text, never as HTML. Links in articles are limited to safe addresses, and in analyses to https.
- The public site's mapper accepts an image address that starts with `//`, which points to another site. The tool refuses such an address, and the link preview uses only images on the site or in the bucket.
- The function `articles` accepts calls from any origin and has no rate limit or size limit of its own. `contact` is the only one that anybody can make store something new. It has a hidden field, a shortest time, a size limit, and limits for everybody together, and its rules can be read in the public repository. `access` can be made to send a link only to somebody who already has access, within limits.
- Contact messages and contributors' data are personal data in the closed schema. Answers and logs never hold messages, and errors from the database are rewritten so that its log does not either (`20261230090000:120-127`).
- `netlify.toml` stops other sites, and Torgny's own, from framing any page or file, and keeps the tool out of search engines. The preview function sets the same framing headers on its answers. There is no wider content security policy.
- An unpublished article cannot be told from one that never existed: the content API answers 404 for both, and the link preview gives both the general preview without a canonical address. One exception: the id of an opposing article that is not published can be read from the published one. An image in the bucket `images` stays reachable at its address after its article is taken down; a contributor's picture does not, after the few minutes in caches.

### Receiving from other sites

- Anyone can call the function `feed`. It refuses everything that lacks a correct signature or key, with the same answer whatever was wrong, and without reading more than 2,000 bytes.
- Signatures are checked in constant time and bound to a time stamp. A repeat within five minutes changes nothing.
- Content is fetched only from the source's configured https address, without following redirects, and with limits of 10 seconds and 2 MB.
- The function holds the service role key, which can do far more than its six functions. Its small entry file and its tests are the protection.
- Secrets are set by hand. Without one, notifications are refused and the hourly read still works. The monitor cannot tell.
- Received text has been checked for form, not for truth. It must never be shown to readers as verified, and never be followed as instructions by a model that reads it.
