# Unit Test Instructions: archive, restore and permanent delete of articles (US-0612)

Testing Contract: test-after, Minimal strategy (one test per requirement, a happy-path test per component). The existing suite must stay green.

## Test framework

- **Frontend and client:** Vitest with jsdom and Testing Library, configured in `vitest.config.ts` (unchanged).
- **Database:** pgTAP files in `supabase/tests/`, run by `supabase test db` in CI. This machine has no Docker, so database tests are not run locally: they run in the GitHub Actions workflow on the pull request.

## How to run this work's tests

Vitest, from the project root:

```bash
npx vitest run src/resources/editorialResource.test.ts src/editorial/ArticleListPage.test.tsx src/editorial/ArticleEditPage.test.tsx src/editorial/PublishPanel.test.tsx
```

Type check and lint of the changed files, from the project root:

```bash
npx tsc --noEmit
```

```bash
npx eslint src/resources/editorialResource.ts src/editorial/model.ts src/editorial/ArticleListPage.tsx src/editorial/ArticleEditPage.tsx src/editorial/PublishPanel.tsx src/editorial/texts.ts
```

Database tests (CI only; listed here for Build and Test, which reads the CI result):

```bash
supabase test db supabase/tests/article_archive.test.sql supabase/tests/editor_tool.test.sql
```

## Expected coverage

The express plan sets no line-coverage floor. Any coverage threshold in `vitest.config.ts` applies to the whole suite and is checked by Build and Test on the full run, not by the scoped command above; it is not changed by this work.

## Mocking and stubbing

- `editorialResource.test.ts`: mock `getEditorialClient()` as the existing tests do, with `rpc` and `storage.from().remove` as `vi.fn()`, so the archive, restore and delete calls and the image removal can be checked without a network.
- Page tests: mock `src/resources/editorialResource` as the existing page tests do; give articles `archived` and `mayDelete` explicitly.
- pgTAP: create editors and articles inside the test transaction with the helpers and `set local role` / `request.jwt.claims` pattern of `party_attitudes.test.sql`; everything rolls back.

## Test data

- Articles built with the existing fixtures in each test file, plus `archived: true/false` and `mayDelete: true/false`.
- Image addresses in tests use the real pattern `https://<project>.supabase.co/storage/v1/object/public/images/<uuid>.jpg`, with one image shared by two articles and one used only by the deleted article.
