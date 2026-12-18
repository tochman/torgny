# Code Summary: archive, restore and permanent delete of articles (US-0612)

All 10 plan steps are built.

## What was built

- **Database** (`supabase/migrations/20261223090000_article_archive.sql`):
  - Columns `editorial.articles.archived_at`, `editorial.editors.is_admin` and `editorial.draft_runs.deleted_article_id`, with the finished-run rule relaxed so that a run can outlive its article.
  - Tables `article_removals` (the record of who did what), `deleted_slugs` and `image_deletions`.
  - Three triggers refuse changes to an archived article.
  - `slug_taken` now also checks deleted addresses.
  - `allow_admin` grants the administrator right; `remove_editor` clears it.
  - `editorial_get` and `editorial_list` report `archived`, and `editorial_get` also reports `may_delete`.
  - New functions `editorial_archive`, `editorial_restore` and `editorial_delete`.
  - Storage rules let an administrator remove only the image files listed for removal.
- **Client**:
  - `model.ts` and `editorialResource.ts` add archive, restore and delete. Delete also removes the image files, and reports `imagesLeft` when that fails.
- **Editor tool**:
  - The list hides archived articles behind the filter "Arkiverade".
  - The publish panel has Archive, with a live warning and an optional reason.
  - An archived article is read-only, with Restore for every editor and Radera permanent for administrators. The delete confirmation names the headline.
- **Docs**: `supabase/README.md` gains a section "Archive and delete articles".

## Tests

- `supabase/tests/article_archive.test.sql`: 28 pgTAP tests covering FR1–FR5 and NFR1. They run in CI, because this machine has no Docker.
- `supabase/tests/editor_tool.test.sql`: the function count goes from 21 to 24, and the list of functions open to everyone is updated.
- Vitest:
  - `editorialResource.test.ts`, `ArticleListPage.test.tsx`, `ArticleEditPage.test.tsx` and `PublishPanel.test.tsx` all pass: 115 tests.
  - The full unit suite passes: 963 tests.
- `tsc --noEmit` and `eslint` report no errors.
- Locally, Vitest needs a git-ignored shim for `zlib.createZstdDecompress`, because Node 22.14 lacks it. CI's Node has it.

## Changes from the plan

1. Only `editorial.may_remove_image` is granted to `authenticated`, not `is_admin_now`.
2. Changing only `paired_article_id` on an archived article is allowed, so deleting the article it is paired with works.
3. Ad images (`public.ads.image_url`) are never listed for removal.
4. A reason is limited to 1000 characters, checked by `editorial.removal_reason`.
5. Three files outside the plan's list changed:
   - `Dialog.tsx`: the reason field.
   - `paths.ts`: the message shown after a delete.
   - `src/test/editorialFactories.ts`: the new fields.
6. Read-only fields use a disabled `fieldset`. Analysis links are hidden on an archived article.
7. The new tests found a real bug: Archive sent an empty reason. It is fixed.
