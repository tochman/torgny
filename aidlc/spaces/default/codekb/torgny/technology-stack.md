# Technology Stack: torgny

Versions from `package.json` (ranges), configs and workflows.

| Layer | Technology | Version | Notes |
|---|---|---|---|
| Language | TypeScript | ^6.0.3 | strict, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, project references |
| Runtime (build/dev) | Node.js | >=22 <23 | `engines`; CI and Netlify use 22 |
| UI | React / React DOM | ^19.3.1 | function components, `StrictMode` |
| Routing | react-router-dom | ^7.18.7 | `BrowserRouter`, nested `Layout` route |
| Bundler / dev server | Vite | ^8.4.3 | `@vitejs/plugin-react` ^6.3.1; dev 5173, preview 4173 |
| Styling | Plain CSS + custom properties | — | `src/styles/`; no Tailwind, no CSS-in-JS, system font stacks |
| Backend | Supabase (Postgres 17, PostgREST, Edge Runtime Deno 2) | CLI 3.6.0 in CI | `supabase/config.jsonc` |
| Backend client | @supabase/supabase-js | ^2.120.0 (web), `npm:…@2` (Deno) | |
| Edge function runtime | Deno | 2 | `Deno.serve` |
| Unit tests | Vitest, jsdom, @vitest/coverage-v8 | ^5.1.2, ^31.3.0, ^5.1.2 | globals, setup `src/test/setup.ts` |
| Component tests | @testing-library/react, user-event, jest-dom | ^16.3.3, ^14.6.15, ^8.0.0 | |
| E2E / a11y | Cypress, cypress-axe, axe-core, start-server-and-test | ^15.21.2, ^1.7.0, ^4.14.1, ^3.0.13 | |
| DB tests | pgTAP | via `supabase test db` | |
| Lint / format | ESLint, typescript-eslint, react-hooks, react-refresh, Prettier | ^10.17.0, ^8.75.0, ^7.1.1, ^0.5.8, ^3.10.3 | flat config |
| Hosting | Netlify (static, SPA rewrite) | netlify-cli 26.2.0 pinned | |
| CI/CD | GitHub Actions | actions/checkout@v4, setup-node@v4, supabase/setup-cli@v1 | |

Not present but named by the active intent: Tailwind CSS v4, Archivo and Source Serif 4 web fonts, an i18n library.
