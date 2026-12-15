# Build instructions

## Prerequisites

- Node 22.22.2 or later in the 22 series. jsdom 31 does not start on older versions. CI uses the latest Node 22.
- No Docker on the development machine. The database tests therefore run in CI only.

## Install

```bash
npm ci
```

On a machine with an older Node, run any command below on the latest Node 22 without changing the installed version:

```bash
npx -y -p node@22 -c 'npm run test:coverage'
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
| Database tests | the `Database tests (pgTAP)` job in CI |

The build is good when `dist/index.html` exists and every command ends with exit code 0.

## Troubleshooting

- **Unit tests fail to start:** check `node -v` against the version above.
- **Port 4173 is in use:** stop the other preview server. The browser tests and Lighthouse both need that port.
- **The database job fails at `supabase start` with "address already in use":** the CI machine had a port conflict. Run the job again.
