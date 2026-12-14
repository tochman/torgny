# Build Instructions — Torgny application

## Prerequisites

- Node.js 22 and npm 10
- Supabase CLI (`npx supabase`; CI uses the `latest` 3.x release)
- Docker, only to run the local Supabase stack and the database tests
- For end-to-end tests: a machine that can run Cypress (Electron headless)

## Install dependencies

```bash
npm ci
```

## Environment setup

1. Copy `.env.example` to `.env.local` and fill in:
   - `VITE_SUPABASE_URL`: `http://127.0.0.1:54321` for the local stack, or the hosted project URL
   - `VITE_SUPABASE_ANON_KEY`: the anon (public) key printed by `npx supabase start`, or the hosted project's key
2. Local backend (needs Docker):

```bash
npx supabase start
npx supabase db reset   # applies supabase/migrations and supabase/seed.sql
npx supabase functions serve articles
```

Never put the service-role key, database password or deploy tokens in `.env*` files that the frontend reads. In CI they come from GitHub Actions secrets.

## Build

```bash
npm run build          # tsc -b && vite build → dist/
```

## Build verification

```bash
npm run lint           # ESLint, including the resource-pattern import rule
npm run typecheck      # app + Cypress TypeScript, strict mode
npm run build          # must exit 0 and write dist/index.html
npm run preview        # serves dist/ on http://localhost:4173
```

## Test commands

```bash
npx vitest run --coverage src supabase/functions/_shared   # unit tests + 80% line floor
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=e2e-placeholder npm run build
npm run test:e2e:ci                                         # Cypress against vite preview, backend stubbed
npx supabase start && npx supabase test db                  # pgTAP database tests (Docker)
```

## Troubleshooting

- **The app shows only an error message.** The `VITE_*` variables were missing at build time. They are baked in by Vite, so rebuild with them set.
- **The Cypress binary is missing.** Run `npx cypress install`.
- **`supabase start` fails.** Docker is not running or not installed.
- **The CORS preflight to the function fails locally.** Run `supabase functions serve articles` so the function is running.
