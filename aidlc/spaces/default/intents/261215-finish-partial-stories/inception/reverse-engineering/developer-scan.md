## Developer Code Scan Results

Full rescan of the repository at commit `b17376ebed56817744dbd9b339df5f76112c23fa`. Reading only: no test, build or program of the project was run, so every "tested by" below means that a test exists, not that it passed today.

### Scan Coverage

- **Analyzed deeply**:
  - `src/` (all source files and tests)
  - `supabase/functions/`, `supabase/migrations/`, `supabase/tests/`, `supabase/seed.sql`, `supabase/README.md`
  - `cypress/`, `scripts/`
  - `.github/workflows/`
  - `docs/` (epics, features list, user-story format, design guidelines, legal note)
  - Root configuration: `package.json`, `vite.config.ts`, `vitest.config.ts`, `cypress.config.ts`, `eslint.config.js`, `tsconfig*.json`, `lighthouserc.json`, `netlify.toml`, `.prettierrc`, `.env.example`, `index.html`, `README.md`
- **Skimmed only**:
  - `package-lock.json`: locked versions and licences of the direct dependencies only
  - `supabase/config.jsonc`: active keys only; the rest is the CLI's commented defaults
  - `assets/design/`, `public/images/`: file list and `CREDITS.md`; the images were not viewed
  - The article text inside `20261215090100_sample_content.sql` and `seed.sql`: structure and metadata read, long text lines cut
- **Left out**: `node_modules/`, `dist/`, `coverage/`, `supabase/.temp/`, `.thadeus/`, and AI-DLC's own `.claude/` and `aidlc/`

### Packages Found

- `torgny` (repository root) — web application — TypeScript, React — the public reader site
- `supabase/functions/articles` — Deno edge function — TypeScript — the only backend endpoint
- `supabase/functions/_shared` — shared module — TypeScript — request handler without framework imports, used by the function, the Cypress stub and the Lighthouse stub server

There is one `package.json`; this is not a workspace monorepo.

### Build System

- **Type**: npm scripts with Vite 8 and `tsc`; Node `>=22 <23`
- **Config Files**: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `netlify.toml`, `supabase/config.jsonc`, `supabase/functions/articles/deno.json`
- **Build Dependencies**: `src/` does not import from `supabase/functions/`; `cypress/` and `scripts/` import the handler and its row types from `supabase/functions/_shared`

### APIs Discovered

- HTTP (JSON over POST) — `supabase/functions/articles/index.ts` — 1 endpoint, 5 actions: `get`, `list`, `home`, `contributor`, `contributors`
- Browser routes — `src/app/App.tsx:15-24` — 9 page routes and a catch-all

There is no write API, sign-in endpoint or admin endpoint.

### Frameworks & Libraries

- React — 19.3.1 — user interface
- react-router-dom — 7.18.7 — routing
- Vite — 8.4.3 — build and development server
- TypeScript — 6.0.3 — language
- Tailwind CSS — 4.3.5 — styling
- `@supabase/functions-js` — 2.120.0 — browser call to the edge function
- Vitest — 5.1.2 — unit and component tests
- Cypress — 15.21.2 — browser tests

The full list is in the code knowledge base, `technology-stack.md`.

### Test Coverage

- **Test Directories**: tests beside the code in `src/` and `supabase/functions/_shared/`, shared helpers in `src/test/`, browser tests in `cypress/e2e/`, database tests in `supabase/tests/`
- **Test Frameworks**: Vitest with Testing Library, Cypress with axe, pgTAP, Lighthouse CI
- **Coverage Config**: present in `vitest.config.ts`, 80% line floor measured over `src` only

### Code Quality Indicators

- **Linting**: ESLint 10 in `eslint.config.js`; it also blocks Supabase imports outside `src/resources/`
- **CI/CD**: `.github/workflows/ci.yml` (checks, e2e, lighthouse, database, deploy) and `.github/workflows/monitor.yml` (uptime)
- **Documentation**: root and Supabase READMEs, 11 epics, design guidelines; comments in code explain non-obvious choices and cite requirement ids

### Technical Debt Signals

- Published articles and ads with a future `published_at` are visible at once: the database policy and every query check `status` only (`supabase/functions/articles/index.ts:53,100`, `supabase/migrations/20261215090000_content_model.sql:140`).
- The format list is written in four places: the database check (`20261215090000_content_model.sql:54-56`), `supabase/functions/_shared/articleHandler.ts:12-19`, `src/domain/article.ts:11-18` and the labels in `src/i18n/dictionaries.ts`. Sections are repeated the same way.
- One row with an unknown value makes the mapper throw, which fails the whole list or homepage with `invalid_data` (`src/resources/articleResource.ts:77-83`).
- `author_name` is still in the table and in the response (`articleHandler.ts:272-274`). The migration promises a later one that drops it; none exists. `supabase/README.md:26` says it is already dropped.
- `README.md:86` describes an older seed with two published articles.
- `countPublishedByContributor` reads one row per article (`index.ts:133-146`) under the API limit of 1000 rows (`supabase/config.jsonc:20`), so counts can be too low beyond that.
- Unused: `@supabase/supabase-js` in `package.json` (the browser uses `functions-js`; the edge function has its own import), `arrowMotion` (`src/lib/motion.ts:46`, used only by its test), and the text `home.adSponsor` (`dictionaries.ts:72,186`). `Ad.body` is fetched and mapped but never shown.
- No TODO, FIXME or HACK markers. Two `react-hooks/exhaustive-deps` suppressions (`src/resources/useArticle.ts:57,168`).

### Story status against the code

Criteria are numbered AC1, AC2 and so on in the order they stand in the epic file. "Accounts" means accounts, sign-in or contributor and editor tools, none of which exist in this repository.

#### US-0101: Read editorial articles

| Criterion | Status | Evidence | Smallest thing missing |
|---|---|---|---|
| AC1 Editorial distinguishable from contributor, external analysis and sponsored | **Not met** | `origin` is stored (`20261214130000_create_articles.sql:10-12`), fetched (`articles/index.ts:22`) and mapped (`src/domain/article.ts:71,303`), but nothing renders it. The article page and cards show only the format (`ArticleView.tsx:58`, `ArticleCard.tsx:53`). | An origin label on the article page, with texts in both languages. For cards, `origin` must also be added to the summary data, which lacks it (`index.ts:26-28`, `articleHandler.ts:73-89`, `article.ts:43-59`). No accounts needed. |
| AC2 Headline, summary, body, byline, date, topic | Met | `ArticleView.tsx:51-66,72,75-82,107-137,228-232` | |
| AC3 Stable public URL | Met | `App.tsx:17`, unique slug `create_articles.sql:6-7`, canonical link `ArticlePage.tsx:24`, `netlify.toml:13-16` | |
| AC4 Language and metadata exposed | Met | `ArticleView.tsx:142-145,223`, `ArticlePage.tsx:21-26` | Metadata is set in the browser only; see US-0206 below |
| AC5 Mobile and desktop | Met | `cypress/e2e/article.cy.ts` checks axe at 390 and 1440 px and horizontal scroll at 320, 834 and 1920 px | |
| AC6 Optional parts omitted; keyboard, resizing, assistive labels | Met | `ArticleView.tsx:75,84`, `ArticleView.test.tsx:53`, `Layout.tsx:11` | Text resizing has no automated test |

The sample data has no article with origin `external_analysis` or `sponsored`.

#### US-0102: Publish in Swedish or English

| Criterion | Status | Evidence | Smallest thing missing |
|---|---|---|---|
| AC1 Both languages supported | Met | `article.ts:4`, `create_articles.sql:8-9` | |
| AC2 Editor selects the language | **Not met** | No write policies (`create_articles.sql:52-53`) and no editor interface. Today the language is a column value set directly in the database. | Editor tools. **Depends on accounts.** |
| AC3 One explicit language per article | Met | Required column with a check; `article.ts:302` | |
| AC4 Language available to search, navigation, metadata and presentation | **Partly met** | Presentation and metadata: `ArticleMeta.tsx:44`, `ArticleView.tsx:142`, `ArticlePage.tsx:25`. Search is a disabled control (`SiteHeader.tsx:73`). `list` accepts no language (`articleHandler.ts:103-110,177-199`). | A language filter in `list` and in browsing. Search is its own story, US-0502. No accounts needed. |
| AC5 No forced second version | Met | No such constraint or text exists | |
| AC6 Validated, not inferred, preserved on edit | **Partly met** | Validated by the database and the mapper (`article.ts:139`, `supabase/tests/articles.test.sql:35-42`); coverage area is a separate column | Preservation on edit cannot be shown until something can edit. **Depends on editor tools.** |

#### US-0105: Present recurring editorial formats

| Criterion | Status | Evidence | Smallest thing missing |
|---|---|---|---|
| AC1 Recurring formats such as daily briefings, explainers, interviews, columns, series, opposing views | **Partly met** | Six formats exist: analysis, notice, EU monitor, big question, opposing view, editorial (`article.ts:11-18`) | Of the examples, only opposing views exists. The text says "such as", so whether the others are required is a product question. No accounts needed. |
| AC2 Identifiable on cards and pages | Met | `ArticleCard.tsx:53`, `ArticleView.tsx:58`, `LeadStory.tsx:35`, `NewsCard.tsx:30`, `BigQuestionCard.tsx:32`, `OpposingViewsCard.tsx:57` | |
| AC3 Structured and usable in discovery | Met | `index.ts:85`, `SectionPage.tsx:17-31,61` | |
| AC4 Set can be configured without changing the reading experience | **Not met** | The set is fixed in four places (see Technical Debt Signals). Adding a format leaves `ArticleView` untouched but needs a migration and code in three files. | One place to define the set, if "configured" means without a code change; the wording leaves that open. No accounts needed. |
| AC5 Independent of topic, area and origin; removing a format orphans nothing | **Partly met** | Separate columns | Reading code that tolerates an unknown format. Today it throws (`article.ts:270,304`) and takes down the whole list or page. No accounts needed. |

#### US-0205: Build a public author profile

| Criterion | Status | Evidence | Smallest thing missing |
|---|---|---|---|
| AC1 Name or pseudonym, biography, interests, contributions | Met | `ContributorPage.tsx:32-46,56-65` | No approval process for pseudonyms; that is US-0404 |
| AC2 Contributor edits own profile | **Not met** | No write access and no interface | **Depends on accounts.** |
| AC3 Public fields distinct from private | Met | The table holds only public fields (`content_model.sql:8-21`); no private account data exists yet | |
| AC4 Stable URL and language-appropriate metadata | **Partly met** | URL is stable (`App.tsx:22`, `content_model.sql:11-12`, `ContributorPage.tsx:20`) | Biography, role and topics have no language marker. The page description is the stored biography in whatever language it was written, no `ogLocale` is passed (`ContributorPage.tsx:17-21`) and the biography has no `lang` (`:37`). No accounts needed. |
| AC5 Contributor controls optional fields | **Not met** | None | **Depends on accounts.** |
| AC6 No private data; unpublished work not listed | Met | `index.ts:29,82-95,133-139` | |

#### US-0403: Use a preferred language

| Criterion | Status | Evidence | Smallest thing missing |
|---|---|---|---|
| AC1 Change in account settings and through the interface | **Partly met** | Switch in header, menu and footer (`SiteHeader.tsx:82`, `SiteMenu.tsx:117`, `SiteFooter.tsx:24`) | The account setting. **Depends on accounts.** |
| AC2 Applied to navigation, labels and messages | Met | `LanguageProvider.tsx:20-38`; matching keys tested in `language.test.tsx:92` | |
| AC3 Content keeps its own language | Met | `ArticleView.tsx:223`, `language.test.tsx:45` | |
| AC4 No content blocked by preference | Met | Nothing filters content by language | |
| AC5 Consistent after navigation and sign-in | **Partly met** | Navigation and reload: `language.ts:48-65`, `cypress/e2e/shell.cy.ts` | The sign-in part. **Depends on accounts.** |

Everything that can be done without accounts is done.

#### US-0501: Browse by topic and coverage area

| Criterion | Status | Evidence | Smallest thing missing |
|---|---|---|---|
| AC1 Swedish and European coverage both first-class | **Partly met** | `coverage_area` holds `europa`, `sverige` and `varlden` (`content_model.sql:60-62`), but only EU has its own section. The politics section mixes both (`dictionaries.ts:21`), and the area shows only above the headline on the article page (`ArticleView.tsx:51`). | A way to browse Swedish coverage. No accounts needed. |
| AC2 Browse by topic, content type and coverage area | **Partly met** | Section and format work | Topic and coverage area are missing at every level: request parsing and filter type (`articleHandler.ts:103-110,177-199`), query (`index.ts:82-95`), resource filters (`articleResource.ts:24-30`), feed key (`useArticle.ts:150`) and page. No accounts needed. |
| AC3 More than one topic or classification | Met | `sections text[]` (`content_model.sql:57-59`). `topic` itself is one optional free-text value with no fixed list. | |
| AC4 One catalogue for both languages | Met | One table, one list | |
| AC5 Filters combine; empty results explained | **Partly met** | Section plus format, with explained empty states (`index.ts:84-87`, `SectionPage.tsx:33-48`) | Holds only for the filters that exist. An unknown `?format=` is ignored without a message (`SectionPage.tsx:18`). |

#### US-0901: Display clearly identified advertisements

| Criterion | Status | Evidence | Smallest thing missing |
|---|---|---|---|
| AC1 Placements and commercial terms defined | **Not met** | One fixed homepage slot (`HomePage.tsx:26`); no list of placements or terms | A business decision, then a document. No accounts needed. |
| AC2 Visibly identified as advertising | Met | `AdCard.tsx:14,30,35-37` | |
| AC3 Distinguishable from other content | Met | Separate table, separate landmark, `rel="sponsored"` | |
| AC4 Complies with law, policy and Torgny's standards | **Not met**, and not verifiable in code | No advertising standards exist in `docs/`; political advertising is an open question in EPIC-09 | Standards, which are a business and legal decision |
| AC5 Ad-free benefit, if offered | Not applicable now | No such benefit is offered | **Depends on accounts** and membership |
| AC6 Not outside an approved placement or campaign period | **Not met** | `ads` has no placement, start or end (`content_model.sql:107-123`). `newestPublishedAd` (`index.ts:96-106`) does not compare dates, so a future ad shows at once and no ad expires. | A placement and an active period on the ad, respected by the query. No accounts needed. The ad-free part **depends on accounts**. Managing campaigns is US-0905. |

#### Disagreements with the documented status

`docs/FEATURES.md` holds only markers; the "Missing" text is in each story's Status line in the epic files.

- The marker "Partly live" is right for all seven. None is complete, and none is wrongly called unfinished.
- The Status lines of US-0101 and US-0403 match the code.
- These Status lines leave out something that is missing:
  - US-0102: the language filter in navigation (AC4) and the reliance on US-0502 for search.
  - US-0105: a removed format breaks pages (AC5), and most of the named example formats do not exist (AC1).
  - US-0205: metadata without a language (AC4). This part needs no accounts.
  - US-0501: Swedish coverage has no browsing entry of its own (AC1).
  - US-0901: terms and standards (AC1, AC4), and the campaign period (AC6).
- Every acceptance checkbox in these stories is unticked, including the 20 met above. Of the 39 criteria, 20 are met, 10 partly met, 8 not met and 1 does not apply yet.

#### What depends on things that do not exist

- **Can be finished without accounts**: all that remains in US-0101, US-0105 and US-0501; US-0102 AC4 except search; US-0205 AC4; US-0901 AC6 except the ad-free part.
- **Needs accounts, sign-in or editor tools**: US-0102 AC2 and the rest of AC6; US-0205 AC2 and AC5; US-0403 AC1 and AC5; the ad-free part of US-0901.
- **Needs a decision, not code**: US-0901 AC1 and AC4; which formats US-0105 AC1 requires.

So US-0102, US-0205, US-0403 and US-0901 cannot reach Done with every criterion met until accounts exist or their criteria are changed.

#### Planned stories the code already partly satisfies

None is fully satisfied.

| Story | Already there | Not there |
|---|---|---|
| US-0104 | Content in both languages is reachable; the choice is kept; shared links are not replaced | The preference does not affect discovery |
| US-0108 | Publication date shown; `updatedAt` mapped (`article.ts:83,309`) | `updatedAt` is never shown, and changes on every row update, not only on corrections |
| US-0109 | Monochrome treatment, orange motif, detection of already treated images, alt text and credit, all in the browser (`TreatedImage.tsx`, `src/lib/imageStyle.ts`, `src/lib/imageTreatment.ts`) | The story asks for an edge function and stored results |
| US-0201 | What a reader sees of a contribution: byline, profile, stored origin, stable URL | Writing and submitting |
| US-0206 | Stable links, title and description tags, drafts never exposed | Image preview, author metadata, and tags for crawlers that do not run JavaScript |
| US-0401 | Public reading needs no registration | Registration itself |
| US-0503 | One shared catalogue | Discovery across languages |
| US-0506 | Links to the other side of a pair and to the author (`ArticleView.tsx:150-214`) | Related articles |
| US-0706 | Coverage area is structured and independent of language | Filtering by it |
| US-0801 | Reading without an account | Anything about restricted content |
| US-0904, US-0907 | The advertising label; `sponsored` is an allowed origin | `sponsored` is not shown to readers |

US-0110 and US-1007 are not started: the footer entry is plain text marked as coming soon (`src/app/SiteFooter.tsx:17-23`).

## Handoff Summary

- **Intent-relevant finding**: All seven "Partly live" stories are correctly marked, and none is already finished. US-0101, US-0105 and US-0501 can be completed without accounts. The largest single gap for readers is US-0101 AC1: the article's origin reaches the browser (`src/domain/article.ts:303`) but is never shown. US-0102, US-0205, US-0403 and US-0901 each keep at least one criterion that needs accounts or editor tools.
- **Risks / follow-up**:
  - Deploys run in the order migration, function, site (`.github/workflows/ci.yml:132-151`). An article in a new format that is published before the new site is live, or read in a tab opened before the deploy, fails the whole page there.
  - Adding a field to summaries touches the function's columns, its row types, the domain mapper, `src/test/factories.ts` and `cypress/support/inMemoryRepository.ts`.
  - For the same reason, removing or renaming a response field breaks the old site during a deploy; the project's practice is expand, then contract.
  - Sample articles and one sample ad are inserted in production by a migration. If ads gain a campaign period, that row needs a value or an allowed empty one.
  - Open questions for the product owner: what "configured" means in US-0105 AC4, which formats AC1 requires, whether topics need a fixed list for US-0501, and whether stories blocked by accounts stay "Partly live" or are split.
