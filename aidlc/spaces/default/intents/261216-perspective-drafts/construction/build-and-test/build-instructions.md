# Build instructions

## Prerequisites

- Node 22.22.2 or later in the 22 series.
- Docker, only for the tests against a real Supabase. This computer has none, so those run in CI.

## Install

```bash
npm ci
```

This work adds one development dependency, `@anthropic-ai/sdk`. The site does not contain it.

## Environment

For a local build against stand-in data:

```bash
export VITE_SUPABASE_URL=http://localhost:54321
export VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key
```

In production the function `write-draft` also needs the secret `ANTHROPIC_API_KEY`, which the product owner sets in Supabase. No build or test needs it, and without it the function answers that the writer is not set up.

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

The build is good when `dist/index.html` exists and every command ends with exit code 0. Build before the browser tests and Lighthouse: both test what is in `dist`.

## Troubleshooting

- **The browser tests time out waiting for port 4173:** the site has not been built, so the address answers 404.
- **Port 4173 is in use:** stop the other preview server.
- **Every browser test fails at once:** the site was built without the two values above.
- **The integration test stops at `supabase status`:** the local Supabase is not running.
- **The type check does not cover `supabase/functions/*/index.ts`:** they are Deno code. The integration test calls the real functions.
