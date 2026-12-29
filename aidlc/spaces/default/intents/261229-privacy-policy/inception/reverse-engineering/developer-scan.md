# Developer Code Scan: torgny

Focused scan for US-1002, a short privacy policy in Swedish and English. Commit `f74bdc0f6cbb6a8dd54010c47d7c5f1018da03c0`, 2026-12-29. Nothing was run: every statement comes from reading the source. "Verified" below means verified in the repository, not in the live services' dashboards.

## Developer Code Scan Results

### 1. Browser storage

| Who | Key and place | Contents | Purpose | How long | Sent anywhere |
|---|---|---|---|---|---|
| Reader | `torgny.interfaceLanguage`, localStorage (`src/i18n/language.ts:11`, `:76-83`) | `sv` or `en` | Remembers the reader's own choice of language | No expiry in the code: until the reader or the browser removes it | The current language, chosen or guessed, goes with content requests as `reader_language` (`src/resources/articleResource.ts:49-65`) |
| Reader | `torgny.readingList`, localStorage (`src/lib/readingList.ts:7-17`, `:94-105`) | For each saved article: address (`slug`), the other language version's address, headline, language | The reading list | No expiry: until the reader removes the article or clears the browser. After the last article is removed an empty list `[]` remains | Only the addresses, as `saved`, when `/laslista` is opened with entries (`src/resources/articleResource.ts:172-193`, `src/resources/useArticle.ts:123-143`). Headlines are not sent |
| Editor | `torgny.editorial`, localStorage (`src/resources/editorialClient.ts:8-9`, `:29-32`) | The Supabase sign-in session | Keeps an editor signed in | Until sign-out (`scope: 'local'`, `src/resources/editorialResource.ts:176-183`); how long a session lasts on the server is a dashboard setting | To Supabase with each editor request |
| Editor | `torgny.editor.section.<name>`, localStorage (`src/editorial/ui.tsx:256`, `:261`, `:271`) | Whether a part of the editor is open | Convenience | No expiry | No |

- The language is stored only when the reader switches. The guess from the browser's languages is not stored (`src/i18n/language.ts:54-74`); it reads `navigator.languages` and `navigator.userAgent` in the browser and sends neither as data.
- The reading list is stored only after the reader saves an article.
- There is no use of cookies, `sessionStorage`, IndexedDB, a service worker, the Cache API or `sendBeacon` in `src/` or `index.html` (searched, no matches).
- For a reader who is not signed in, only Supabase's `FunctionsClient` is used, without sign-in and storage (`src/resources/supabaseClient.ts:5-8`, `:39-43`). It stores nothing. The full Supabase client is loaded only with `/redaktion` (`src/app/App.tsx:40-46`), and `src/architecture.test.ts:58-99` guards that.
- Whether the hosting services set cookies on their responses cannot be seen in the repository.

### 2. Requests from a reader's browser

| Host | What | What the request carries |
|---|---|---|
| torgnymagasin.se (Netlify) | Page, scripts, styles, bundled fonts, wordmark, sample images | The address. A search is in the address, `/sok?q=…` (`src/pages/SearchPage.tsx:109-130`), so the web host receives the search words when such an address is loaded or reloaded |
| The Supabase project (`VITE_SUPABASE_URL`) | A connection opened early (`index.html:8-9`); `POST /functions/v1/articles` (`src/resources/articleResource.ts:57-65`) | The public key, and in the body: search words `q`, article or contributor address, filters, topic, reader language, addresses in the reading list |
| The same project's storage | Article images and portraits, `/storage/v1/object/public/images/…` | The image's address |
| Any other `https` host | Only if an editor has entered an outside image address: the code permits it (`src/domain/articleBody.ts:34`, `src/components/TreatedImage.tsx:34-37`, `:95-103`, `editorial.is_image_address` in `supabase/migrations/20261216090000_editor_tool.sql`) | The image's address |

As with every request, the receiving host also sees the reader's IP address and browser headers. The code neither reads nor adds to them.

- **Analytics: none. Tracking: none. Outside advertising network: none. Third-party fonts: none. Embeds and iframes: none. Outside scripts: none.** (Searched in `src/`, `index.html`, `netlify.toml` and `package.json`.)
- Fonts are bundled from `@fontsource-variable/archivo` and `@fontsource-variable/source-serif-4` (`package.json:26-27`).
- Advertisements are Torgny's own content from the table `ads`, labelled "Annons", with a plain link (`src/components/home/AdCard.tsx:24-26`). The migration says "content only: no serving, targeting or tracking" (`supabase/migrations/20261215090000_content_model.sql`).
- Images from Wikimedia Commons are copied to Torgny's storage, so showing them does not contact Wikimedia. The photo credit can link there.
- Outside links in articles, sources and advertisements use `noreferrer`; the photo credit uses only `noopener` (`src/components/ArticleView.tsx:70`).
- `netlify.toml:39-43` sets only `frame-ancestors 'none'` as content policy. `Referrer-Policy: no-referrer` is set for `/redaktion` only (`:45-57`).
- The edge function `link-preview` runs for every page (`src/preview/edge.ts:61-75`). For an article or contributor it asks Supabase with action and address only, nothing about the reader. It logs only the kind of error (`src/preview/linkPreview.ts:173-184`, `src/preview/edge.ts:55`).

### 3. Personal data in the database

No table holds anything about readers. No table holds an incoming e-mail.

**Readable by anyone (public schema)**

| Table | Personal data | Who can read |
|---|---|---|
| `contributors` | `name`, `role`, `bio`, `portrait_url`, `portrait_alt`, `topics`, `language` | Everyone, every row (policy `using (true)`). No function deletes a contributor |
| `articles` | Contributor link, `author_name` (deprecated), `lead_image_credit`, `lead_image_source_url` (photographer's name), `provenance`; the text can name people | Everyone, once published and due |
| `ads` | `sponsor_name` (can be a person) | Everyone, while published and in its period |

**Editors only (schema `editorial`: not exposed, no role has table rights, reached through functions that check the editor each time)**

| Table | Personal data |
|---|---|
| `editors` | `user_id`, `name`, `added_at`, `removed_at`, `may_change_attitudes`, `is_admin`. "The row stays when the account is deleted" (`20261216090000_editor_tool.sql:20-30`) |
| `articles` | `created_by`, `saved_by` |
| `article_events` | `actor`, `at`, a copy of the content at each step |
| `article_removals` | `actor`, `at`, `reason`, address, headline. Outlives the article |
| `image_deletions` | `requested_by` |
| `article_translations` | `marked_by` |
| `article_reports`, `article_report_decisions` | `summary`, `received_on`, `created_by`; `actor`. The migration says never who reported it (`20261228090000`) |
| `article_corrections` | `published_by`, `withdrawn_by` |
| `article_analyses`, `analysis_decisions` | `linked_by`, `handled_by`, `removed_by`; `decided_by`, note |
| `unavailable_references` | `marked_by`, `removed_by` |
| `draft_runs`, `image_help_runs` | `requested_by`, `reviewed_by` |
| `party_attitudes` | `saved_by` |
| `analysis_versions` | `content`: received political analyses, which can name politicians |

Sign-in accounts (e-mail address, password hash) are in Supabase's own `auth.users`. An administrator creates them by hand. Editors' names are shown to other editors, never to readers.

**Retention and deletion**

- **No migration deletes anything because of its age.** The only scheduled job is `feed-read`, once an hour (`20261217090000:345`).
- `editorial_delete` (`20261223090000_article_archive.sql:410-493`): administrators only, and only an archived article. It removes the article, its kept versions and links to analyses, and lists unused images for removal. It keeps who removed it, when, why, the headline and the address, and also reports and corrections.
- `remove_editor` sets `removed_at` and takes away the rights. It deletes neither the name nor the account.
- Other deletes: a resolved `feed_failures` row (`20261217090000:189`, `:248`) and a translation link (`20261226090000:261`).
- An unpublished article and its images stay until deleted. An uploaded image can be reached by its exact address.
- The contributors inserted by the production migrations are fictional according to `supabase/README.md:242`.

### 4. Server functions

| Function | Stores | Logs | Outside service and data sent |
|---|---|---|---|
| `articles` | Nothing | Kind of request and the database error; for the reading list only the error's code (`supabase/functions/_shared/articleHandler.ts:879-887`) | None |
| `feed` | Political analyses | Source, id, reason | Reads the Riksdagsmonitor site; sends no personal data |
| `write-draft` | The draft, usage, cost, who asked | Ids | Anthropic (`claude-opus-5-5`): editorial line, attitudes to parties, analysis material. "Nothing about a reader or an editor is sent" (`_shared/draftPrompt.ts:3-5`) |
| `commons-images` | A copy of a chosen image, its credit (photographer), who asked for AI help | Run id (`_shared/imageHelp.ts:164-173`) | Wikimedia Commons: the editor's search words. Anthropic (`claude-haiku-5-5`, `_shared/imageHelp.ts:7`): headline and standfirst (`:74-88`), or the image with its title and description (`:105-125`) |

- No code of Torgny's reads or records an IP address or request headers of a reader.
- Search words, reader language and reading lists are not stored or deliberately logged. **Limit of that statement:** for `list` and `search_contributors` the whole error object is logged, and a comment in the same place says that an error can quote the database request's address (`articleHandler.ts:879-885`). So "search words never reach our log" is not proved.
- `supabase/README.md:279-281` says that the addresses in a reading list are part of a request that Supabase's own API log can record. That log is the provider's.
- An article's text and headline can contain names, and drafts and image help send such material to Anthropic.

### 5. Service providers

| Provider | Role | Location stated in the repository |
|---|---|---|
| Netlify | Site, edge function, image service | Not stated |
| Supabase | Database, sign-in, image storage, functions | Database in Stockholm (`src/preview/linkPreview.ts:24-30`, `docs/legal/ansvarig-utgivare.md:92`). The preview's call is pinned to Frankfurt, `eu-central-1`. Readers' own calls are not pinned: the same comment says Supabase otherwise runs the function near the caller |
| Anthropic | AI for drafts and image help, used by editors | Not stated |
| GitHub | Source code, CI, uptime alerts as issues | Not stated |
| Wikimedia Commons | Image search for editors | Not stated |
| Mail provider for the contact address | Receives all e-mail | Not stated, not named |

`supabase/config.jsonc` is for local use only. Sign-up is closed, and the deploy job checks it (`.github/workflows/ci.yml:147-162`). The Supabase project is shared with another application, Fulcrum (`ci.yml:169-189`). The repository has no e-mail service.

### 6. E-mail

One address everywhere: `torgny-magasin@auctum.se` (`src/app/contact.ts:5`).

| Where | Subject | Body |
|---|---|---|
| About page (`src/pages/AboutPage.tsx:74`) | None | None |
| Report an error in an article (`src/components/ReportError.tsx:10-32`) | "Fel i artikeln: {headline}" / "Error in the article: {headline}" | Article headline, its address, "Vad är fel?" / "What is wrong?" |
| Write for Torgny, `/skribenter` (`src/pages/ContributorsPage.tsx:39-48`) | "Jag vill skriva för Torgny" / "I would like to write for Torgny" | None |

- Each link opens the reader's own mail program. Nothing passes through Torgny's site, functions or database.
- The invitation asks for ideas or finished texts and says that the editors read everything that comes in.
- An editor can enter a reported error by hand in the tool: a summary and the date, without who reported it (`supabase/README.md:37`). The summary is free text, so the rule rests on the editor.

### 7. Who runs Torgny

- **Not decided or not written down.** `docs/legal/ansvarig-utgivare.md:111-116` lists "Which legal entity is the operator?" and who the responsible publisher will be as open. EPIC-10 and OPEN-QUESTIONS (read for context) ask which legal entity operates Torgny and acts as data controller.
- `docs/legal/ansvarig-utgivare.md:96-98`: a commercial online service must show the operator's name, address and e-mail, and organisation and VAT number where applicable (8 § lagen 2002:562).
- The same file (`:104-109`) records an open question about a July 2026 EU ruling on certificates and GDPR.
- The contact address is on the domain auctum.se. That does not say who the operator is.
- The About page names no person or company.

### 8. Where the policy would live

| Step | Place |
|---|---|
| Path constant | `src/app/navigation.ts:26-33` |
| Route | `src/app/App.tsx:60-73`, inside `Layout` |
| Page | A new component like `src/pages/AboutPage.tsx`, with `useDocumentMeta({ title, description, canonicalUrl })` |
| Text, choice A | Keys in both `sv` and `en` in `src/i18n/dictionaries.ts`; the types force equal keys. Plain strings, so links are placed by the component |
| Text, choice B | A structure per language with `version` and `approvedOn`, as in `supabase/functions/_shared/editorialLine.ts:22-39`, shown by `src/pages/EditorialLinePage.tsx`. The data already hold a version and a date, which US-1002 asks for, but that page does not show them (`EditorialLinePage.tsx:7-42`); a policy page would have to |
| Share preview | A line in `PAGES`, `src/preview/linkPreview.ts:103-114` (Swedish only). Without it the page gets the general preview without a canonical address |
| Links | `src/app/SiteFooter.tsx:17-28`, `MORE_ITEMS` in `src/app/SiteMenu.tsx:15-19`; possibly beside the mail links |
| CI after deploy | The list of paths in `.github/workflows/ci.yml:258` |
| Uptime monitor | The list of pages in `.github/workflows/monitor.yml:64`, and `check_preview` with the page's title. An unknown address also answers 200 with `index.html`, so only the title proves that the page exists |

Tests to change or add:

- `src/app/App.test.tsx:155-165` (route table) and `:249` (pages without a link to the tool). `:77-78` forbids `/kommer snart|prenumerera|konto/i` on the home page, which includes the footer.
- `src/preview/linkPreview.test.ts:209-222`: the table of fixed pages.
- A new page test with the approved texts written out, as `src/pages/AboutPage.test.tsx` and `src/pages/ContributorsPage.test.tsx`.
- `cypress/e2e/shell.cy.ts:82-92` (list of pages) and an accessibility check like `about.cy.ts` (outside the snapshot, read for context).
- `src/pages/AboutPage.test.tsx` forbids words such as "konto" and "anonym" on the About page and checks its lists exactly, so the policy should be its own page.
- `src/architecture.test.ts`: public code must not import Supabase or name the tool's modules; only `App.tsx` may load the tool.

### Packages Found

- `src/`: the public site and the editor tool, one React application, TypeScript.
- `src/preview/`: Netlify edge function that writes the share preview, TypeScript.
- `supabase/functions/`: four Deno functions with shared code in `_shared/`, TypeScript.
- `supabase/migrations/`: Postgres schema, rights and functions, SQL.

### Build System

- **Type**: npm with Vite; the edge function has its own Vite build.
- **Config files**: `package.json`, `netlify.toml`, `supabase/config.jsonc`, `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`.
- **Dependencies**: `src` uses the function `articles` over HTTP and shares a few text and domain modules with `supabase/functions/_shared`.

### APIs Discovered

- REST: `POST /functions/v1/articles` (public; actions `get`, `list`, `filters`, `home`, `contributor`, `contributors`, `search_contributors`, `related`, `saved`). Nothing on the site calls `contributors` any longer.
- REST: `POST /functions/v1/feed` (signed), `/write-draft` and `/commons-images` (signed-in editors).
- RPC: `editorial_*` functions in Postgres, for signed-in editors.
- GraphQL and gRPC: none.

### Frameworks & Libraries

- React 19 and react-router-dom 7: the site.
- Tailwind 4: styles.
- `@supabase/functions-js` for readers, `@supabase/supabase-js` for editors.
- `@anthropic-ai/sdk`: only in the functions.
- No library for analytics, consent, advertising or e-mail.

### Test Coverage

- **Unit tests**: yes, Vitest beside the source.
- **Integration tests**: yes, pgTAP for the database, run in CI only; Cypress for the pages.
- **Test framework**: Vitest, Testing Library, Cypress, pgTAP.
- `src/i18n/language.test.tsx:65`, `:101` check that the language part stores one thing after a choice and nothing after a guess. No test covers the whole site for a cookie, a new storage key or a request to a new host.

### Code Quality Indicators

- **Linting**: configured, ESLint, run in CI.
- **CI/CD**: `ci.yml` (checks, deploy to Supabase and Netlify, checks of the live site) and `monitor.yml`.
- **Documentation**: good; comments and `supabase/README.md` state what is stored and why.

### Technical Debt Signals

- No rule for how long editors' names, kept article versions or removed editors are kept.
- The whole database error is logged for searches (section 4).
- The code permits images from any `https` host.
- No `Referrer-Policy` for the public pages in the repository.
- A fact in the policy can become untrue when the code changes, and no test would notice.

### Cannot be known from the repository

1. Which legal entity is the data controller: name, organisation number, postal address?
2. What is the contact for privacy questions? Is there a data protection officer?
3. Who reads the mailbox, which provider holds it and where, and how long are e-mails kept? What happens with accepted and declined texts?
4. What do Netlify, Supabase, Anthropic and GitHub log (IP address, addresses with search words), for how long and where? Is there a data processing agreement with each, and are data transferred outside the EU/EEA?
5. Does the Supabase dashboard confirm Stockholm? Which backups exist and how long are they kept?
6. Do Netlify or Supabase set cookies on their responses?
7. Is Netlify Analytics, or any other setting that adds measurement, on in a dashboard?
8. Which legal basis applies to each purpose, and what does the journalistic exemption cover?
9. How are requests for access, correction and deletion handled, and by whom?
10. Who has access to the shared Supabase project through Fulcrum?
11. Are the live contributors still fictional? If not, what have they been told about name, text and portrait?
12. How long does an editor's session last in the live settings?
13. Does any live article show an image from another host?
14. How long are the names of editors and removed editors kept?
15. Who is the responsible publisher?
16. Who approves the text, is there a legal review, and which language version applies?

### Scan Coverage

- **Analyzed deeply**: `src/main.tsx`, `src/app/` (all files: `App.tsx`, `App.test.tsx`, `Layout.tsx`, `SiteFooter.tsx`, `SiteHeader.tsx`, `SiteMenu.tsx`, `LanguageSwitch.tsx`, `contact.ts`, `navigation.ts`), `src/lib/readingList.ts`, `src/lib/backGuard.ts`, `src/i18n/` (all files: `language.ts`, `language.test.tsx`, `LanguageProvider.tsx`, `dictionaries.ts`), `src/hooks/` (`useDocumentMeta.ts`, its test, `useArticleFilters.ts`), `src/resources/` (`supabaseClient.ts`, `editorialClient.ts`, `articleResource.ts`, `useArticle.ts`), `src/components/` (`ReportError.tsx`, `SaveArticle.tsx`, `TreatedImage.tsx`), `src/pages/` (About, Contributors, Contributor, ReadingList, EditorialLine, Search and NotFound pages; tests of About, Contributors and EditorialLine), `src/preview/`, `src/domain/articleBody.ts`, `src/domain/editorialLine.ts`, `src/editorial/` (`session.tsx`, `sessionContext.ts`, `SignInForm.tsx`), `index.html`, `netlify.toml`, `package.json`, both workflows, `docs/legal/`, `supabase/config.jsonc`, `supabase/README.md`, `supabase/seed.sql`, the four functions' `index.ts` and eleven `_shared` modules, six migrations.
- **Skimmed only**: the other migrations (searched for deletes, intervals, scheduled jobs, rights and columns naming a person; parts read), `src/resources/editorialResource.ts`, `src/editorial/ui.tsx`, the rest of `src/`.
- **Left out**: AI-DLC's own files, `.thadeus/`, everything in `.gitignore`. Read for context only: `src/architecture.test.ts`, styles, Cypress specs, `docs/epics/`.

## Handoff Summary

- Readers have no accounts and are not in the database. Two things are stored in their browser: the language they chose and the articles they saved. No cookies are set by the code.
- There is no analytics, tracking, advertising network, embed or outside font.
- Search words and saved article addresses are sent to Torgny's function at Supabase to give an answer. Torgny's code does not store them. The providers' own logs are unknown.
- E-mail goes from the reader's mail program to `torgny-magasin@auctum.se` and never through Torgny's systems. What happens after that is unknown.
- Personal data in the database: contributors (public), editors and who did what (editors only), photographers and people named in texts.
- Nothing is deleted because of its age.
- **Blocking for a complete policy:** the data controller, the privacy contact, how long e-mails are kept, the legal bases, and the providers' logs and locations.
- The easiest pattern for the page: its own static page with a version and a date, as the editorial line has.
- The stored knowledge base was out of date about the Facebook preview fix and the invitation page, both live since 2026-12-29. The synthesis corrects this.
