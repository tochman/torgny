# Code Summary: find an image on Wikimedia Commons (US-0614)

## Files created

- `supabase/migrations/20261224090000_commons_images.sql`: the `lead_image_source_url` column on both article tables, with a check that it is a Commons address of at most 2000 characters. It is carried through `content_of`, `article_json`, `release`, `editorial_save` and `editorial_discard`. Also adds the `editorial.image_help_runs` table, counted in `editorial.draft_cost()`, and the service-role functions `commons_caller`, `image_help_start` and `image_help_finish`.
- `supabase/tests/commons_images.test.sql`: pgTAP tests, 17 assertions.
- `supabase/functions/_shared/commons.ts` and `commons.test.ts`: the Commons search, licence and author reading, credit text, fetch from the allowed host, one retry.
- `supabase/functions/_shared/imageHelp.ts` and `imageHelp.test.ts`: AI search words and alt text with `claude-haiku-5-5`, with a budget check and the cost recorded.
- `supabase/functions/_shared/commonsHandler.ts` and `commonsHandler.test.ts`: the `search`, `pick` and `suggest` actions, with the same caller check as `write-draft`.
- `supabase/functions/commons-images/index.ts` and `deno.json`: the new server function.
- `src/editorial/CommonsSearch.tsx` and `CommonsSearch.test.tsx`: the search dialog.

## Files modified

- Server and config: `supabase/config.jsonc`, `.github/workflows/ci.yml` (deploy step), `supabase/functions/articles/index.ts`, `supabase/functions/_shared/articleHandler.ts`, `supabase/README.md`.
- Editor tool: `src/editorial/model.ts`, `ArticleFields.tsx`, `BodyField.tsx`, `formatting.ts`, `texts.ts`, `ArticleEditPage.tsx`, `ArticlePreview.tsx`, `src/resources/editorialResource.ts`.
- Public page: `src/domain/article.ts`, `src/domain/articleBody.ts`, `src/components/ArticleView.tsx`.
- Tests: `src/components/ArticleView.test.tsx`, `src/domain/article.test.ts`, `src/editorial/formatting.test.ts`.

## Key decisions

- AI cost goes in a small `editorial.image_help_runs` table, the first of the two options in the plan, and counts against the same monthly budget as drafts.
- `pick` takes only a file title. The server asks Commons again for that file's licence, author and address, so it never relies on what the browser sends.
- In body text a credit becomes a link only when the whole credit is `[Foto: …](https://commons.wikimedia.org/…)`. Existing body text reads the same as before.
- Commons' "too busy" answer comes back as HTTP 200 with `cirrussearch-too-busy-error`. It is retried once.
- Thumbnail addresses on `thumb.wikimedia.org` are rewritten to the same path on `upload.wikimedia.org`.
- The Commons link is cleared when an image is uploaded or removed by hand.

## Deviations from the plan

- **PNG files are converted in the browser.** The `images` bucket takes only JPEG and WebP, and the server cannot re-encode a PNG without a new dependency. For a PNG, the server still fetches and checks the file and returns it. The tool then converts it with the existing `prepareImage` and uploads it with `uploadImage`. JPEG and WebP files are stored by the server, as planned.
- The function's settings went into `supabase/config.jsonc`, not `config.toml`, because that is the file the project uses.

## Loop-back 1 (from Build and Test)

pgTAP test 16 in `supabase/tests/commons_images.test.sql` read `editorial.draft_cost()` in the same statement that booked the AI help run. Because the function is `stable`, it read the statement's starting snapshot and returned 0. The test now reads the cost in a statement of its own (plan Step 7). The test file is the only change.

## Test coverage

| Command | Result |
|---|---|
| `npx eslint src supabase/functions` | pass |
| `npx tsc -b` | pass |
| Vitest with the zstd shim, `src supabase/functions/_shared` | pass: 64 files, 1063 tests |
| `npm run test:coverage` | pass: 95.9% of lines (the floor is 80%) |
| `npx vite build` | pass |

## Tests written but not executed

- `supabase/tests/commons_images.test.sql` (pgTAP) needs Docker, which this machine does not have. It runs in CI on the pull request.
- No `deno test` run. The shared function tests run under Vitest, like the existing `_shared` tests.
