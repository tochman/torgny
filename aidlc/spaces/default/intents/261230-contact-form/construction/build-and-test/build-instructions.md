# Build instructions: write to Torgny with a contact form (US-1013)

## Dependencies and environment

- `npm ci` from the project root. No new package. The function `contact` uses the secret `RESEND_API_KEY`, which is set in Supabase; no test needs it.
- Vitest needs Node 22.15 or later. On this computer, put Node 22.24.0 first in `PATH`: `/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin`.
- Cypress needs its own browser: `npx cypress install` if it is missing.
- The browser tests need a build with the same placeholders as CI: `VITE_SUPABASE_URL=http://localhost:54321` and `VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key`.
- No Docker on this computer: the database tests run only in CI, on a pull request.

## Commands

| Step | Command |
|---|---|
| Lint | `npm run lint` |
| Types | `npm run typecheck` |
| Unit tests with coverage (floor: 80 % of lines) | `npm run test:coverage`, with nothing else running |
| Build | `npm run build` with the placeholders |
| Browser tests | `npx vite preview --port 4173 --strictPort` after the build, and `npx cypress run --spec <files>` in three parts |

## Verify the build

Every command ends with 0, except for the known browser tests below. CI runs the same checks on a pull request.

## Troubleshooting

- Start the three Cypress parts some seconds apart. Started at once, no browser connected in time and all three stopped before the first test.
- Two older browser tests, in `editor.cy.ts` and `attitudes.cy.ts`, fail on macOS and pass in CI on Linux.
- One in `analyses.cy.ts` can fail when the parts run at the same time. Run that file by itself.
