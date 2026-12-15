# Build instructions

## Prerequisites

- Node 22.22.2 or later in the 22 series. CI uses the latest Node 22.
- Docker, only for the database tests. This machine has none, so those tests run in CI.

## Install

```bash
npm ci
```

## Environment

The build needs two values. For a local build against stand-in data:

```bash
export VITE_SUPABASE_URL=http://localhost:54321
export VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key
```

The real values are secrets in the GitHub `production` environment.

## Build and check

| Step | Command |
|---|---|
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Unit tests with coverage | `npm run test:coverage` |
| Build | `npm run build` |
| Browser tests | `npm run test:e2e:ci` |
| Page speed | `npm run lighthouse` |
| Database tests | `supabase start`, then `supabase test db`; or the `Database tests (pgTAP)` job in CI |

The build is good when `dist/index.html` exists and every command ends with exit code 0. Build before the browser tests and Lighthouse: both test what is in `dist`.

## Troubleshooting

- **Unit tests fail to start:** check `node -v` against the version above.
- **Port 4173 is in use:** stop the other preview server. The browser tests and Lighthouse both need that port.
- **The deploy job stops at "Check that the contact address is real":** `src/app/contact.ts` still has the placeholder address.
