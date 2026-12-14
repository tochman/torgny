# Code Summary: Implement the Torgny design

Express scope, no Units. Built from `code-generation-plan.md` (all steps ticked) and `unit-test-instructions.md`, test-after.

## What was built

- **Content model (FR2, FR3.2, FR9).** New `contributors` and `ads` tables. Articles gain `format`, `sections` (tags), `coverage_area`, a required contributor, an optional opposing-view pair, image alt text and credit, and a generated `body_word_count` for reading time. Existing articles move to the "Torgnys redaktion" contributor; `author_name` is dropped. Row level security stays select-only on published rows.
- **Sample content (FR11).** An insert-only, repeatable migration adds the fictional writers Bart Ketling, Erik Lund, Sofia Nilsson and Torgny EU-monitor, one or more articles in every format and section, and an ad from the fictional sponsor Nordic Energy Group. There are 7 openly licensed Wikimedia Commons photos with credits in `public/images/sample/CREDITS.md`, none showing identifiable people. The portraits are made only from the `assets/design/` references.
- **`articles` function (FR2.7, FR6.2, FR7, FR8, FR9).** Five actions: `get` (with contributor, article count and the other side of a pair), `list` (section, format and contributor filters, 9 per page by default), `home` (the newest item for each slot), `contributor` and `contributors`. Input is validated, and errors come back as 400, 404 or 500 with details only in the log.
- **Frontend domain and resources.** New mappers and types, paged `useArticleFeed`, and `useHome`, `useContributor` and `useContributors`.
- **Design foundation (FR1, FR3, FR10).** Tailwind v4 with Torgny tokens in `src/styles/app.css`. Archivo and Source Serif 4 are self-hosted. Shared components: `ContentLabel`, `TreatedImage` (monochrome, an orange band placed by a stable hash, halftone, grain, reserved space), `ComingSoonControl`, `Skeleton`, `EmptyState`, `LoadMore`, `FormatFilter`, `ArticleCard` and `ArticleMeta`. Motion helpers in `src/lib/motion.ts` turn off all movement under reduced motion.
- **Interface language (FR5).** Swedish and English dictionaries with the same keys, `LanguageProvider` (stored in `localStorage`, Swedish by default, sets `<html lang>`, announces the switch) and a `LanguageSwitch` in the header, menu and footer. Articles and cards keep their own `lang`.
- **Site shell (FR4).** `SiteHeader` has the wordmark, tagline, sections marked with `aria-current` and the "Kommer snart" controls. `SiteMenu` is a native modal dialog: focus moves to the first section, Tab stays inside, and Esc or Close returns focus to the menu button. `SiteFooter` and the skip link are in place. Routes: `/`, `/articles/:slug`, `/politik`, `/eu`, `/analys`, `/debatt`, `/ideer`, `/skribenter`, `/skribenter/:slug` and not-found.
- **Pages (FR6 to FR9).** Homepage modules (lead story with a headline that reveals word by word, Big Question, Opposing Views, Notis, EU-monitor, contributor card, ad); empty slots are left out. Article page with hero, byline, serif reading column, subheadings, pull quotes, figures with credits, pair link and "Om skribenten". Section pages with a format filter kept in `?format=`, 9 articles then "Visa fler artiklar", focus moved to the first new card, and empty states. Contributor profile and contributor list.
- **Checks (NFR1 to NFR3, NFR7).** Cypress specs for every page type and the site shell. The `articles` stub runs the real handler over sample data (`cypress/fixtures/site.ts`). Lighthouse CI (`lighthouserc.json`) runs against `vite preview` plus `scripts/articles-stub-server.ts`, and a new `lighthouse` CI job must pass before `deploy`.
- **Docs.** `supabase/README.md` describes the tables, migrations, the function's actions and the tests.

## Files

Created:
- `supabase/migrations/20261215090000_content_model.sql`, `supabase/migrations/20261215090100_sample_content.sql`, `supabase/tests/content_model.test.sql`
- `public/images/sample/*.webp` (7 photos, 4 portraits), `public/images/sample/CREDITS.md`, `public/torgny-wordmark.svg`
- `src/styles/app.css`, `src/i18n/{dictionaries.ts,language.ts,LanguageProvider.tsx,language.test.tsx}`
- `src/lib/{motion.ts,motion.test.ts,imageTreatment.ts,text.ts}`, `src/domain/articleBody.ts`
- `src/app/{SiteHeader,SiteMenu,SiteFooter,LanguageSwitch}.tsx`, `src/app/navigation.ts`
- `src/components/{ContentLabel,TreatedImage,ComingSoonControl,Skeleton,EmptyState,LoadMore,FormatFilter,ArticleCard,ArticleMeta,ArticleFeedList}.tsx`, `src/components/components.test.tsx`
- `src/components/home/{LeadStory,BigQuestionCard,OpposingViewsCard,NewsCard,ContributorCard,AdCard}.tsx`
- `src/pages/{SectionPage,ContributorPage,ContributorsPage}.tsx`, `src/pages/{SectionPage,ContributorPage}.test.tsx`
- `src/test/render.tsx`, `src/test/sampleContentMigration.test.ts`
- `cypress/e2e/{home,section,contributor,shell}.cy.ts`, `cypress/fixtures/site.ts`, `cypress/support/inMemoryRepository.ts`
- `scripts/articles-stub-server.ts`, `lighthouserc.json`

Modified:
- `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.node.json`, `index.html`, `.github/workflows/ci.yml`, `cypress/tsconfig.json`
- `supabase/functions/_shared/articleHandler.ts` (+ test), `supabase/functions/articles/index.ts`, `supabase/seed.sql`, `supabase/tests/articles.test.sql`, `supabase/README.md`
- `src/main.tsx`, `src/app/{App,Layout}.tsx` (+ App test), `src/domain/article.ts` (+ test), `src/resources/{articleResource,useArticle,supabaseClient}.ts` (+ tests), `src/hooks/useDocumentMeta.ts` (+ test), `src/components/{ArticleView,StatusMessage}.tsx` (+ ArticleView test), `src/pages/{HomePage,ArticlePage,NotFoundPage}.tsx` (+ tests), `src/test/{factories,setup}.ts`, `cypress/e2e/article.cy.ts`, `cypress/support/commands.ts`

Deleted: `src/styles/tokens.css`, `src/styles/global.css` (replaced by `app.css`), `src/components/OriginLabel.tsx` (replaced by `ContentLabel` with format labels), `cypress/fixtures/article-*.json` (replaced by `cypress/fixtures/site.ts`).

## How to run

```bash
npm ci
npm run test:unit            # Vitest
npm run test:coverage        # Vitest with the 80% line floor
npm run typecheck && npm run lint
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build
npm run test:e2e:ci          # Cypress against vite preview, articles function stubbed
npm run lighthouse           # needs a build made with VITE_SUPABASE_URL=http://localhost:54321; starts preview + the stub
npx supabase start && npx supabase test db   # pgTAP, needs Docker
```

## Test results (run 2026-12-14)

| Check | Result |
|---|---|
| Unit tests (`vitest run src supabase/functions/_shared`) | 17 files, 159 tests passed |
| Coverage (src) | Lines 98.13% (525/535), Statements 96.31%, Branches 94.83%, Functions 96.41%; floor 80% unchanged |
| Typecheck (`tsc -b` + Cypress tsconfig) | 0 errors |
| Lint (`eslint .`) | 0 errors, 0 warnings |
| Build | Passed. JS 325 kB (99.9 kB gzip), CSS 41.8 kB (8.9 kB gzip) |
| Cypress (`npm run test:e2e:ci`) | 5 specs, 44 tests passed (axe at 390 and 1440 px, no sideways scrolling at 320, 834 and 1920 px, menu keyboard behaviour, language kept after reload, reduced motion) |
| Lighthouse mobile, 3 runs per URL | `/` LCP 1.72 to 1.74 s; article LCP 2.30 to 2.33 s; `/eu` LCP 0.75 s; CLS at most 0.002; all assertions passed |
| pgTAP (`supabase test db`) | **Not run**: Docker is not installed on this machine (`docker: command not found`). The CI `database` job runs it. |
| `supabase/functions/articles/index.ts` | Checked with `tsc` with only Deno globals missing; Deno itself was not run |

## Deviations from the plan

1. **`body_word_count` generated column.** It was not named in the plan. Cards need reading time, and this keeps article bodies out of list responses.
2. **The browser uses `@supabase/functions-js` instead of the full `supabase-js` client.** On the first Lighthouse run the article page's LCP was 2.6 to 2.7 s, which failed NFR3. The browser only calls `functions.invoke`, so `src/resources/supabaseClient.ts` now builds Supabase's own `FunctionsClient`. It has the same API and error classes, and the gzipped bundle dropped from 155 kB to 100 kB. This added a dependency the plan does not name. `@supabase/supabase-js` stays in `package.json` and is still used by the Deno function. The resource boundary and `architecture.test.ts` are unchanged.
3. **Other performance changes, also for NFR3.** `<main>` is at least one screen tall so the footer no longer jumps (article CLS was 0.198). The Big Question image loads eagerly, `index.html` preconnects to the function's origin, and the favicon points to `public/torgny-wordmark.svg`.
4. **"Om Torgny" and "Kontakt"** have no pages yet, so the footer and menu show them as plain text with "Kommer snart" instead of links.
5. **`OriginLabel` was removed.** Format labels from `ContentLabel` replace it, because the design labels content by format (ANALYS, NOTIS and so on).
6. **`useDocumentMeta`'s `lang` is now optional.** `<html lang>` follows the interface language (FR5.3), and each article sets its own `lang` on `<article>`. `og:locale` still follows the article.
7. **The headline reveal animates one word at a time, with words grouped two by two for timing.** Grouped spans that could not wrap caused sideways scrolling at 320 px.
8. **Cypress and Lighthouse use the real handler over sample data** (`cypress/fixtures/site.ts`, `cypress/support/inMemoryRepository.ts`) instead of static JSON fixtures, so the stubs follow the production contract.

## Not done or not verified

- **pgTAP tests** (`supabase/tests/content_model.test.sql`, `articles.test.sql`) were written but not run here (no Docker). The CI `database` job will run them.
- **NFR4** (function p95 under 1 s) is left to the existing production monitor. The new queries use the indexes the migration adds.
- **Mockup fidelity (FR6.4)** was checked by viewport, overflow and axe tests, and only spot-checked by eye on two homepage screenshots (320 and 1440 px). There is no pixel comparison, and the tablet and other pages have not had a visual review.
- **Deploy order.** The migration drops `author_name` before the new function is deployed (CI applies migrations first). The old function may fail for the minute between those two steps.
- LHCI writes a `.lighthouseci/` folder when it runs. It is not in `.gitignore` (the person's file), so it was deleted after each local run. Adding it to `.gitignore` is suggested.
- Sample photo downloads used for conversion are in `coverage/sample-src/`, which is gitignored scratch.
- Process notes: a few files were edited from the shell rather than with the file tools: one `content_model.test.sql` edit with a Python script and one `supabaseClient.test.ts` rename with `sed`. A `git rm --cached` on the old CSS files was undone with `git add` before the files were deleted. Nothing was committed, pushed or deployed, and nothing touched production.
