# Code Generation Plan — Implement the Torgny design

## Summary

- Builds: the Torgny design system (Tailwind v4, Archivo + Source Serif 4, treated images, motion), the extended content model, homepage, restyled article page, section pages, contributor pages, SV/EN interface switch, and production sample content
- Touches: `supabase/migrations/`, `supabase/functions/` (the `articles` function and its handler), `src/` (styles, i18n, domain, resources, components, pages), `public/images/sample/`, `cypress/`, `supabase/tests/`, `.github/workflows/ci.yml`, `package.json`
- Tests: about 60 Vitest unit tests across handler, domain, resources, i18n, components and pages; about 12 pgTAP checks; about 14 Cypress end-to-end tests with axe; Lighthouse CI on three page types

Inputs: `requirements.md` (FR1–FR11, NFR1–NFR8), the approved refined mockups (`mockups.md`, `design-system-mapping.md`, `interaction-spec.md`, `accessibility-checklist.md`), and the code knowledge base. Testing Contract: test-after, Minimal strategy (one verifiable test per requirement, a happy-path test per component), existing suite stays green; the existing 80% line-coverage threshold in `vitest.config.ts` stays.

## Steps

### Step 1: Verify the test runners
- [x] Run the existing unit suite (`npx vitest run src supabase/functions/_shared`) and record the baseline (tests, coverage) before any change. Confirm `npx supabase test db` and the Cypress run work as recorded in `unit-test-instructions.md`.

### Step 2: Database: content model (FR2, FR3.2, FR9)
- [x] New migration `supabase/migrations/20261215090000_content_model.sql`:
  - **Table `public.contributors`** (FR2.4, FR9.1): `id` uuid primary key; `slug` text unique, same format check as articles (stable profile address, FR2.4); `name` text not null; `role` text not null; `bio` text not null; `portrait_url` text; `portrait_alt` text (FR3.2); `topics` text[] not null default `{}` (FR9.1); `created_at`, `updated_at` with the existing `set_updated_at` trigger. RLS on; select for `anon, authenticated` on all rows (profiles are public); no write policies.
  - **`public.articles` new columns:** `format` text not null, check in (`analysis`, `notice`, `eu_monitor`, `big_question`, `opposing_view`, `editorial`) (FR2.1); `sections` text[] not null, every value in (`politik`, `eu`, `analys`, `debatt`, `ideer`), and at least one section when published (FR2.2); `coverage_area` text, check in (`europa`, `sverige`, `varlden`) (FR2.3; `topic` stays); `contributor_id` uuid not null references `contributors(id)` (FR2.4); `paired_article_id` uuid references `articles(id)` on delete set null, allowed only when `format = 'opposing_view'` and never equal to `id` (FR2.5); `lead_image_alt` text and `lead_image_credit` text (FR3.2).
  - **Indexes:** GIN index on `articles.sections` (FR8.1 section lists); index on `(format, published_at desc) where status = 'published'` (FR6.2 newest per format); index on `(contributor_id, published_at desc) where status = 'published'` (FR9.1).
  - **Backfill of existing rows:** create the contributor `torgnys-redaktion` ("Torgnys redaktion", role "Redaktionen") and link every existing article to it; set existing articles to `format = 'editorial'`, `sections = {politik}` (plus `eu` where `topic = 'Europa'`), `coverage_area = 'europa'` where `topic = 'Europa'`. Then drop `articles.author_name` (see Assumptions).
  - **Table `public.ads`** (FR2.6, FR2.7): `id` uuid primary key; `sponsor_name` text not null; `headline` text not null; `body` text; `image_url` text; `image_alt` text (FR3.2); `link_url` text not null, check `https://` only; `status` draft/published with the same published-requires-date check as articles; `published_at`, `created_at`, `updated_at`. RLS: select for `anon, authenticated` where `status = 'published'`; no write policies.
- [x] Update `supabase/seed.sql` (local and test data only) to the new columns: contributors, articles in every format and section, an opposing-view pair, a published and a draft ad, a draft article tagged `eu`.
- [x] pgTAP tests in `supabase/tests/content_model.test.sql`: drafts and draft ads invisible to `anon` (FR2.7); a published article without sections is rejected (FR2.2); `paired_article_id` rejected on a non-opposing format (FR2.5); ad `link_url` must be https (FR2.6); contributors readable by `anon`; no write access for `anon` on any of the three tables. Existing `supabase/tests/articles.test.sql` updated for the dropped `author_name`.

### Step 3: Production sample content (FR11)
- [x] Download openly licensed photos (Wikimedia Commons, CC BY / CC BY-SA / public domain, no identifiable people) for: wind turbines, the Riksdag building, the European Parliament, solar panels, a classical statue, Brussels/EU flags. Store them resized as WebP under `public/images/sample/`, with each file's source, author and licence in `public/images/sample/CREDITS.md` (FR11.2).
- [x] Contributor portraits for the fictional writers come from the design references in `assets/design/` (the two avatars, and the two opposing-view faces cropped from `homepage-mockup.png`), never photos of real people; saved to `public/images/sample/`.
- [x] Migration `supabase/migrations/20261215090100_sample_content.sql`: contributors Bart Ketling, Erik Lund, Sofia Nilsson, Torgny EU-monitor; published articles covering every homepage slot and every section (lead analysis "Europas energipolitik kräver nya prioriteringar", The Big Question, an opposing-view pair, a notice, an EU-monitor item, an English analysis, an Idéer piece), each with alt text and credit; one published ad from Nordic Energy Group. Every insert uses `on conflict (slug) do nothing` and the migration updates or deletes nothing, so it is repeatable and never touches real articles (FR11.1, FR11.3).

### Step 4: The `articles` function: new contract (FR2.7, FR6.2, FR7.2, FR7.4, FR8.1–FR8.3, FR9.1–FR9.3)
- [x] Extend `supabase/functions/_shared/articleHandler.ts` (still free of Deno and Supabase imports):
  - `get` returns the article with its contributor (name, slug, role, bio, portrait, article count) and, for an opposing view, the paired article's slug, headline and contributor name.
  - `list` takes optional `section`, `format`, `contributor`, `limit` (1–24, default 9) and `offset` (≥ 0); returns `{ articles, total }`, newest first. Unknown sections or formats are rejected with 400.
  - New `home`: one item per slot, newest published of each format: lead (analysis), big question, opposing pair (newest opposing view and its pair), notice, EU monitor, plus the newest published ad and the contributor card (the lead's contributor, or the newest non-editorial contributor when the lead is editorial). Missing slots are `null` (FR6.2, FR6.3).
  - New `contributor` (by slug, 404 when unknown) and `contributors` (all, with article counts).
  - Every query keeps `status = 'published'` as a second guard on top of RLS.
- [x] Update `supabase/functions/articles/index.ts` repository queries and column lists to match.
- [x] Tests in `supabase/functions/_shared/articleHandler.test.ts`: validation of every new parameter; `home` slot selection including empty slots and the editorial fallback; pair resolution; pagination totals; 404 on unknown contributor; 500 without leaking details.

### Step 5: Frontend domain and resources (FR2, FR7.2, NFR6)
- [x] `src/domain/article.ts`: `Format`, `Section`, `CoverageArea`, `Contributor`, `ContributorSummary`, `Ad`, `HomeSlots`, `ArticlePage` types and validating mappers; `readingTimeMinutes(body)` = words ÷ 200 rounded up, minimum 1 (FR7.2, assumption from requirements).
- [x] `src/resources/`: `articleResource.ts` gains `getHome`, `listArticles(filters)`, `getContributor`, `listContributors`; `useArticle.ts` gains matching hooks, including a paged hook for "Visa fler" that appends pages. Only `src/resources` imports Supabase; the lint rule and `src/architecture.test.ts` stay as they are.
- [x] Tests: mapper happy path and invalid data for each new type; reading time boundaries (0, 199, 200, 201 words); each resource call's request body and error mapping; paged hook appends and reports `hasMore`.

### Step 6: Design foundation (FR1, FR3, FR10, NFR5)
- [x] Add dependencies `tailwindcss` and `@tailwindcss/vite` (v4), `@fontsource-variable/archivo` and `@fontsource-variable/source-serif-4` (fonts bundled into the build, so served from our own domain, FR1.2).
- [x] Wire `@tailwindcss/vite` into `vite.config.ts`. Replace `src/styles/tokens.css` and `src/styles/global.css` with `src/styles/app.css`: `@import "tailwindcss"`, an `@theme` with the colour, type, spacing, breakpoint and motion tokens from `design-system-mapping.md`, base styles (focus ring, skip link, `prefers-reduced-motion` reset) and the font imports. Update `src/main.tsx`.
- [x] Shared components in `src/components/`: `ContentLabel`, `TreatedImage` (monochrome, orange diagonal placed by a stable hash of the image URL and kept off the centre, halftone corner, grain, reserved aspect ratio, FR3.1, FR3.3), `ComingSoonControl` (FR4.4), `Skeleton`, `EmptyState`, `LoadMore`, `FormatFilter`, `ArticleCard`, and `src/lib/motion.ts` (hover/lift/reveal classes that are no-ops under reduced motion, FR10).
- [x] Tests: one per component for its main behaviour (label text and colour classes; treated image reserves space and keeps alt text; coming-soon control is disabled and names "Kommer snart"; empty state shows its action; load more hides when done; filter marks one chip pressed; motion helper returns no movement under reduced motion).

### Step 7: Interface language (FR5)
- [x] `src/i18n/`: Swedish and English dictionaries for all interface text (navigation, labels, formats, sections, coverage areas, buttons, dates, empty, loading and error messages), a `LanguageProvider` that reads and writes the choice in `localStorage` (default Swedish, NFR8), sets `<html lang>`, and announces the switch in a polite live region; `useT()` and date formatting per language.
- [x] Move all existing hard-coded Swedish interface strings (layout, pages, `OriginLabel`, `StatusMessage`) into the dictionaries.
- [x] Tests: default Swedish; switching changes nav text and `<html lang>`; choice survives a remount; article `lang` is unaffected; dictionaries have the same keys in both languages.

### Step 8: Site shell (FR4)
- [x] `src/app/Layout.tsx` becomes `SiteHeader` (wordmark from `assets/design/torgny-wordmark.svg` copied to `public/`, tagline, sections with `aria-current`, coming-soon group, `LanguageSwitch`), `SiteMenu` (native `dialog`, focus moved in on open, returned to the menu button on close, Esc closes) and `SiteFooter`; skip link kept.
- [x] Routes in `src/app/App.tsx`: `/`, `/articles/:slug`, `/politik`, `/eu`, `/analys`, `/debatt`, `/ideer`, `/skribenter`, `/skribenter/:slug`, not-found.
- [x] Tests: current section marked; menu opens, keeps focus and returns it on Esc; language switch present in header, menu and footer.

### Step 9: Pages (FR6–FR9)
- [x] `HomePage`: `LeadStory`, `BigQuestionCard`, `OpposingViewsCard`, `NewsCard` (notice, EU monitor), `ContributorCard`, `AdCard` from `getHome`; empty slots left out; skeletons while loading; error with retry.
- [x] `ArticlePage` / `ArticleView`: editorial hero, byline with portrait, linked name, date, reading time and language badge, Source Serif reading column, pull quotes (`> ` lines in the body), figure credits, paired-article link, `AuthorBox`; metadata and not-found behaviour kept (FR7.6).
- [x] `SectionPage` (one component, section from the route): title, description, `FormatFilter` kept in `?format=`, 9 items then "Visa fler artiklar", empty state with "Visa alla", skeleton, error.
- [x] `ContributorPage` and `ContributorsPage`.
- [x] Tests: one per page for its happy path, plus the homepage empty-slot rule, the section empty state and "load more", the article pair link and reading time, and the contributor not-found.

### Step 10: End-to-end, accessibility and speed checks (NFR1–NFR3, NFR7)
- [x] Cypress: extend the stubbed `articles` API in `cypress/support/` with fixtures for `home`, `list`, `contributor` and `contributors`. Tests per page type (homepage, article, section, profile): happy path, empty state, error; axe with no serious or critical violations at 390 and 1440 px; no horizontal scrolling at 320, 834 and 1920 px; menu keyboard behaviour; language switch persists across reload; reduced motion emulated shows no movement. Existing `article.cy.ts` updated.
- [x] Lighthouse CI: add `@lhci/cli`, `lighthouserc.json` asserting LCP ≤ 2500 ms and CLS ≤ 0.1 on the mobile preset for `/`, an article and `/eu`, run against `vite preview` with the stubbed API (a small local stub server for the function), and a `lighthouse` job in `.github/workflows/ci.yml` that the deploy job waits for (NFR3).

### Step 11: Documentation
- [x] Update `supabase/README.md` for the new tables, the sample content migration and the function's actions. Note the build's own run notes in `code-summary.md`.

## Traceability

| Requirement | Steps |
|---|---|
| FR1.1–FR1.3 | 6 |
| FR2.1–FR2.7 | 2, 4, 5 |
| FR3.1–FR3.3 | 2, 6 |
| FR4.1–FR4.5 | 6, 8 |
| FR5.1–FR5.3 | 7 |
| FR6.1–FR6.5 | 4, 9 |
| FR7.1–FR7.6 | 4, 5, 9 |
| FR8.1–FR8.5 | 2, 4, 6, 9 |
| FR9.1–FR9.3 | 2, 4, 9 |
| FR10.1–FR10.3 | 6, 10 |
| FR11.1–FR11.3 | 3 |
| NFR1, NFR2 | 6, 8, 10 |
| NFR3 | 6, 10 |
| NFR4 | 4 (indexes, single queries per action) |
| NFR5 | 6 |
| NFR6 | 2, 5 |
| NFR7 | every step's tests, 10 |
| NFR8 | 7 |

## Assumptions

- Step 2 drops `articles.author_name`: the author now comes from the linked contributor (FR2.4), and keeping both would let them disagree. Existing rows are linked to "Torgnys redaktion" first, so no author is lost.
- Step 3 puts the production sample content in a migration rather than a separate script, so the existing pipeline applies it on merge; the migration only inserts with `on conflict do nothing`.
- Step 4 keeps one `articles` function with new actions rather than adding new functions, so the deploy pipeline and monitor stay as they are.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
