# Unit test instructions

## Framework

Vitest with Testing Library and jsdom, already set up in `vitest.config.ts` and `src/test/setup.ts`. Nothing needs to be installed beyond `npm ci`.

## Run this work's tests

From the project root. Before any change is made:

```bash
npx vitest run src/domain/article.test.ts src/components/ArticleView.test.tsx src/pages/ArticlePage.test.tsx src/app/App.test.tsx src/architecture.test.ts src/i18n/language.test.tsx
```

After the build, with the new test files:

```bash
npx vitest run src/editorial src/resources/editorialResource.test.ts src/domain/articleBody.test.ts src/domain/article.test.ts src/components/ArticleView.test.tsx src/pages/ArticlePage.test.tsx src/app/App.test.tsx src/architecture.test.ts src/i18n/language.test.tsx
```

The database rules and the whole chain are tested separately, and need Docker. CI runs both in its "Database tests" job:

```bash
npx supabase test db supabase/tests/editor_tool.test.sql
```

```bash
npx vitest run --config vitest.integration.config.ts
```

Run `npx supabase start` first.

## What to test

Minimal strategy: one test per requirement, and at least one normal case per new component. Implement each layer first, then write and run its tests. Access control (NFR1) is tested fully, for every kind of caller and every function.

| Requirement | Test file |
|---|---|
| FR1.1 to FR1.4, FR1.7 sign-in, no access, sign out, session that ends | `src/editorial/session.test.tsx` |
| FR1.4 to FR1.6, NFR1 who may do what | `editor_tool.test.sql`, `editorTool.integration.test.ts` |
| FR1.8 no link from the public site | `src/app/App.test.tsx` |
| FR2.1 to FR2.3 list, states, filter and search | `src/editorial/ArticleListPage.test.tsx`, `editor_tool.test.sql` |
| FR3.1 to FR3.3 fields, language, only a headline | `src/editorial/ArticleEditPage.test.tsx`, `editor_tool.test.sql` |
| FR3.4 address from headline, locked later | `src/editorial/slug.test.ts`, `editor_tool.test.sql` |
| FR3.5 protected labels | `src/editorial/ArticleEditPage.test.tsx`, `editor_tool.test.sql` |
| FR3.6 to FR3.8 saved state, warning, failed save, somebody else saved | `src/editorial/ArticleEditPage.test.tsx`, `editor_tool.test.sql` |
| FR4.1 buttons | `src/editorial/formatting.test.ts`, `src/editorial/BodyField.test.tsx` |
| FR4.2, FR4.3 how it looks to readers, unsafe links and HTML | `src/domain/articleBody.test.ts`, `src/components/ArticleView.test.tsx` |
| FR5.1, FR5.2 file types, size, scaling | `src/editorial/imageFile.test.ts`, `editor_tool.test.sql` |
| FR5.3, FR7.1, FR7.2 check before publishing | `src/editorial/publishCheck.test.ts`, `editor_tool.test.sql` |
| FR6.1, FR6.2 preview with missing parts, banner | `src/editorial/ArticlePreview.test.tsx` |
| FR7.3 Swedish time, also when the clock changes | `src/editorial/stockholmTime.test.ts` |
| FR7.4 hidden until its time | `editor_tool.test.sql` |
| FR7.5 to FR7.9 schedule, publish changes, discard, unpublish, failure | `src/editorial/PublishPanel.test.tsx`, `editor_tool.test.sql` |
| FR8.1 to FR8.3 contributors | `src/editorial/ContributorsPage.test.tsx`, `editor_tool.test.sql` |
| FR9.1 to FR9.3 the record, and that it is not public | `editor_tool.test.sql` |
| NFR2 public pages do not load the tool | `src/architecture.test.ts`, `cypress/e2e/editor.cy.ts` |
| NFR3, NFR4 keyboard, axe and screen sizes | `cypress/e2e/editor.cy.ts` |
| NFR5, NFR6 both languages, not indexed | `src/editorial/session.test.tsx` |
| NFR8 nothing sensitive in the log | `src/resources/editorialResource.test.ts` |

FR10 is documentation. NFR7 and the monitor in NFR9 are checked at release.

## Coverage

The project has an 80% line coverage floor in `vitest.config.ts`. Build and Test checks it on the full test suite. It must not be lowered. The commands above do not measure coverage.

## Stand-ins

- Page tests replace `../resources/editorialResource` with `vi.mock`. Resource tests replace the Supabase client. No unit test calls a real service.
- jsdom cannot decode or draw images: `imageFile.ts` takes the decoding and drawing as parameters, and the test passes its own. Cypress tests it with a real file.
- Time tests set the time zone and the current time explicitly.
- Cypress uses a stand-in for Supabase in `cypress/support/`. Nothing leaves the computer.

## Test data

Build articles and contributors with `src/test/factories.ts`. Database tests run in one transaction that is rolled back, with their own users and articles. Accounts in the integration test exist only in CI's temporary database, with passwords made up at random for each run. No real account or password is used in any test.
