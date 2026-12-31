# Test Instructions: Writing and Pictures (U4)

The strategy is Standard: five to eight tests for each part, and tests of the important boundaries. The order is test-after, one layer at a time.

**Only this part's own tests are run while it is built.** The product owner decided it on 2026-12-31. The whole suite is run in Build and Test, after part 6. Never run `npm test`, `npx vitest run` without files, or Cypress without `--spec`.

## Tools

Vitest for units and pages, Cypress with axe in the browser, and pgTAP and Vitest against a real local Supabase in CI. All of them are already set up. No configuration is changed.

## Commands

**Before the first step**, to see that the test runner works, with files that exist today:

```bash
npx vitest run src/editorial/WriteTextPage.test.tsx src/editorial/BodyField.test.tsx src/editorial/ArticlePreview.test.tsx src/resources/contributorResource.test.ts
```

**After each step:** only the test files of the files that were changed.

**Units and pages of this part**, once at the end:

```bash
npx vitest run src/editorial/WriteTextPage.test.tsx src/editorial/MyTextsPage.test.tsx src/editorial/DeleteTextDialog.test.tsx src/editorial/PrivatePictures.test.tsx src/editorial/BodyField.test.tsx src/editorial/ArticlePreview.test.tsx src/editorial/ArticleEditPage.test.tsx src/editorial/VersionsDialog.test.tsx src/editorial/AccessSection.test.tsx src/editorial/ContributorsPage.test.tsx src/editorial/publishCheck.test.ts src/resources/contributorResource.test.ts src/resources/accessResource.test.ts src/resources/editorialResource.test.ts src/components/ArticleView.test.tsx src/components/components.test.tsx src/preview/linkPreview.test.ts src/preview/edge.test.ts src/architecture.test.ts supabase/functions/_shared/picturesHandler.test.ts supabase/functions/_shared/picturesRepository.test.ts
```

**In the browser**, once at the end:

```bash
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build && npx start-server-and-test preview http://localhost:4173 'cypress run --spec cypress/e2e/contributor-pictures.cy.ts,cypress/e2e/contributor-writing.cy.ts,cypress/e2e/contributor-decisions.cy.ts'
```

**Database, storage and the whole chain: only on GitHub.** This computer has no Docker. They run in the job "Database tests (pgTAP)" on a push to the draft pull request. Push when their result is needed, and wait only for that job:

| File | What it tests |
|---|---|
| `supabase/tests/contributor_pictures.test.sql` | Rules for pictures, deleting, the cleaning |
| `supabase/tests/contributor_writing.test.sql`, `contributor_decisions.test.sql` | The earlier parts, apart from what is no longer refused |
| `supabase/tests/contributorWriting.integration.test.ts` | The whole chain with real files, through the tool's own calls |

## Expected Coverage

The project's floor is 80% of the lines in `src/`. Build and Test checks it on the whole suite. The commands above do not measure it. Every rule in `rules.md` has at least one test.

## Stand-ins

- **The calls in `src/resources/`** are replaced with `vi.mock` in the tests of pages.
- **Drawing a picture:** jsdom cannot do it, so today's stand-in for the preparation is used. In Cypress the browser draws a real, small picture.
- **In Cypress** the backend is the stand-in in `cypress/support/editorialStub.ts`.
- **Time:** in the database, the times of the rows and files are changed instead of the clock.

## Test Data

- Names and addresses are invented, and addresses end in `example.org`.
- Pictures are made in the tests, a few pixels large.
- The helper that makes a contributor who may write is used as it is.
- The pgTAP files roll everything back. The test of the whole chain deletes the files it adds.
