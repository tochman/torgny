# Developer Code Scan: torgny

Focused scan for US-0213: an invitation to write for Torgny on `/skribenter` instead of the list of contributors. Files were only read; no test, build or program was run.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply** (read in full):
  - `src/pages/ContributorsPage.tsx`, `src/pages/ContributorPage.tsx`, `src/pages/ContributorPage.test.tsx`
  - `src/pages/AboutPage.tsx`, `src/pages/AboutPage.test.tsx`
  - `src/app/App.tsx`, `src/app/App.test.tsx`, `src/app/navigation.ts`, `src/app/contact.ts`
  - `src/components/ContributorLink.tsx`, `src/components/ReportError.tsx`, `src/components/home/ContributorCard.tsx`
  - `src/i18n/dictionaries.ts`, `src/hooks/useDocumentMeta.ts`
  - `src/resources/useArticle.ts`, `src/resources/useArticle.test.tsx`, `src/resources/articleResource.ts`
  - `src/preview/linkPreview.ts`, `src/preview/linkPreview.test.ts`
  - `cypress/e2e/contributor.cy.ts`, `cypress/e2e/about.cy.ts`, `cypress/e2e/shell.cy.ts`
  - `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`
- **Skimmed only** (searched, or read outside the agreed scope):
  - `src/app/SiteHeader.tsx`, `src/app/SiteMenu.tsx`, `src/app/SiteFooter.tsx`, `src/pages/EditorialLinePage.tsx`, `src/pages/SearchPage.tsx`, `src/pages/SearchPage.test.tsx`
  - `src/i18n/language.test.tsx`, `src/resources/articleResource.test.ts`, `src/lib/readingList.ts`, `src/styles/app.css`
  - `supabase/functions/_shared/articleHandler.ts` and its test, `supabase/functions/articles/index.ts`
  - `cypress/support/`, `src/editorial/`, `docs/epics/EPIC-01-editorial-publishing.md`, `docs/epics/EPIC-02-contributor-publishing.md`, `docs/FEATURES.md`
  - `package.json`, `index.html`, `netlify.toml`, `vite.edge.config.ts`, `lighthouserc.json`
- **Left out**:
  - `node_modules/`, `dist/`, `coverage/`, `.lighthouseci/`
  - `netlify/edge-functions/link-preview.js`, built from `src/preview/` by `npm run build` and ignored by Git

### Packages Found

- `torgny` — application — TypeScript — the public site, the editor tool and the link preview function

### Build System

- **Type**: npm scripts with Vite and `tsc`
- **Config Files**: `package.json`, `vite.config.ts`, `vite.edge.config.ts`, `netlify.toml`
- **Build Dependencies**: `npm run build` makes the site and then the link preview function, which holds a copy of the dictionaries

### APIs Discovered

- Content API — `supabase/functions/articles/` — nine actions; only `contributors` belongs to the list on `/skribenter`

### Frameworks & Libraries

- React 19, react-router-dom 7, Tailwind CSS 4 — the pages
- Vitest 5, Testing Library, Cypress 15 with axe — the tests

### Test Coverage

- **Test Directories**: beside the code in `src/`, and `cypress/e2e/`
- **Test Frameworks**: Vitest, Cypress
- **Coverage Config**: present, 80% of lines, checked in CI (`ci.yml:39-40`)

### Code Quality Indicators

- **Linting**: ESLint and strict TypeScript, both in CI (`ci.yml:37-38`)
- **CI/CD**: `ci.yml` (checks, deploy, smoke test), `monitor.yml` (twice a day)
- **Documentation**: comments cite requirements; the epics hold the stories

### Technical Debt Signals

- `contributors.title` has two uses, the page and a heading in search (`SearchPage.tsx:66`).
- The `mailto:` address is put together in place in `AboutPage.tsx:74` and `ReportError.tsx:22`.
- No check finds dictionary keys that nothing uses.

## Answers for US-0213

### 1. Where the page is linked, named or described

| Place | Today | With an invitation |
|---|---|---|
| `navigation.ts:23`, `dictionaries.ts:14, 261` (`nav.contributors`), shown in header and menu | "Skribenter" / "Contributors" | Still understandable, but names a list. To be decided. |
| `AboutPage.tsx:59-61`, `dictionaries.ts:237, 472` (`about.contributors`) | "Möt skribenterna" / "Meet the contributors" | Wrong. An approved text, so the product owner must approve a new one. |
| `ContributorsPage.tsx:12-27`, `dictionaries.ts:185-186, 424-425` | "Skribenter", "Skribenterna bakom Torgnys analyser …" | Wrong |
| `linkPreview.ts:111` | The same two keys, always Swedish | Wrong until the keys change |
| `App.tsx:66` | Route | Stays |
| `docs/epics/EPIC-01-editorial-publishing.md:241` | A decision that the About page links to the contributors page | Still true, but the reader no longer meets the contributors there |

- The footer does not link to the page (`SiteFooter.tsx:18-26`). There is no sitemap, `robots.txt` or structured data.
- `ci.yml:258` and `monitor.yml:64` open only `/skribenter/bart-ketling`. They need no change.
- The navigation links have no `end` (`SiteHeader.tsx:49-51`, `SiteMenu.tsx:109-111`), so the item is marked as current on every profile too. With a label such as "Skriv för oss" that would look wrong.
- A longer label must fit beside six others from 1280 px, in both languages (`shell.cy.ts:29-67`).

### 2. What becomes unused

| Part | Other users | Verdict |
|---|---|---|
| `useContributors`, `useArticle.ts:98-101` | None but tests | Safe to delete |
| `listContributors`, `articleResource.ts:150-156`, and its line in `InvokeBody` (`:63`) | Only the hook, and tests | Safe to delete |
| `toContributorList`, `articleResource.ts:115` | `searchContributors` (`:166`) | Keep |
| `contributors.error`, `contributors.empty` | None | Safe to delete, in both languages |
| `contributors.description` | The page and `linkPreview.ts:111` | Reword or replace in both places |
| `contributors.title` | Heading above contributor hits, `SearchPage.tsx:66`, tested in `SearchPage.test.tsx:116` | Do not reword or delete. The page needs a title key of its own. |
| `ContributorLink` | `SearchPage.tsx:71`, `RelatedContent.tsx:69` | Keep |
| `Skeleton`, `StatusMessage`, `action.retry` | Many pages | Keep |
| Action `contributors` in the function: `articleHandler.ts:252, 283, 424, 851`, `articles/index.ts:237` | No other caller in the site. The editor tool uses the database function `editorial_contributors` (`editorialResource.ts:414`). | Leave. Open tabs and a rolled-back site still ask for it, and the function is deployed before the site (`ci.yml:195, 241`). |
| `contributorList` in `articleHandler.ts:825` | `search_contributors` | Keep |
| Test stand-ins: `inMemoryRepository.ts:231`, `articleHandler.test.ts:254`, `commands.ts:16` | Belong to the function's action | Keep as long as the action stays |

The function still gives the list to anybody who asks for it. The story hides the list on the page, not the data, and the profiles are public.

### 3. Contact today

- One address: `CONTACT_EMAIL` in `contact.ts:5`. The deploy stops if it is a placeholder (`ci.yml:141-146`).
- The About page has a contact section at `/om-torgny#kontakt` (`CONTACT_PATH`, `navigation.ts:31`) with a plain `mailto:` link (`AboutPage.tsx:63-77`).
- `ReportError.tsx:14-29` opens an e-mail with subject and body filled in, encoded with `encodeURIComponent` and with CRLF as line breaks, and shows the address as text for readers without an e-mail program.
- Reusable: the address, the pattern from `ReportError` for a subject, and the look of the About page's link and box. No form, storage or sending exists, and none is needed.
- The existing contact texts promise neither anonymity nor protection of sources (`dictionaries.ts:116, 240`). The invitation should not either, and should not promise payment or publication unless the product owner says so.

### 4. Texts in two languages

- `dictionaries.ts` holds `sv` and `en`. `MessageKey` comes from `sv`, and `en` is typed as the whole dictionary, so a missing English key fails the type check. `language.test.tsx:133-138` checks equal keys and no empty text.
- Values are plain strings: one key for each paragraph, no links or markup inside.
- Nothing checks for unused keys.
- Approved wording: the `about.*` texts carry a comment (`dictionaries.ts:225`) and are written out again in `AboutPage.test.tsx:10-45`. The same pattern suits the invitation, whose wording the product owner must approve.
- The preview is always in Swedish, and a fixed page's description is not shortened (`linkPreview.ts:221-229`). Articles are cut at 160 characters, a good limit here too.
- Styles on text pages: `AboutPage.tsx:28` for the page, `:33` for the heading (smaller on a phone, so that it does not move when the font arrives), `:39-40` for the introduction, `:9` and `:10-11` for section headings and links, `:67` for the contact box. `EditorialLinePage.tsx:18-30` is the same with a smaller heading for longer titles.

### 5. Tests that change

| Test | Why |
|---|---|
| `ContributorPage.test.tsx:106-142` | Tests the list and its states. The mock lines `10, 15, 20, 108` go or change with it. |
| `contributor.cy.ts:17-23` | Clicks a contributor in the list |
| `contributor.cy.ts:36, 39-40` | Expects the list's error message |
| `contributor.cy.ts:52-54` | Waits for `contributor-list` before the axe check |
| `linkPreview.test.ts:213-219` | Expects the title "Skribenter" |
| `useArticle.test.tsx:19, 49-52, 61, 73, 123, 134, 141, 157-170` | If the hook is deleted |
| `articleResource.test.ts:24, 110-122, 148, 237` | If the resource function is deleted. Line 237 is a check of a malformed list; `searchContributors` can take its place. |
| `App.test.tsx:21` | The mock of the hook, if it is deleted |
| `AboutPage.test.tsx:23, 40` | If the text of the link changes |
| `App.test.tsx:77`, `language.test.tsx:148` | If the navigation label changes |

These hold as they are: `App.test.tsx:159` if the page keeps `contributors-page`, `about.cy.ts:21-22`, and `shell.cy.ts:81-102`, which also means that the invitation cannot say "prenumerera" or "kommer snart".

### 6. Database, functions and deploy

Nothing needs to change. The page stops asking for data, and the profile, search and related content use other actions. There is no migration, secret or setting to change. `npm run build` puts the new texts in the link preview function by itself. A merge to `main` deploys as usual.

## Handoff Summary

- **Intent-relevant finding**: the change is within `src/` and its tests: `ContributorsPage.tsx`, `dictionaries.ts`, `linkPreview.ts:111` and the link text on the About page. `contributors.title` must keep its meaning, because search uses it (`SearchPage.tsx:66`).
- **Risks / follow-up**:
  - To decide: the label in the navigation, the text of the About page's link, and whether the e-mail has a subject filled in.
  - The product owner must approve the Swedish and English wording before release.
  - After the change no page lists all contributors.
  - `docs/FEATURES.md:8` and `docs/epics/EPIC-01-editorial-publishing.md:112` still say that US-0106 is in progress, while the latest commit says that it is deployed.
