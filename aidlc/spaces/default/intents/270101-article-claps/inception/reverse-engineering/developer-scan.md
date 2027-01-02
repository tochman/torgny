# Developer Code Scan: clapping for an article (US-0311)

Focused scan on 2027-01-01 of commit `bd5c29c3082ac31959dea203a0bebb809a1ca498`. It reports facts and constraints. The story's "To decide" list is open, and nothing here decides it. Nothing was run, and the live site was not looked at.

Short file names: `articleHandler.ts`, `contactHandler.ts` and `contactRepository.ts` are in `supabase/functions/_shared/`, migrations in `supabase/migrations/`, pgTAP files in `supabase/tests/`.

## Developer Code Scan Results

### Scan Coverage

**Deeply analyzed** (read in full):

- Page and components: `src/pages/ArticlePage.tsx` and its test, `src/pages/PrivacyPage.test.tsx`; in `src/components/`: `ArticleView.tsx`, `SaveArticle.tsx` and its test, `ReportError.tsx`, `RelatedContent.tsx`, `ContactForm.tsx`, `StatusMessage.tsx`; `src/editorial/ArticlePreview.tsx`
- Shared browser code: `src/lib/readingList.ts`, `src/lib/motion.ts`, `src/hooks/useNearScreen.ts`, `src/i18n/language.ts`, `src/i18n/LanguageProvider.tsx`, `src/styles/app.css`, `src/domain/article.ts`, `src/domain/privacyPolicy.ts`, `src/architecture.test.ts`
- Calls: in `src/resources/`: `articleResource.ts`, `useArticle.ts`, `contactResource.ts`, `supabaseClient.ts`; `src/preview/edge.ts`, `src/preview/linkPreview.ts`, `index.html`
- Functions: `supabase/functions/articles/index.ts`, `supabase/functions/contact/`, `articleHandler.ts`, `contactHandler.ts`, `contactRepository.ts`, `contactMessage.ts`, `supabase/config.jsonc`
- Migrations: `20261223090000_article_archive.sql`, `20261227090000_reader_language.sql`, `20261228090000_article_corrections.sql`, `20261229090000_article_dates.sql`, `20261230090000_contact_messages.sql`, `20270101090000_published_changes.sql`
- Tests, stubs, release: `article_dates.test.sql`, `contact_messages.test.sql`, `cypress/e2e/reading-list.cy.ts`, `cypress/support/commands.ts`, `cypress/support/inMemoryRepository.ts`, `scripts/articles-stub-server.ts`, `.github/workflows/ci.yml` and `monitor.yml`, `netlify.toml`, `lighthouserc.json`, `package.json`, `vite.config.ts`, `cypress.config.ts`

**Skimmed** (parts, or searched): `20261226090000_article_translations.sql`, `20261231130000_after_the_decision.sql`, `20261231140000_leaving.sql`; `editor_tool.test.sql`, `leaving.test.sql`, `published_changes.test.sql`; `src/i18n/dictionaries.ts`; `supabase/README.md`; `cypress/e2e/article.cy.ts`, `shell.cy.ts`, `privacy.cy.ts`, `about.cy.ts`; `src/components/FormatFilter.tsx`; `src/domain/contributorTerms.ts` and `docs/guide/` (searched for reactions and statistics); all migrations (searched for grants, triggers and keys). The stories in `docs/epics/EPIC-02` and `EPIC-03` were read for US-0211 and US-0311.

**Left out unopened**: the pages in `src/editorial/` that US-0211 added or changed, and most of the rest of that folder; the functions `feed`, `access`, `mail`, `pictures`, `write-draft` and `commons-images`; `src/components/ArticleSources.tsx` and `ArticleLabels.tsx`; `src/styles/public.css` and `editorial.css`; `src/earlyRequest.test.tsx`; `src/guide/`; `assets/design/`. Statements about them come from earlier scans, or from searches.

### 1. The article page

`ArticlePage.tsx:25-33` puts four parts after each other:

| Order | Part | Language it is marked with |
|---|---|---|
| 1 | `ArticleView`, the `<article>` element | The article's |
| 2 | `SaveArticle`, with a key from the slug | The interface's |
| 3 | `ReportError`, an e-mail link | The interface's |
| 4 | `RelatedContent`, loaded near the end | The interface's |

Inside `ArticleView` (`ArticleView.tsx:505-542`): labels, kicker, headline, standfirst and image; byline with dates, reading time and language; the opposing side; the other language of an external analysis; the translation line and link; the statement about AI; the body; corrections; sources of an analysis; the analyses it builds on; the author box.

- There is no share button and no function that resembles claps. `ArticlePage.test.tsx:31-61` asserts that saving, reporting and related content are outside the article element.
- **Kinds.** Every kind uses the same page and the same end. What tells them apart in data is `origin` and `format` (`src/domain/article.ts:8-25`). An external analysis has no contributor, only its source in the byline. A perspective piece has `provenance.ai`. News is only the formats `notice` and `daily_briefing`; nothing marks an article as being about a serious event, which one open question in the story touches.
- **Not public.** Unknown, draft, scheduled, archived and deleted articles all give the same 404 and the not-found page (`articleHandler.ts:495-498`, `ArticlePage.tsx:50-53`).
- **The tool's preview** draws `ArticleView` only (`ArticlePreview.tsx:120`), and its type has no `id` (`ArticleView.tsx:22-31`). A part inside `ArticleView` shows in the preview; one beside it in `ArticlePage` does not.

### 2. How the data reaches the page

- `getArticleBySlug` posts `{action: 'get', slug}` (`articleResource.ts:145-147`). `index.html:14-53` sends the same request before the code is loaded, and the answer is used once, within 30 seconds, only when the body is identical (`articleResource.ts:81-98`). A changed body must be changed in both, with `src/earlyRequest.test.tsx`.
- **Two calls for each opening.** The Netlify edge function also calls `get` for the link preview, with a 1.5 second limit and no cache (`linkPreview.ts:171-203`, `253-255`; `edge.ts:60-61`).
- **No cache.** The `articles` function sends no cache header (`articles/index.ts:40-45`), so a number read there is always fresh and always costs a query. Only pictures are cached.
- `get` runs six queries in one `Promise.all` and a count (`articleHandler.ts:500-514`). If one fails, the whole article fails with 500. The story says that the article must show without the number.
- `useResource` in `useArticle.ts` has no polling or refetch. `RelatedContent.tsx:15-36` is the model for something that must not disturb the article: a request of its own near the end (600 px, `useNearScreen.ts:4`), no space until ready, and silence on failure.
- The site can be older or newer than the function for some minutes at a release. New fields are therefore read as optional (`article.ts:589-590`, `610-612`).

### 3. What identifies an article

- `public.articles.id` is the same as `editorial.articles.id`, one for each language version. It stays through edits, take-down, archive, restore, publishing again and a contributor's change (`20270101090000:801-841`).
- The slug is locked at the first publication and never used again, not even after a delete (`20261223090000:147-156`).
- **Two languages are two articles with no common id.** They are joined by `editorial.article_translations` (own articles) or the same analysis id in `provenance` (external analyses). `public.language_versions(uuid[])` covers both, but only while both are public (`20261227090000:17-36`). An editor can add or remove a link at any time, so a shared total would have to be defined for versions that are joined or parted later.
- **Precedents differ.** Corrections and dates belong to one version. Search, lists and the reading list treat two versions as one (`readingList.ts:109-127`).
- **Delete.** Permanent delete is by an administrator only. `editorial_delete` (`20261231140000:1233-1309`) and, for contributors' texts, `editorial.delete_text` (`20261231130000:659`) name each table they clear. A new table with an ordinary key to an article stops both. The two patterns in use are `on delete cascade` (`20261226090000:28-29`, `20270101090000:24,49`) and no key at all, which leaves the rows (`20261228090000:13-15`).

### 4. What the browser stores

| Key | Code | Holds |
|---|---|---|
| `torgny.interfaceLanguage` | `src/i18n/language.ts:6-11` | The chosen language |
| `torgny.readingList` | `src/lib/readingList.ts:7` | Slug, other slug, headline and language of each saved article, no id |

The tool adds its session and which sections are open. The comment in `language.ts` says that Torgny stores two things on a reader's device. No cookies or `sessionStorage` are used.

`readingList.ts` is the pattern: every entry is checked when read (`:43-63`), the same object is given while nothing changes (`:65-77`), another tab's change is followed (`:157-170`), and there is one warning in the console. When storage is blocked, reading gives an empty list (`:81-89`) and a write answers false (`:94-105`), which `SaveArticle` tells the reader. Claps in a browser without storage have no such fallback today: the reader's own number could not be remembered, and a limit that only the browser holds would not hold.

### 5. How a visitor writes to the server

The contact form is the only way a visitor can store something (US-1013).

| Part | How | Where |
|---|---|---|
| Call | `functions.invoke('contact')`, 15 seconds, `received`, `limit` or `failed`, never throws | `contactResource.ts:20-37` |
| Edge function | POST, any origin, body read up to 40,000 bytes, service role key | `contact/index.ts`, `contactHandler.ts:68-99` |
| Answers | 200 with `outcome`; 400, 405 or 500 with one word | `contactHandler.ts:144-206` |
| Robots | Hidden field, and at least 3 seconds. The second would not suit a button. | `contactHandler.ts:14, 155` |
| Writing | `contact_save`, security definer, under an advisory lock | `20261230090000:81-130` |
| Repeated | Recognised by the same content within 24 hours, not by an id | `20261230090000:101-110` |
| Limits | 20 an hour and 50 a day for everybody together | `20261230090000:112-118` |
| Rights | Revoked from `public`, `anon` and `authenticated`, granted to `service_role` | `20261230090000:231-249` |

- **Nothing about the sender is stored, read or hashed.** No function reads an IP address. So there is no limit for each visitor anywhere, and no example of one.
- **No precedent for "the same call again is not counted twice"** with a request id from a visitor. The nearest is the tool, which makes the id of a new row in the browser.
- **The public client can only call edge functions.** `supabaseClient.ts` has `functions.invoke` and no database calls. The database's own address is reachable with the public key, so a function granted to `anon` can be called by anybody directly, past every check in an edge function.
- **Public reading.** `article_dates`, `article_corrections` and `article_translations` run with the owner's rights, check by themselves that the article is public, and are granted to `anon` and `authenticated` (`20261229090000:38-41`). `articles` has the anon key only.
- **A new function** needs its folder with `deno.json`, logic in `_shared/`, a `verify_jwt` entry (`config.jsonc:470-509`) and a deploy line (`ci.yml:209-228`). Secrets are set by hand in Supabase. A function that needs only the database needs none.

### 6. Database conventions

- Tables are in the closed schema `editorial`, with row security on, no policies, named constraints and comments that cite requirements. Functions called from outside are `public.<prefix>_*`, security definer, `set search_path = ''`.
- Every migration ends by taking execution away from everybody and granting by name. A new function in `public` is otherwise open to all.
- The newest of 27 migrations is `20270101090000_published_changes.sql`. A new name must sort after it.
- Tests that catch a new table or function by themselves: no role can reach a table in `editorial` and all have row security (`editor_tool.test.sql:129-142`); only four functions there can be run from outside (`:151-158`); the number of `editorial_*` functions is forty-nine (`:96-100`). A new prefix in `public` is caught by none and needs its own access tests, which is a project rule.
- pgTAP: one file for each feature, one transaction that is rolled back, `pg_temp.become(role)`, and `throws_ok(…, '42501')` for refusals (`contact_messages.test.sql:12-55`). `now()` stands still and there is one connection, so calls at the same time can only be tried in the integration tests.
- **Triggers on `public.articles`** set `updated_at` and guard archived and contributors' articles. A counter there would move `updated_at` at every clap, compete with editors for the row's lock, and be open for everybody to read.
- **Night jobs** are listed in `technology-stack.md`. None deletes a published article.

### 7. What the privacy policy promises

`src/domain/privacyPolicy.ts`, version 3, in force since 2026-12-31. Its header (`:3-12`) says that a new key in the browser, or something new that is stored or logged, needs new text in both languages, a raised version, a new date, a changed `PrivacyPage.test.tsx` and the product owner's approval. The deploy stops without approval (`ci.yml:155-160`).

| Sentence (Swedish and English lines) | What claps do to it |
|---|---|
| "Vi har ingen besöksstatistik, ingen spårning" (`:47`, `:132`) | Must stay true. A count of claps for an article is not described anywhere today. |
| Providers get the IP address, the page's address and browser details; Netlify keeps logs 30 days and then up to 13 months, Supabase up to 7 days (`:48`, `:133`) | Covers the providers' logs. Torgny using or storing an address, even hashed, is not described. |
| What is saved in the browser: language, reading list, sign-in (`:54-58`, `:139-143`) | The list is complete today, so a new key makes it untrue |
| None of it needs consent, because it is for a function the reader has chosen (`:59`, `:144`) | Rests on the key serving only that function |
| No cookies of Torgny's own (`:60`, `:145`) | Unchanged if none is set |

The list in the test (`PrivacyPage.test.tsx:123-125`), the version strings (`:58`, `:99`) and the equal shape of both languages (`:205-212`) fail until updated. The terms for contributors, the guidebook and the subtitles say nothing about claps, reactions or reader numbers. There is no cookie page (US-1003) and no terms for readers (US-1001).

### 8. Interface conventions

- **Closest model**: `SaveArticle.tsx:27-82`. Reading width, a button at least 44 px high with a 2 px ink border, filled when pressed, an 18 px inline SVG hidden from screen readers, the headline in hidden text, a `role="status"` that is always present, and `role="alert"` only for a failure.
- **Icons** are inline SVG; there is no icon library. **Tokens** are in `app.css:31-154`: no radius except full, no interface text under 14 px. Movement available: `animate-reveal`, `animate-fade-in`.
- **Reduced motion** is handled for all CSS (`app.css:254-263`), and for code with `prefersReducedMotion` and `useReducedMotion` (`motion.ts:14, 26`).
- **Screen readers.** A `role="status"` that changes at every press is read at every press. Nothing in the code gathers several changes into one announcement, which the story asks for.
- **Texts** are typed keys in both dictionaries (`dictionaries.ts:322-323`), with `{name}` for values. There is no helper for plurals or for writing numbers; `articleCount` in `src/lib/text.ts` chooses between two texts.
- **Limits** must be explained in Swedish and English (project rule). `contact.limit` is the example. **No public page may have a disabled button** (`shell.cy.ts:81`), so a reached limit cannot be shown that way without changing the test.
- **Architecture** (`architecture.test.ts:46-76`, `147-153`): only `src/resources/` talks to Supabase, and public code loads neither the tool nor the full client.

### 9. Tests, release and monitor

| Job in `ci.yml` | What |
|---|---|
| `checks` (25-45) | Lint, types, Vitest with 80% of lines in `src/`, build |
| `e2e` (47-70) | Cypress with `articles` answered by the real handler over made-up data (`commands.ts:34`) |
| `lighthouse` (72-98) | Four addresses, one an article; median of 3; loading at most 2,500 ms and layout shift 0.1 (`lighthouserc.json`) |
| `database` (100-122) | pgTAP, then integration tests against a local Supabase |
| `deploy` (124-538) | Checks of policy, terms, address and sign-up; database; functions; site; smoke test |

- A migration is picked up by itself (204-208). A function is deployed only when it has a line (209-228).
- **Stubs.** The Cypress stub answers `articles` only, and `articles-stub-server.ts:115-118` gives 404 for any other function, so Lighthouse would measure an article whose claps fail. Every new method in `ArticleRepository` must be written in `inMemoryRepository.ts` too.
- **Browser tests** run in both languages and at 320, 834, 1280 and 1920 px, with accessibility checks and controls of at least 44 px.
- **The monitor** (`monitor.yml`) runs at 05:17 and 17:17 UTC and asks each function something harmless. Nothing may store a clap on the live site from the smoke test or the monitor.
- Smoke checks that a database function is refused must send every argument, since a wrong set gives 404 (`ci.yml:477-506`).

### 10. Reuse and traps

**Can be reused**: the look and live regions of `SaveArticle`; the storage pattern and `toEntry` of `readingList.ts`; `useNearScreen`; the call, outcomes and time limit of `contactResource.ts`; `readContent` and the handler's shape in `contactHandler.ts`; the advisory lock of `contact_save`; the public check of `article_dates`; `language_versions`.

| Trap | Why |
|---|---|
| The server cannot tell readers apart | Without an account, an address or an id from the browser, it can hold a limit for each call but not for each reader. A common limit, as for the contact form, lets one person stop all others. An id or a hashed address must be told in the policy, and bears on "does not save who has clapped for what". |
| A lost answer | The browser cannot know whether claps were counted. Counting once needs something that the server remembers for each call. |
| Taking claps back | The server cannot check that they were the reader's own. Somebody could lower a total that others made. |
| The number inside `get` | It is fetched twice for each opening, is part of the early request, and one failing query takes down the article |
| Late number | If it appears after the page is drawn, something may move. Layout shift is limited to 0.1. |
| A key in the browser by slug or by id | The reading list uses slugs; the database uses ids. Two languages have two of each. |
| A deleted or parted article | See question 3 |
| `articles` stores nothing today | Its tests, its key and the sentence "only reads" rest on it |
| Order of release | Database and functions are live before the site, so an older site meets the newer function, and after a rollback the other way round |

## Handoff Summary

- **Where it fits.** Everything that is not the article itself stands beside it in `ArticlePage`, in the interface language. `SaveArticle` is the nearest thing to copy, in look, accessibility and storage.
- **The hardest constraint** is that Torgny knows nothing about its readers, and has promised so. The limit for each reader, retries that count once and taking claps back all need something that links calls together. What that may be is a product and privacy decision.
- **A new version of the privacy policy** with the product owner's approval is needed before release, whatever is chosen.
- **The total** changes often, and nothing is cached. Related content shows how to load something without slowing or risking the article.
- **Two languages are two articles.** A shared total is possible only through a link that editors can change.
- **Facts that the open decisions need**: no data marks an article as serious news; there is no limit for each visitor to build on; a public database function can be called by anybody.
- **Not known from the code**: how much traffic an article gets, whether the live functions see a usable address for the visitor, and what measurement is turned on at Netlify or Supabase.
