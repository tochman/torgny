# Build instructions: the preview of links shared on Facebook (US-0002)

## Dependencies and environment

- `npm ci` from the project root. No new package and no new secret.
- Vitest needs Node 22.15 or later. On this computer, put Node 22.24.0 first in `PATH`: `/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin`.
- The browser tests need a build with the same placeholders as CI: `VITE_SUPABASE_URL=http://localhost:54321` and `VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key`.
- No Docker on this computer: the database tests run only in CI, on a pull request.

## Commands

| Step | Command |
|---|---|
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests with coverage (floor: 80 % of lines) | `npm run test:coverage`, with nothing else running |
| Build, the edge function included | `npm run build` with the placeholders |
| Browser tests | `npx vite preview --port 4173 --strictPort` after the build, and `npx cypress run --spec <files>` in three parts at the same time |

This work's own tests are run with the command in `unit-test-instructions.md`.

## Verify the build

Every command ends with 0, except for the two known browser tests below, and `netlify/edge-functions/link-preview.js` is written. CI runs the same checks on a pull request.

## Troubleshooting

- `npx vite preview` does not run the edge function, so the browser tests cannot show a share preview.
- Two older browser tests, in `editor.cy.ts` and `attitudes.cy.ts`, fail on macOS and pass in CI on Linux.
