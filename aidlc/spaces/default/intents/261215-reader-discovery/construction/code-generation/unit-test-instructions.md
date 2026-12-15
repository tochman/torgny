# Unit test instructions

## Framework

Vitest with Testing Library and jsdom, already set up in `vitest.config.ts` and `src/test/setup.ts`. Nothing needs to be installed beyond `npm ci`.

## Run this work's tests

From the project root. Before any change is made:

```bash
npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/resources/articleResource.test.ts src/resources/useArticle.test.tsx src/components/components.test.tsx src/pages/ArticlePage.test.tsx src/pages/SectionPage.test.tsx src/pages/ContributorPage.test.tsx src/pages/HomePage.test.tsx src/app/App.test.tsx
```

After the build, with the three new test files:

```bash
npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/resources/articleResource.test.ts src/resources/useArticle.test.tsx src/components/components.test.tsx src/components/RelatedContent.test.tsx src/pages/ArticlePage.test.tsx src/pages/SectionPage.test.tsx src/pages/SearchPage.test.tsx src/pages/AboutPage.test.tsx src/pages/ContributorPage.test.tsx src/pages/HomePage.test.tsx src/app/App.test.tsx
```

The database rules are tested separately, and need Docker:

```bash
npx supabase test db supabase/tests/reader_discovery.test.sql
```

Run `npx supabase start` first. CI runs the same tests in its "Database tests" job.

## What to test

Minimal strategy: one test per requirement, and at least one normal case per new component. Implement each layer first, then write and run its tests.

| Requirement | Test file |
|---|---|
| FR1.1 to FR1.4 which articles and contributors, in which order | `articleHandler.test.ts` |
| FR1.5 sponsored label and a neutral heading | `RelatedContent.test.tsx` |
| FR1.6 nothing related, or a failed request | `RelatedContent.test.tsx`, `ArticlePage.test.tsx` |
| FR2.1 the header and menu open search | `App.test.tsx` |
| FR2.2, FR2.4 matching and ranking | `reader_discovery.test.sql` |
| FR2.3 contributors, at most three | `reader_discovery.test.sql`, `articleHandler.test.ts`, `SearchPage.test.tsx` |
| FR2.5 what a hit shows | `SearchPage.test.tsx` |
| FR2.6, FR2.7 filters and text in the address | `SearchPage.test.tsx`, `articleHandler.test.ts` |
| FR2.8 number of hits, load more | `SearchPage.test.tsx` |
| FR2.9 no hits, clearing filters keeps the text | `SearchPage.test.tsx` |
| FR2.10 length limits and special characters | `articleHandler.test.ts`, `SearchPage.test.tsx`, `reader_discovery.test.sql` |
| FR2.11, NFR4 drafts are never found | `reader_discovery.test.sql` |
| FR3.1, FR3.2, FR3.4 the page in both languages | `AboutPage.test.tsx` |
| FR3.3, FR4.1 links from the footer and menu | `App.test.tsx` |
| FR3.5, FR4.2 nothing promised that does not exist | `AboutPage.test.tsx` |
| FR4.1 the e-mail link | `AboutPage.test.tsx` |
| FR5.1 to FR5.3 the controls are gone | `App.test.tsx`, `HomePage.test.tsx`, `ContributorPage.test.tsx` |
| NFR5 the search text is not logged | `articleResource.test.ts`, `useArticle.test.tsx` |
| A new page starts at the top | `App.test.tsx` |

FR4.3 is a step in the deploy job, not a unit test.

## Coverage

The project has an 80% line coverage floor in `vitest.config.ts`. Build and Test checks it on the full test suite. It must not be lowered. The commands above do not measure coverage.

## Stand-ins

- Handler tests use the in-memory `fakeRepository` in `articleHandler.test.ts`.
- Page tests replace `../resources/useArticle` with `vi.mock`, as `SectionPage.test.tsx` does today. `App.test.tsx` replaces the whole module, so new hooks must be added there.
- Resource tests replace the Supabase client. No test calls a real service.
- jsdom has no scrolling: replace `window.scrollTo` and `scrollIntoView` in the tests that check them.

## Test data

Build rows and domain objects with `src/test/factories.ts`. Database tests run in one transaction that is rolled back, with their own articles and words that the sample content does not contain.
