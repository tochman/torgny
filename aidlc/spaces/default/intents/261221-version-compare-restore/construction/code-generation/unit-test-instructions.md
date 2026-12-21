# Unit Test Instructions: compare and restore article versions (US-0609)

## Setup

Vitest with Testing Library is already configured. On this machine Vitest needs the zstd shim that the commands below load. Database tests use pgTAP and run **only in CI on a pull request**: there is no Docker on this machine.

## Commands

Run from the workspace root. They do not depend on each other, so they can run at the same time.

- **This work's tests:**
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src/editorial/versions.test.ts src/editorial/VersionsDialog.test.tsx src/editorial/ArticleEditPage.test.tsx src/resources/editorialResource.test.ts`
- **Types:** `npm run typecheck`
- **Lint:** `npx eslint src cypress`

## Tests for each requirement (Minimal)

| Requirement | Test |
|---|---|
| FR1.1, FR1.2 list of versions with what, when and who | `src/editorial/VersionsDialog.test.tsx`; `supabase/tests/article_versions.test.sql` |
| FR1.3, NFR1 only editors | `supabase/tests/article_versions.test.sql`, and the access tests in `supabase/tests/editor_tool.test.sql` |
| FR2.1 compared with the form, unsaved text included | `src/editorial/ArticleEditPage.test.tsx` |
| FR2.2, NFR2 marked words | `src/editorial/versions.test.ts`, `src/editorial/VersionsDialog.test.tsx` |
| FR2.3, FR2.4, FR2.5 other fields, no difference, missing fields | `src/editorial/VersionsDialog.test.tsx`, `src/resources/editorialResource.test.ts` |
| FR2.6, FR3.5 archived articles and external analyses | `src/editorial/VersionsDialog.test.tsx` |
| FR3.1, FR3.6 restored text is unsaved, then saved with the same revision check | `src/editorial/ArticleEditPage.test.tsx` |
| FR3.2 asks first, and cancelling changes nothing | `src/editorial/ArticleEditPage.test.tsx` |
| FR3.3, FR3.4 what stays and what is left empty | `src/editorial/versions.test.ts` |
| FR4.1 failed fetch and trying again | `src/editorial/VersionsDialog.test.tsx` |
| NFR3 four widths, both languages, axe | `cypress/e2e/editor.cy.ts` (CI) |
| NFR4 two different texts of 5,000 words within 1 second | `cypress/e2e/editor.cy.ts`, in a browser: coverage measurement slows the code in Vitest |
| NFR5 nothing written to logs | `src/resources/editorialResource.test.ts` |

## Expected coverage targets

No extra floor for this work. The project's floor of 80% of lines is checked by Build and Test on the full suite.

## Mocks and test data

- Mock `../resources/editorialResource` with `vi.hoisted`, as the tests beside these files do. Render with `renderAsEditor`.
- Build articles and versions with the factories in `src/test/editorialFactories.ts`. Add one for a version.
- pgTAP: one transaction that is rolled back, with the same `pg_temp` helpers as `supabase/tests/article_archive.test.sql`.
- Cypress: add the new function to `cypress/support/editorialStub.ts`.
