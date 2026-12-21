# Build Instructions: compare and restore article versions (US-0609)

## Dependencies and environment

- `npm ci` from the workspace root. No new dependency and no new secret.
- `SHIM="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs"`: Vitest on this machine needs it in `NODE_OPTIONS`.
- Browser tests need a build with CI's placeholder values: `VITE_SUPABASE_URL=http://localhost:54321` and `VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key`.
- No Docker on this machine: pgTAP runs only in CI on a pull request.

## Commands

| Step | Command |
|---|---|
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests with coverage (floor: 80% of lines) | `NODE_OPTIONS="$SHIM" npm run test:coverage` |
| Build | `npm run build` with the placeholder values |
| Browser tests | `npm run test:e2e:ci` after the build |
| Database tests | `supabase test db`, CI only |

## Verifying the build

Every command exits 0, and `dist/` holds `EditorialApp-*.js`. CI runs the same commands on a pull request.

## Troubleshooting

- Vitest fails to start with a zstd error: the shim is missing.
- On macOS two older browser tests fail where an arrow key should change a closed list (see test-results.md). They pass in CI on Linux.
