# Build Instructions: contributor publishing (US-0201)

## Prerequisites

- Node 22, the latest 22.x as in CI. Vitest does not start on 22.14, which this computer has: `undici` needs a function that came later. The runs here used 22.24.
- `npm ci`. This work adds no package.
- No Docker on this computer. Everything that needs a database runs in CI, on pull request #44.

## Environment

- The build needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Placeholders are enough for building and for the browser tests, which use a stand-in for the server.
- No new secret. The functions use the keys that exist already.

## Build

```bash
npm run build
```

This checks the types, builds the site and builds the edge function for link previews.

## Checks

The first two can run at the same time.

```bash
npm run lint
npm run typecheck
npm run test:coverage
npm run test:e2e:ci
```

`npm run test:e2e:ci` needs the build first.

## Is the Build Right?

- Each command ends with exit code 0, apart from the two older keyboard tests below.
- `dist/index.html` and `netlify/edge-functions/link-preview.js` exist.

## Common Problems

| What happens | Why, and what to do |
|---|---|
| Vitest does not start, and names `zstd` or `undici` | Node is too old. Use the latest 22.x |
| Two keyboard tests fail on macOS, in `editor.cy.ts` and `attitudes.cy.ts` | Known from earlier work. They pass in CI on Linux, and CI decides |
| The database job in CI stops before any test because a port is taken | It has happened on GitHub's machine. Run the job again |
