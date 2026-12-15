# Technology Stack

Versions are those locked in `package-lock.json` unless noted.

## Languages and runtimes

| Technology | Version | Used for |
|---|---|---|
| TypeScript | 6.0.3, strict with `noUncheckedIndexedAccess` | Site, editor tool, function, tests |
| Node.js | 22 (`>=22 <23`) | Build, tests, stub server |
| Deno | 2, in the Supabase edge runtime | Edge function |
| PostgreSQL | 17 | Database, and the editor tool's backend in SQL and PL/pgSQL |
| SQL | | Migrations, seed, pgTAP tests |

## Site

| Technology | Version | Used for |
|---|---|---|
| React, React DOM | 19.3.1 | User interface |
| react-router-dom | 7.18.7 | Routing, with `BrowserRouter` |
| Tailwind CSS, `@tailwindcss/vite` | 4.3.5 | Styling; tokens in `src/styles/` |
| `@supabase/functions-js` | 2.120.0 | Calling the function from public pages |
| `@supabase/supabase-js` | 2.120.0 | The editor tool only: sign-in, database functions, image upload |
| Fontsource Archivo | 5.3.1 | Headings and interface |
| Fontsource Source Serif 4 | 5.3.2 | Article text |
| Vite, `@vitejs/plugin-react` | 8.4.3, 6.3.1 | Development server and build |

No library for forms or text editing is in use. The editor's text field is a plain one with formatting buttons of its own, and images are scaled in the browser without a library.

## Backend

| Technology | Version | Used for |
|---|---|---|
| Supabase | CLI 3.6.0, pinned in CI | Database, edge function, local stack |
| Supabase Auth | | Sign-in for editors, with e-mail and password |
| Supabase Storage | | The bucket `images` for uploaded article images |
| `@supabase/supabase-js` | major version 2, from `supabase/functions/articles/deno.json` | Database queries in the function |

Not in use: `pg_cron`, `pg_net`, Supabase Vault, queues, and secrets of our own in edge functions. Whether the live project offers the extensions cannot be seen in the repository.

## Quality tools

| Technology | Version | Used for |
|---|---|---|
| Vitest, `@vitest/coverage-v8` | 5.1.2 | Unit, component and integration tests |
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
| Supabase | Database, sign-in, file storage and edge function |
| GitHub Actions | Checks, deploy, monitoring every 15 minutes |
| GitHub Issues | Monitoring alerts, labelled `monitor-alert` |

## Configuration names

Values are never in the repository.

| Name | Where it is used |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Site build, sign-up check, smoke test, monitor |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Provided to the function by Supabase |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` | Deploy |
| `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` | Deploy |
| `ARTICLES_STUB_PORT` | Local stub server |

In the deploy, each secret is given to the single steps that need it, never to the whole job (`ci.yml:130-134`).

### Settings for the local stack

From `supabase/config.jsonc`. CI does not push this file, so the hosted project can differ and has to be checked there.

| Setting | Local value |
|---|---|
| Schemas open to the API | `public` and `graphql_public`, not `editorial` |
| Most rows in one API answer | 1000 |
| JWT check per function | Not set, so the platform's default applies |
| Function secrets and Vault | Commented-out examples only |
| Sign-up | Closed. The deploy also checks that it is closed in the hosted project. |
| E-mail confirmation | Off |
| Minimum password | 12 characters, no other requirement |
| Anonymous and external sign-in, two-step verification | Off |
| Token lifetime | One hour, with rotating refresh tokens |
| E-mail | No SMTP; two messages an hour |
| Site address | `http://127.0.0.1:3000`, though the development server uses 5173 |
