# Build Instructions: Commons image search (US-0614)

## Dependencies

- Node and npm as pinned by the project. Run `npm ci` from the workspace root. This work adds no new npm dependency.
- The Supabase CLI is needed only for the database tests and deploys, which run in CI. There is no Docker on this machine, so `supabase start`, `supabase test db` and `supabase db reset` are not run locally.

## Environment

- The frontend needs the usual `VITE_SUPABASE_*` variables. See `.env.example`.
- `commons-images` reads the existing `ANTHROPIC_API_KEY` secret for its AI help. It gets the same Supabase secrets as `write-draft`. No new secret is needed.
- Vitest on this machine needs the zstd shim, passed through `NODE_OPTIONS` as shown below.

## Build and checks (from the workspace root)

| Step | Command |
|---|---|
| Lint | `npx eslint src supabase/functions` |
| Type check | `npx tsc -b` |
| Unit tests | `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npx vitest run src supabase/functions/_shared` |
| Coverage (floor: 80% of lines, set in `vitest.config.ts`) | `NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npm run test:coverage` |
| Production build | `npx vite build` |
| Database tests (pgTAP) | `supabase test db`. This runs in CI on a pull request (the `Database tests (pgTAP)` job in `.github/workflows/ci.yml`). |

## Verifying the build

- All commands above exit 0.
- `dist/` holds the bundle, with the editor tool in `EditorialApp-*.js`.
- On a pull request, CI also runs Cypress, Lighthouse and pgTAP. Deploys happen only on a push to `main`, and they include `supabase functions deploy commons-images`.

## Troubleshooting

- **Vitest fails to start with a zstd error:** the shim is missing from `NODE_OPTIONS`.
- **`tsc -b` reports `ArticleRow` errors in fixtures:** `lead_image_source_url` is optional on `ArticleRow`. Check that the fixture type has not been made strict.
- **An AI SDK browser-environment error in a test:** stub `navigator` the same way `claudeWriter.test.ts` does.
