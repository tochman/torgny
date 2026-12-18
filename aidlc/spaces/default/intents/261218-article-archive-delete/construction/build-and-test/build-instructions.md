# Build Instructions: archive, restore and permanent delete (US-0612)

## Prerequisites

- Node 22 (CI uses the latest 22.x). On this machine Node is 22.14, which lacks `zlib.createZstdDecompress`, a function the installed `undici` calls when Vitest starts. Locally, preload the git-ignored shim (see Troubleshooting).
- `npm ci` installs everything. This work adds no dependency.
- No Docker on this machine. The Supabase database and pgTAP tests run only in CI (`.github/workflows/ci.yml`, job running `supabase test db`), on a pull request or a push to `main`.

## Environment

No new environment variables. The new migration `supabase/migrations/20261223090000_article_archive.sql` is additive. It reaches production through the existing deploy on a push to `main`.

## Build

```bash
npm run build
```

This builds the site (`tsc -b && vite build`) and the link-preview edge function.

## Checks

```bash
npm run lint
```

```bash
npm run typecheck
```

```bash
npm run test:coverage
```

Locally, run the last one with the shim:

```bash
NODE_OPTIONS="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs" npm run test:coverage
```

Database tests, CI only:

```bash
supabase test db
```

## After deploying

Make an editor an administrator in Supabase's SQL editor:

```sql
select editorial.allow_admin('namn@example.org', true);
```

## Troubleshooting

- **`zlib.createZstdDecompress is not a function` when Vitest starts:** the local Node is too old for the installed `undici`. Preload the shim as shown above, or upgrade Node to the latest 22.x. CI is not affected.
- **Prettier warnings in `cypress/` and older files:** these were there before this work. CI does not run Prettier.
