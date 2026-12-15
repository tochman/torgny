# Technology Stack

Versions are those locked in `package-lock.json` unless noted.

## Languages and runtimes

| Technology | Version | Used for |
|---|---|---|
| TypeScript | 6.0.3, strict with `noUncheckedIndexedAccess` | Site, function, tests |
| Node.js | 22 (`>=22 <23`) | Build, tests, stub server |
| Deno | 2, in the Supabase edge runtime | Edge function |
| PostgreSQL | 17 | Database |
| SQL | | Migrations, seed, pgTAP tests |

## Site

| Technology | Version | Used for |
|---|---|---|
| React, React DOM | 19.3.1 | User interface |
| react-router-dom | 7.18.7 | Routing, with `BrowserRouter` |
| Tailwind CSS, `@tailwindcss/vite` | 4.3.5 | Styling; tokens in `src/styles/` |
| `@supabase/functions-js` | 2.120.0 | Calling the function |
| Fontsource Archivo | 5.3.1 | Headings and interface |
| Fontsource Source Serif 4 | 5.3.2 | Article text |
| Vite, `@vitejs/plugin-react` | 8.4.3, 6.3.1 | Development server and build |

No library for forms, text editing, sign-in or uploads is in use.

## Backend

| Technology | Version | Used for |
|---|---|---|
| Supabase | CLI 3.6.0, pinned in CI | Database, edge function, local stack |
| `@supabase/supabase-js` | major version 2, from `supabase/functions/articles/deno.json` | Database queries in the function |

Supabase Auth and Storage are enabled for the local stack in `supabase/config.jsonc`, but no code uses them and no bucket is defined.

## Quality tools

| Technology | Version | Used for |
|---|---|---|
| Vitest, `@vitest/coverage-v8` | 5.1.2 | Unit and component tests |
| Testing Library: React, user-event, jest-dom | 16.3.3, 14.6.15, 8.0.0 | Component tests |
| jsdom | 31.3.0 | Browser stand-in for Vitest |
| Cypress | 15.21.2 | Browser tests |
| axe-core, cypress-axe | 4.14.1, 1.7.0 | Accessibility checks |
| pgTAP | from the Supabase local stack | Database tests |
| Lighthouse CI | 0.17.0 | Loading speed and layout shift |
| ESLint, typescript-eslint | 10.17.0, 8.75.0 | Linting |
| Prettier | 3.10.3 | Formatting |

## Hosting and operations

| Service | Used for |
|---|---|
| Netlify | Static site, through `netlify-cli` 26.2.0 pinned in CI |
| Supabase | Database and edge function |
| GitHub Actions | Checks, deploy, monitoring |
| GitHub Issues | Monitoring alerts, labelled `monitor-alert` |

## Configuration names

Values are never in the repository.

| Name | Where it is used |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Site build, smoke test, monitor |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Provided to the function by Supabase |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` | Deploy |
| `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` | Deploy |
| `ARTICLES_STUB_PORT` | Local stub server |

### Sign-in settings for the local stack

From `supabase/config.jsonc`. CI does not push this file, so the hosted project can differ and has to be checked there.

| Setting | Local value |
|---|---|
| Sign-up | Open |
| E-mail confirmation | Off |
| Minimum password | 6 characters, no other requirement |
| Anonymous and external sign-in, two-step verification | Off |
| Token lifetime | One hour, with rotating refresh tokens |
| E-mail | No SMTP; two messages an hour |
| Site address | `http://127.0.0.1:3000`, though the development server uses 5173 |
