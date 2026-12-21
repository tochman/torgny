# Code Summary: compare and restore article versions (US-0609)

## Files

**Created**
- `supabase/migrations/20261225090000_article_versions.sql`: the read function `public.editorial_versions(uuid)`
- `supabase/tests/article_versions.test.sql`: 8 pgTAP tests
- `src/editorial/versions.ts`, `versions.test.ts`: word comparison and the rules for restoring
- `src/editorial/VersionsDialog.tsx`, `VersionsDialog.test.tsx`: the dialog

**Changed**
- `src/editorial/`: `ArticleEditPage.tsx` and its test, `model.ts`, `texts.ts`
- `src/resources/editorialResource.ts` and its test, `src/test/editorialFactories.ts`
- `cypress/support/editorialStub.ts`, `cypress/e2e/editor.cy.ts`
- `supabase/tests/editor_tool.test.sql`: 25 functions instead of 24
- `supabase/README.md`, `docs/epics/EPIC-06-editorial-operations-and-moderation.md` (FR5.1)

No table, column or npm dependency was added.

## Key decisions

- Restoring only fills the form. `editorial_save` stores it with the checks it already has.
- The restore button is disabled while something is being saved or published, so an old version is never mixed with a text on its way.
- The address stays after a restore, also when the restored headline is changed later.
- The tool asks first when the form has unsaved changes, or when its text is not the same as any kept version.
- An unloaded or failed list of contributors counts as unknown, not as "contributor removed".
- A changed part above about 5,000 by 5,000 words is shown as removed and added whole.

## Tests

| Check | Result |
|---|---|
| The four test files of this work | 118 passed, 0 failed (35 new) |
| `src/architecture.test.ts` | 18 passed, 0 failed |
| Types and ESLint | clean |
| Two different texts of 5,000 words (NFR4), in Cypress | passes; 190 ms for the whole test, limit 1 second |
| `cypress/e2e/editor.cy.ts` in Electron on this Mac | 15 of 16 passed, with all four widths |

**Written but not executed**
- The migration, `article_versions.test.sql` and the changed count in `editor_tool.test.sql`: they need Docker, which this machine does not have. They run in CI on a pull request.
- The full Vitest suite and the coverage floor, after the repair: left to Build and Test.

## Repair after Build and Test (loop-back 1)

Two tests were changed, and no app code:
- The time limit for 5,000 words moved from Vitest to Cypress. Coverage measurement slowed the code in Vitest to over a second.
- The test of four widths scrolls to a field further down in the dialog.

The one browser test that still fails is older: "writes, formats, adds an image, previews and publishes by keyboard alone". It stops where an arrow key should change a closed list, most likely because macOS opens the list instead. It passed in CI on Linux on 2026-12-18.

## Deviations from the plan

- The restore button is also hidden when the version equals the form, or when only fields that cannot be restored differ. A line then says why.
- "Not saved yet" is left out when the restored text equals what is already stored.
- More tests than the plan's estimate of about 15.

## Known limits

- A lead image that is still uploading when a version is restored replaces the restored image when it is ready, as any upload does today.
- The tool may ask one time too many for an AI-written piece whose format was changed by migration `20261221090000`. Nothing is lost.
- The migration list in `supabase/README.md` already lacked `20261223090000_article_archive.sql`. It was left as it is.
