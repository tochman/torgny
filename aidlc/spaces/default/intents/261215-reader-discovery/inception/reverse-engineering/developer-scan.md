## Developer Code Scan Results

Focused scan for intent `reader-discovery` at commit `82fcbf17c6aa05773caea7dee6c7398554efcf57`, 2026-12-15. Files were read only: no test, build, linter or database command was run.

### Scan Coverage
- **Analyzed deeply**:
  - `src/app/`
  - `src/pages/`
  - `src/components/`
  - `src/domain/`
  - `src/resources/`
  - `src/hooks/`
  - `src/i18n/`
  - `src/test/`
  - `src/styles/app.css`
  - `src/main.tsx`
  - `src/architecture.test.ts`
  - `supabase/functions/`
  - `supabase/migrations/`
  - `supabase/tests/`
  - `supabase/README.md`
  - `cypress/`
  - `docs/design/`
  - `docs/epics/EPIC-01-editorial-publishing.md`
  - `docs/epics/EPIC-05-discovery-and-personalization.md`
  - `docs/epics/README.md`
  - `docs/epics/OPEN-QUESTIONS.md`
  - `docs/FEATURES.md`
  - `index.html`
  - `package.json`
  - `.github/workflows/`
- **Skimmed only**:
  - `src/lib/`
  - `supabase/seed.sql`, `supabase/config.jsonc`
  - the other epics in `docs/epics/` (searched; only US-1007 and US-1012 read in EPIC-10)
  - `docs/legal/`, `docs/user-stories/`
  - `public/`
  - `scripts/`
  - `README.md` and the root configuration files (`lighthouserc.json`, `netlify.toml`, `vite.config.ts`, `vitest.config.ts`, `cypress.config.ts`, `eslint.config.js`, `package-lock.json`)
  - `assets/design/` (not opened in this run)
- **Left out**:
  - `node_modules/`, `dist/`, `coverage/`
  - `.claude/`, `aidlc/`, `.thadeus/` (tooling, not project code)

### Packages Found
- `torgny` site — application — TypeScript, React — the public reading site in `src/`
- `articles` — Supabase edge function — TypeScript, Deno — the only content API, `supabase/functions/articles/`
- shared handler — module — TypeScript — request handling without Deno or Supabase imports, `supabase/functions/_shared/articleHandler.ts`

### Build System
- **Type**: npm scripts, TypeScript project build and Vite
- **Config Files**: `package.json`, `vite.config.ts`, `vitest.config.ts`, `cypress.config.ts`, `lighthouserc.json`, `netlify.toml`
- **Build Dependencies**: site → function over HTTP only; Cypress and the Lighthouse stub → shared handler; `src/domain/article.test.ts` → shared handler and a migration file (test only)

### APIs Discovered
- HTTP POST — `supabase/functions/articles/index.ts` — one endpoint, six actions: `get`, `list`, `filters`, `home`, `contributor`, `contributors` (`articleHandler.ts:167-181`)
- Database function — `20261215120000_finish_partial_stories.sql:58-82` — `article_filter_options(p_section, p_coverage)`, executable by `anon` and `authenticated`

### Frameworks & Libraries
Unchanged since the previous scan: `package.json` and `package-lock.json` have no changes after `b17376e`.

### Test Coverage
- **Test Directories**: beside the code in `src/`, `supabase/functions/_shared/`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest with Testing Library, pgTAP, Cypress with axe, Lighthouse CI
- **Coverage Config**: present; 80% lines, `src/` only

### Code Quality Indicators
- **Linting**: ESLint and strict TypeScript, both in CI
- **CI/CD**: `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`
- **Documentation**: good; comments cite requirement ids. Stale places are listed below.

### Article page and what can relate articles (US-0506)
- Route `src/app/App.tsx:17` → `src/pages/ArticlePage.tsx` → `src/components/ArticleView.tsx:222-239`: hero, byline, opposing-pair link, body, author box. There is no related-content block.
- The article element has the article's `lang`. Interface parts inside it set the interface language again.
- The author box (`ArticleView.tsx:178`) already shows the contributor's biography and a link to all their articles.
- Data that can relate two articles:

| Relation | State |
|---|---|
| Topic | One nullable free-text value per article, compared exactly (`articles/index.ts:88`). "Energi" and "energi" are different. No index. |
| Authorship | `contributor_id`, indexed. `list` accepts a contributor slug. |
| Section | `sections` array, GIN index |
| Coverage area, format | Columns with fixed values |
| Opposing pair | `paired_article_id`, only for format `opposing_view`; already shown |
| Series | Only a format value. Nothing names or groups a series; EPIC-01 leaves it open. |
| Editorial selection | No field or table |
| Debates | No entity other than opposing pairs |
| Contributor topics | Free-text array on `contributors`, not linked to article topics |

- `list` cannot leave out a given article and combines all filters with AND. The answer to `get` holds only the article, contributor and pair (`articleHandler.ts:325-354`).
- Every summary carries `origin`. `ArticleCard` shows it through `ArticleLabels`, with a solid label for sponsored pieces and no origin label for editorial ones. Articles have no sponsor name.
- Sample content has eight published articles with topics Energi (3), Försvar (4) and AI (1). In the Cypress fixtures most articles have no topic.

### Listing, filtering and search (US-0502)
- Path: `SectionPage` → `useArticleFeed` (`src/resources/useArticle.ts:160`) → `articleResource.ts:111` → handler `parseList` (`articleHandler.ts:236`) and `handleList` (`:356`) → `listPublished` (`articles/index.ts:83-99`).
- Filters today: section, coverage, format, topic, language, contributor. Order is newest first. `limit` is at most 24, `offset` at most 10000.
- **No search exists**: no text parameter, no text-search column, no trigram or full-text index, no `unaccent`, no search function. The text columns are `headline`, `standfirst`, `body`, `topic`; contributors have `name`, `role`, `bio`, `topics`.
- Indexes: published date (partial), sections, format with date, contributor with date, paired article. None on topic, language or coverage area.
- The feed key in `useArticle.ts:161-162` lists every filter. A filter missing there does not refetch the list.
- Filter options come from the `filters` action and are scoped by section or coverage only, not by the other chosen filters. Without a scope it covers all published articles.
- `SectionPage` keeps filters in the address, ignores unknown values (`:19`, `:36-39`), and has an empty state that can clear filters and move focus to the heading (`:65-98`). The canonical address has no filters (`:44`).
- `LoadMore` announces the count politely, but it is not rendered for an empty list.
- Keeping drafts out: the read policy (`20261214130000_create_articles.sql:56-60`), the same filter in each query (`articles/index.ts:54`, `:64`, `:156`), and the handler's status check (`articleHandler.ts:328`). `article_filter_options` is `security invoker` and filters again.
- `published_at` is not compared with the clock, so a published article with a future date is public at once. Ads do have a period now.
- All contributors are public, including those without published articles. There is no concept of paid access or entitlement.
- A change to `ArticleRepository` has three implementations: `articles/index.ts`, `cypress/support/inMemoryRepository.ts`, and `fakeRepository` in `articleHandler.test.ts:91-192`.

### Languages and translations
- An article has one `language`, `sv` or `en`, and nothing links two versions of the same article. US-0103 (translations) is planned.
- A contributor has one `language` for role, biography and topics, default `sv`. Only `ContributorPage` marks it; the article byline and author box do not.
- The interface language is kept in local storage (`torgny.interfaceLanguage`, default `sv`), not in the address. Each page has one address for both languages, without `hreflang`.

### What a new static page plugs into (US-0110)
- Routes: `src/app/App.tsx:12-27`. No page is lazily loaded. Nothing resets scroll position or focus when the route changes.
- Navigation: `src/app/navigation.ts`; `App.test.tsx:58-66` asserts the seven items exactly.
- Footer `src/app/SiteFooter.tsx:17-23` and menu `src/app/SiteMenu.tsx:125-127` show "Om Torgny" as plain text. The menu opens only below the `lg` breakpoint.
- Metadata: `src/hooks/useDocumentMeta.ts`. `ContributorsPage.tsx:16-20` sets title and description in the interface language and a canonical address.
- Texts: `src/i18n/dictionaries.ts` holds flat, non-empty plain strings with `{name}` placeholders. A test keeps both languages in step. Links or markup inside a text are not supported.
- No static content page exists; every page except not-found reads the API.
- US-0110 links to contact (US-1007) and publisher (US-1012) information. Both stories are planned and have no page. The wording of the editorial outlook and the people to present are open (`EPIC-01`, lines 193-194).

### Coming-soon controls
| Place | Controls |
|---|---|
| `src/app/SiteHeader.tsx:67-81` | Search (`:73`, from `lg`), subscribe (`:75`, from `md`), account (`:77`, from `lg`), shared caption `:80` |
| `src/app/SiteMenu.tsx:119-127` | Subscribe `:120`, search `:121`, account `:122`, caption `:124`, About `:125-127` |
| `src/app/SiteFooter.tsx:17-23` | About, Contact, shared caption `:23` |
| `src/components/home/ContributorCard.tsx:46-53` | Follow |
| `src/pages/ContributorPage.tsx:54` | Follow, then a decorative divider `:55` |

All buttons use `src/components/ComingSoonControl.tsx`, which is also the only file with the search icon.

Tests that assert on them:
- `src/app/App.test.tsx:53` (footer text), `:67-68` (subscribe and search disabled)
- `src/components/components.test.tsx:141-158` (the component)
- `src/pages/HomePage.test.tsx:57`, `src/pages/ContributorPage.test.tsx:57` (follow disabled)
- `cypress/e2e/shell.cy.ts:51` (header fit), `:69-76` (disabled controls at 1440 px)
- `cypress/e2e/home.cy.ts:20`, `cypress/e2e/contributor.cy.ts:12` (follow disabled)

### Test conventions and release checks
- Page tests mock `src/resources/useArticle`. `App.test.tsx:18-29` mocks the whole module, so a new hook used by a routed page must be added there.
- `src/domain/article.test.ts:245-254` checks that allowed values agree between site, handler and migration.
- Cypress runs the real handler over `cypress/fixtures/site.ts`. Checks: axe at 390 and 1440 px, no sideways scroll at 320, 834 and 1920 px, header fit at six widths from 305 px in both languages (`shell.cy.ts:29-67`).
- Lighthouse: largest paint within 2500 ms and layout shift within 0.1, median of three mobile runs, on `/`, the lead article and `/eu`.
- Smoke test: `ci.yml:164` (pages) and `:176` (function calls). Monitor: `monitor.yml:62` (pages) and `:104-108` (function calls). Neither calls `get` or `contributors`.
- Releases go migrations, function, site, and each step must work with the older next step.

### Technical Debt Signals
- `published_at` in the future is ignored for articles — read policy and `articles/index.ts`
- `topic` is free text without normalisation or index — `articles.topic`
- Contributor counts read one row per article — `articles/index.ts:151-164`
- `author_name` column and response field remain — `articleHandler.ts:341-343`
- Contributor language is not marked on article pages — `ArticleView.tsx:130`, `:202`
- Unused: `LINK_HOVER` (`src/lib/motion.ts:30`), `arrowMotion` (used only by its test), texts `home.adSponsor` and `control.followSoon`, package `@supabase/supabase-js`
- Stale text: root `README.md:85` describes an older seed; `supabase/README.md` says `author_name` is dropped

## Handoff Summary
- **Intent-relevant finding**: Search has no foundation in the code or database. Listing with filters is complete and reusable from `SectionPage` to `articles/index.ts:83-99`. Related content can today rest on exact topic, authorship and section; series, editorial selection and translation links do not exist as data.
- **Risks / follow-up**:
  - The US-0502 criterion on translated versions, and the series and editorial-selection parts of US-0506, refer to data that does not exist.
  - US-0110 refers to contact and publisher pages that do not exist, and needs wording approved by the product owner.
  - Drafts are kept out in three layers. Any new query or database function has to keep them.
  - Hiding controls changes the header, menu and footer, and at least seven test files assert on those controls.
  - The article page is one of the three pages with a loading-speed budget.
