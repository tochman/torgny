# Code Generation Plan: archive, restore and permanent delete of articles (US-0612)

## Summary

- Builds: archive and restore for every editor, permanent delete for a new administrator right, the record of who did what, and the editor tool's buttons, marks and confirmations
- Touches: new migration `supabase/migrations/20261223090000_article_archive.sql`, `src/resources/editorialResource.ts`, `src/editorial/model.ts`, `ArticleListPage.tsx`, `ArticleEditPage.tsx`, `PublishPanel.tsx`, `texts.ts`, tests in `supabase/tests/` and `src/`
- Tests: about 14: one pgTAP file (archive, restore, refusals, delete, record, images, address), the function count in `editor_tool.test.sql`, and Vitest for the client and the two pages

Zero-Unit work (express plan): one build, no Units. Requirements: `inception/requirements-analysis/requirements.md` (FR1-FR5, NFR1-NFR5). Code map: `aidlc/spaces/default/codekb/torgny/` ("Archive and Delete: Where It Fits"). Testing Contract: test-after, Minimal.

## How it fits together

- **Archived is a mark, not a new state.** `editorial.articles.archived_at` says an article is archived. The state stays what `editorial.state_of` computes (always `draft` once archived, because archiving takes the public row down the same way `editorial_unpublish` does). The list and the article answers get an extra field `archived`; an editor tool that is already open ignores unknown fields, so it keeps working during the deploy (NFR4).
- **Refusing changes to an archived article** is done once, in triggers, not by rewriting every writing function: a trigger on `editorial.articles` refuses an update while the row stays archived, a trigger on `public.articles` refuses making an archived article public, and a trigger on `editorial.article_analyses` refuses a new link. All writers already go through these tables, so save, publish, schedule, unpublish, discard, prepare-analysis and link-analysis are all covered (FR2.2). Archive and restore themselves change `archived_at`, which the trigger allows.
- **Administrator** is a column on `editorial.editors`, given with a SQL function, exactly like `may_change_attitudes` (FR3.1). The tool learns it from a `may_delete` flag in `editorial_get`, like `may_change` in the attitudes page (FR3.3). A non-administrator calling delete gets the outcome `not_allowed`, never error 42501, so the access test still holds (FR4.1).
- **Image files** are deleted in two steps: `editorial_delete` works out the files no other article, kept copy or contributor uses and records them in a small list; the tool then removes them through Supabase Storage, which a new storage policy allows only for an administrator and only for names on that list (FR4.6, NFR1). If removing them fails, the article stays deleted and the tool says so (NFR2).

## Steps

### Step 1: Verify the test runner [x is ticked by the build]
- [x] Confirm the exact Vitest command in `unit-test-instructions.md` runs from the project root (`npx vitest run <files>`), and that pgTAP files under `supabase/tests/` are run by CI (`supabase test db`; no Docker on this machine, so database tests run in CI on the pull request).

### Step 2: Database: data model (FR1, FR3, FR4, FR5)
New migration `supabase/migrations/20261223090000_article_archive.sql`, sorting after `20261222090000_party_attitudes.sql`, additive only, with a header comment in the style of the earlier migrations:
- [x] `editorial.articles.archived_at timestamptz` (null = not archived): the archived mark (FR1.1, FR2.1).
- [x] `editorial.editors.is_admin boolean not null default false`: the administrator right (FR3.1).
- [x] Table `editorial.article_removals` (FR5.1, FR5.2): `id bigint generated always as identity primary key`, `article_id uuid not null` (no foreign key, so it outlives the article), `action text not null check (action in ('archived','restored','deleted'))`, `slug text not null`, `headline text not null`, `actor uuid not null references editorial.editors (user_id)`, `at timestamptz not null default now()`, `reason text` (optional, FR1.5, FR2.4, FR4.8). Row level security on, no policies, no grants (FR5.3). Index on `(article_id, id desc)`.
- [x] Table `editorial.deleted_slugs` (FR4.7): `slug text primary key`, `deleted_at timestamptz not null default now()`. Row level security on, no policies.
- [x] Table `editorial.image_deletions` (FR4.6, NFR1): `name text primary key` (the storage object name), `article_id uuid not null` (no foreign key), `requested_by uuid not null references editorial.editors (user_id)`, `requested_at timestamptz not null default now()`. Row level security on, no policies.
- [x] `editorial.draft_runs.deleted_article_id uuid` (FR4.5): the id of the deleted article a finished run wrote. Replace `draft_runs_finished_check` with: `(status = 'finished') = (article_id is not null or deleted_article_id is not null) and (article_id is null or claims is not null)`, so a finished run may lose its article and its claims (the text) but stays a finished run with its cost.

### Step 3: Database: rules and functions (FR1-FR5, NFR1-NFR3)
In the same migration:
- [x] Trigger function `editorial.refuse_archived_change()` + trigger `articles_archived_guard` (before update on `editorial.articles`): raises `'This article is archived. Restore it first.'` with errcode `22023` when `old.archived_at is not null and new.archived_at is not null` (FR2.2).
- [x] Trigger `public_articles_archived_guard` (before insert or update on `public.articles`): raises the same when `new.status = 'published'` and the working version is archived (FR2.2, FR1.3).
- [x] Trigger `article_analyses_archived_guard` (before insert on `editorial.article_analyses`): raises the same when the article is archived (FR2.2).
- [x] `editorial.slug_taken`: also true when the slug is in `editorial.deleted_slugs` (FR4.7); `editorial_save`'s "-2" numbering goes through it unchanged.
- [x] `editorial.allow_admin(p_email text, p_allowed boolean)`: run in Supabase's SQL editor, like `allow_attitudes` (FR3.1). `editorial.remove_editor` (redefined from its newest version) also sets `is_admin = false` (FR3.2).
- [x] `editorial.is_admin_now()`: security definer, true when the caller is an editor right now and `is_admin` (NFR1).
- [x] `editorial.archive_info(p_id)`: `jsonb_build_object('archived', archived_at is not null, 'archived_at', archived_at)` for one article.
- [x] `public.editorial_get` redefined: the newest answer `|| archive_info || {'may_delete': is_admin_now()}` (FR2.1, FR3.3).
- [x] `public.editorial_list` redefined from its newest version (`20261219090000_perspective_drafts.sql`) with one more field `archived` (FR2.1).
- [x] `public.editorial_archive(p_id uuid, p_revision integer, p_reason text)` (FR1): `require_editor`; `lock_article`; `not_found`; revision `conflict`; `already_archived` when archived; if the public row is published or scheduled, set it to `draft` without a date and add the same `unpublished`/`unscheduled` event as `editorial_unpublish` (FR1.2, FR1.3); set `archived_at = now()`, `revision + 1`; insert an `archived` row in `article_removals` with the trimmed reason or null; return `{outcome: 'done', article: <editorial_get answer>}`.
- [x] `public.editorial_restore(p_id uuid, p_revision integer, p_reason text)` (FR2.3): `require_editor`; `lock_article`; `not_found`; `conflict`; `not_archived` when not archived; set `archived_at = null`, `revision + 1`; insert a `restored` row; return `done` with the article. The public row is already a draft, so it stays unpublished at the same address.
- [x] `public.editorial_delete(p_id uuid, p_revision integer, p_reason text)` (FR4): `require_editor`; `not_allowed` unless `is_admin_now()`; take the same slug advisory lock as `editorial_save`; `lock_article`; `not_found`; `conflict`; `not_archived` when not archived. Then, in this order, in one transaction (NFR2, NFR3):
  1. Collect the image names (`[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|webp)` after `/storage/v1/object/public/images/`) in this article's working row, public row and kept copies; keep those not found in any other `editorial.articles`, `public.articles`, other articles' `article_events.content`, or `public.contributors.portrait_url` (FR4.6).
  2. Insert the `deleted` row in `article_removals` (FR5.2) and the article's slug (and the public slug when it differs) in `deleted_slugs` (FR4.7).
  3. Detach its draft run: `deleted_article_id = article_id, article_id = null, claims = null` (FR4.5).
  4. Delete its `article_analyses`, its `article_events`, its `public.articles` row (paired articles are unpaired by the existing `on delete set null`, FR4.4) and its `editorial.articles` row (FR4.3).
  5. Insert the image names in `image_deletions` and return `{outcome: 'done', images: [names]}`.
- [x] `editorial.may_remove_image(p_name text)`: security definer; `is_admin_now()` and the name is in `image_deletions`.
- [x] Storage policies on `storage.objects` for `bucket_id = 'images'`: `editorial_images_delete` (for delete) and `editorial_images_select_for_delete` (for select, which Storage's remove also needs), both `to authenticated using (bucket_id = 'images' and editorial.may_remove_image(name))` (FR4.6, NFR1).
- [x] Grants as in the earlier migrations: revoke the new functions from `public, anon`; grant the three `editorial_*` functions to `authenticated`; grant `editorial.may_remove_image` and `editorial.is_admin_now` to `authenticated`; comments on every new table, column and function.

### Step 4: Database tests (FR1-FR5)
- [x] New `supabase/tests/article_archive.test.sql` (pgTAP, in the setup style of `party_attitudes.test.sql`), one test per requirement:
  - archiving a published article sets the public row to draft and records `archived` (FR1.2, FR1.3, FR5.1);
  - save, publish and link-analysis on an archived article are refused, and the article is unchanged (FR2.2);
  - restore makes it a draft at the same address and records `restored` (FR2.3);
  - a non-administrator gets `not_allowed` from delete; an administrator gets `not_archived` for a live article (FR4.1);
  - delete removes the working row, public row, events and links, keeps the draft run detached with its cost, and the record survives (FR4.3, FR4.5, FR5.2);
  - the paired article survives with no pair (FR4.4);
  - a new article cannot take the deleted address (FR4.7);
  - only images used nowhere else are returned and listed (FR4.6);
  - `remove_editor` clears `is_admin` (FR3.2).
- [x] `supabase/tests/editor_tool.test.sql`: add the three new functions to the access check (`pg_temp.call_all`) and raise the function count from 21 to 24.

### Step 5: Client: data access (FR1-FR4)
- [x] `src/editorial/model.ts`: `archived: boolean` on `ArticleListItem` and `EditorialArticle` (read as `row.archived === true`, so an older database still works, NFR4); `mayDelete: boolean` on `EditorialArticle` (`row.may_delete === true`); outcome types and readers for archive/restore (`done` with article, `conflict`, `not_found`, `already_archived`, `not_archived`) and delete (`done` with `images`, `conflict`, `not_found`, `not_archived`, `not_allowed`).
- [x] `src/resources/editorialResource.ts`: `archiveArticle(id, revision, reason?)`, `restoreArticle(id, revision, reason?)`, `deleteArticle(id, revision, reason?)`. `deleteArticle` calls `editorial_delete`, then removes the returned image names with `storage.from('images').remove(names)`; a failed removal is logged with `logFailure` and returned as `{outcome: 'done', imagesLeft: true}` so the article still counts as deleted (NFR2).

### Step 6: Client: data access tests
- [x] `src/resources/editorialResource.test.ts` (existing file, same mocking style): archive sends the right arguments and reads `done`; delete removes the returned images; delete reports `imagesLeft` when the storage removal fails; `not_allowed` is read as an outcome, not an error.

### Step 7: Editor tool: pages (FR1, FR2, FR3.3, FR4.2, NFR5)
- [x] `src/editorial/texts.ts`: Swedish texts for Arkivera, Återställ, Radera permanent, their confirmations (the live warning for a published or scheduled article, FR1.2; the headline in the delete confirmation, FR4.2), the optional reason field, the archived mark and banner, the list filter "Arkiverade", and the outcomes (`already_archived`, `not_archived`, `not_allowed`, images left).
- [x] `src/editorial/ArticleListPage.tsx`: archived articles are hidden from the default list and shown with the filter "Arkiverade", marked as archived (FR2.1); `data-testid="article-row-archived"`.
- [x] `src/editorial/PublishPanel.tsx`: an "Arkivera" button with `ConfirmDialog` (live warning when published or scheduled, optional reason), `data-testid="publish-archive"` (FR1).
- [x] `src/editorial/ArticleEditPage.tsx`: for an archived article show a banner, make the fields read-only and hide save and publish actions; show "Återställ" (`data-testid="article-restore"`) for every editor and "Radera permanent" (`data-testid="article-delete"`) only when `mayDelete`, with a confirmation naming the headline and an optional reason; after delete, go to the article list and say whether images were left (FR2.2, FR2.3, FR3.3, FR4.2). Keyboard reachable and labelled through the existing `Dialog` and buttons (NFR5).

### Step 8: Editor tool: page tests
- [x] `src/editorial/ArticleListPage.test.tsx`: archived articles are only under "Arkiverade", with their mark (FR2.1).
- [x] `src/editorial/ArticleEditPage.test.tsx`: an archived article is read-only with Restore; Radera permanent appears only with `mayDelete` and asks for confirmation naming the headline (FR2.2, FR3.3, FR4.2).
- [x] `src/editorial/PublishPanel.test.tsx`: archiving a published article warns that it is live before it archives (FR1.2).
- [x] Update `cypress/support/editorialStub.ts` only if its answers must carry the new fields for the existing Cypress specs to pass.

### Step 9: Run the tests
- [x] Run the Vitest command from `unit-test-instructions.md`, then `npx tsc --noEmit` and `npx eslint` on the changed files; fix what fails. Database tests run in CI.

### Step 10: Documentation
- [x] `supabase/README.md` (or the README section that lists the administrator SQL): `editorial.allow_admin('namn@example.org', true)`, and that deletes are recorded in `editorial.article_removals`.
- [x] Code-level comments in the migration explain each rule, as in the earlier migrations.

## Assumptions

- A change refused because the article is archived reaches the tool as its ordinary "refused" message. The tool does not offer those changes on an archived article, so an editor only sees it when another editor archived the article while their page was open.
- Removing an analysis link from an archived article (an update, not an insert) is still allowed; adding one is refused.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
