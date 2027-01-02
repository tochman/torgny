# Build Instructions: clapping for an article (US-0311)

## Prerequisites

- Node 22, the latest 22.x as in CI. The one on this computer is too old for Vitest, so a newer copy is put first in `PATH`.
- `npm ci`. This work adds no package.

## Environment

- The build needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The placeholders in `.github/workflows/ci.yml` are enough for building and for the browser tests.
- The live function `claps` needs the secret `CLAP_ADDRESS_KEY` in Supabase. It is set. No test needs it.

## Build

```bash
npm run build
```

## Checks

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run test:e2e:ci
npm run lighthouse
```

The last two need the build first. The database tests run in CI only, because there is no Docker on this computer.

## Is the Build Right?

Each command ends with exit code 0, apart from the keyboard tests below.

## Common Problems

| What happens | Why, and what to do |
|---|---|
| Vitest does not start | Node is too old. Use the latest 22.x |
| Two keyboard tests fail on macOS, in `editor.cy.ts` and `attitudes.cy.ts` | Known from earlier work. CI on Linux decides |
| Other browser tests fail when several run at once | The computer is too busy. Run the file again alone |
