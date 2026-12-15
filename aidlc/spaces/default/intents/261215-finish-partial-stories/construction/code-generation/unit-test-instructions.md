# Unit test instructions

## Framework

Vitest with Testing Library and jsdom, already set up in `vitest.config.ts` and `src/test/setup.ts`. Nothing needs to be installed beyond `npm ci`.

## Run this work's tests

From the project root:

```bash
npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/resources/articleResource.test.ts src/resources/useArticle.test.tsx src/components/components.test.tsx src/components/ArticleView.test.tsx src/pages/SectionPage.test.tsx src/pages/ContributorPage.test.tsx src/pages/HomePage.test.tsx src/app/App.test.tsx
```

All of these files exist today, so the command runs before any change is made.

The database rules are tested separately, and need Docker:

```bash
npx supabase test db supabase/tests/finish_partial_stories.test.sql
```

Run `npx supabase start` first. CI runs the same tests in its "Database tests" job.

## What to test

Minimal strategy: one test per requirement, and at least one normal case per new component. Implement each layer first, then write and run its tests.

| Requirement | Test file |
|---|---|
| FR1.1, FR1.4 origin on the article page, beside the format | `ArticleView.test.tsx` |
| FR1.2, FR1.3 origin on cards, sponsored label | `components.test.tsx`, `HomePage.test.tsx` |
| FR2.1 same formats in site, function and migration | `article.test.ts` |
| FR2.2 an unknown format does not break the list | `article.test.ts`, `components.test.tsx` |
| FR2.3, FR3.4 only available options are offered | `SectionPage.test.tsx`, `articleHandler.test.ts` |
| FR3.1 Sverige page and its place in the menu | `SectionPage.test.tsx`, `App.test.tsx` |
| FR3.2, FR3.3, FR3.5 combined filters in the address | `SectionPage.test.tsx`, `articleHandler.test.ts` |
| FR3.6 empty result and clearing | `SectionPage.test.tsx` |
| FR3.7 unknown values, unusable topic | `SectionPage.test.tsx`, `articleHandler.test.ts` |
| FR3.8 interface language does not filter | `SectionPage.test.tsx` |
| FR4.1, FR4.2 profile language | `article.test.ts`, `ContributorPage.test.tsx` |
| FR5.1 to FR5.3, FR5.5 placement and period | `finish_partial_stories.test.sql` |
| FR5.4 the homepage asks for the active ad | `articleHandler.test.ts` |

Each new parser or filter also gets error cases: an invalid value, and a value that matches nothing.

## Coverage

The project has an 80% line coverage floor in `vitest.config.ts`. Build and Test checks it on the full test suite. It must not be lowered. The command above does not measure coverage.

## Stand-ins

- Handler tests use the in-memory `fakeRepository` in `articleHandler.test.ts`.
- Page tests replace `../resources/useArticle` with `vi.mock`, as `SectionPage.test.tsx` does today.
- Resource tests replace the Supabase client. No test calls a real service.

## Test data

Build rows and domain objects with `src/test/factories.ts`. Give ads explicit dates, and pass the current time in as a value instead of depending on the clock. Database tests run in one transaction that is rolled back, where `now()` stands still, so exact start and end times can be tested.
