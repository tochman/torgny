# Build Instructions — Implement the Torgny design

## Prerequisites

- Node.js 22 (`package.json` engines `>=22 <23`) and npm.
- Docker, only for the local Supabase stack and the database tests.
- The Supabase CLI runs through `npx supabase` (CI pins 3.6.0).

## Dependencies

```bash
npm ci
```

New in this work: `tailwindcss` and `@tailwindcss/vite` (v4), `@fontsource-variable/archivo`, `@fontsource-variable/source-serif-4`, `@supabase/functions-js` (browser client), `@lhci/cli` (speed check).

## Environment

| Variable | Where | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | build | Supabase project URL (placeholder `http://localhost:54321` for stubbed builds) |
| `VITE_SUPABASE_ANON_KEY` | build | Supabase publishable key (placeholder `ci-placeholder-anon-key` for stubbed builds) |

Production values come from GitHub secrets in the deploy job; none are stored in the repository.

## Build

```bash
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build
```

`npm run build` runs `tsc -b` then `vite build` into `dist/`. Fonts are bundled as `woff2` files, so the site serves them from its own domain.

## Verification

```bash
npm run lint
npm run typecheck
```

Both must finish with no errors. A successful build ends with `✓ built` and lists `dist/assets/index-*.js` (about 100 kB gzipped) and `index-*.css` (about 9 kB gzipped).

## Local database and function

```bash
npx supabase start          # applies supabase/migrations and supabase/seed.sql
npx supabase functions serve articles
```

## Troubleshooting

- **`docker: command not found` from `supabase start`:** install Docker, or rely on the CI `database` job.
- **Lighthouse leaves `.lighthouseci/`:** delete it after a local run, or add it to `.gitignore`.
- **Fonts missing in the build:** check that `src/styles/app.css` imports both fontsource packages.
