# Build instructions

## Prerequisites

- Node 22.22.2 or later in the 22 series. With 22.14 the unit tests do not start.
- Docker, only for the tests against a real Supabase. This computer has none, so those run in CI.

## Install and environment

```bash
npm ci
export VITE_SUPABASE_URL=http://localhost:54321
export VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key
```

This work adds no dependency, setting or secret.

## Build and check

| Step | Command |
|---|---|
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Unit tests with coverage | `npm run test:coverage` |
| Build | `npm run build` |
| Browser tests | `npm run test:e2e:ci` |
| Page speed | `npm run lighthouse` |
| Database tests | `supabase start`, then `supabase test db` |
| The whole chain against a local Supabase | `npm run test:integration`, after `supabase start` |

The build is good when `dist/index.html` exists and every command ends with exit code 0. Build before the browser tests and Lighthouse.

## Troubleshooting

- **Port 4173 is in use:** stop the other preview server. One browser test expects that address.
- **The keyboard test in `editor.cy.ts` fails on a Mac:** it also does without this work, and passes in CI.
- **Lighthouse fails on `/eu` with about 3,400 ms:** see "Page speed" in `test-results.md`.
