# Unit Test Instructions: Commons image search (US-0614)

## Commands

- **Lint and types:** `npx eslint src supabase/functions` and `npx tsc -b`.
- **Vitest:** the editor tool, the public page and the shared function code that the project's Vitest config includes. On this machine Vitest needs the zstd shim:
  `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src supabase/functions/_shared`
- **Coverage:** `npm run test:coverage` with the same `NODE_OPTIONS`. The floor is 80% of lines.
- **Build:** `npx vite build`.
- **Database tests (pgTAP)**, including `supabase/tests/commons_images.test.sql`: these run in CI on a pull request only. There is no Docker on this machine.
- **Deno tests:** if CI runs `deno test` for `supabase/functions`, the new tests run there. Otherwise the shared logic is tested through Vitest, like the existing `_shared/*.test.ts` files.

## Coverage of the requirements (Minimal: one test per requirement)

| Requirement | Test |
|---|---|
| FR1.2–FR1.5 search results, free licences, more results | `supabase/functions/_shared/commons.test.ts` |
| FR3.1 credit text | `supabase/functions/_shared/commons.test.ts` |
| FR4.1–FR4.4 AI words, alt text, budget, failure | `supabase/functions/_shared/imageHelp.test.ts` |
| FR5.1, NFR2, NFR3 retry, User-Agent, allowed host and size | `supabase/functions/_shared/commons.test.ts` |
| FR2.1, NFR1 the function's caller check and pick | function handler test beside the shared code |
| FR1.1, FR2.2–FR2.4, FR5.2, NFR5 the dialog | `src/editorial/CommonsSearch.test.tsx` |
| FR3.4 body image link in the format | `src/editorial/formatting.test.ts` |
| FR3.2 the new field and budget accounting in the database | `supabase/tests/commons_images.test.sql` |
| FR3.3 public credit link | `src/components/ArticleView.test.tsx` |
| NFR7 nothing lost | the existing suites stay green |
