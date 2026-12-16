# Unit Test Instructions

## Setup

The project's own setup is used: Vitest with Testing Library for the site and the functions, pgTAP for the database, and Cypress for whole pages. Nothing is installed beyond `npm ci`.

## Run this work's tests

Unit tests:

```bash
npx vitest run supabase/functions/_shared/articleHandler.test.ts src/domain/article.test.ts src/components/ArticleView.test.tsx src/components/ArticleSources.test.tsx src/pages/SectionPage.test.tsx
```

The database tests (`supabase/tests/analysis_languages.test.sql`) and the whole chain (`supabase/tests/feed.integration.test.ts`) need Docker. This machine has none, so they run in CI on a pull request.

## Expected coverage

One test for each requirement in FR1 and FR2. The project's floor of 80% of lines is checked by Build and Test on the full suite.

## Stand-ins and test data

- The function's tests use the repository kept in memory that `articleHandler.test.ts` already has. It must follow the same rule as the real one: only published articles are found.
- Cypress uses the articles in `cypress/fixtures/site.ts` through `cypress/support/inMemoryRepository.ts`.
- The database tests make their own sources and analyses and roll everything back.
