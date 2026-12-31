# Technology Stack

Versions are those locked in `package-lock.json` unless noted. They come from the scan of 2026-12-21 and earlier. In the scans since 2026-12-22 only the CI file and the version ranges in `package.json` were re-read; no package has been added since.

## Languages and runtimes

| Technology | Version | Used for |
|---|---|---|
| TypeScript | 6.0.3, strict with `noUncheckedIndexedAccess` | Site, editor tool, functions, tests |
| Node.js | 22 (`>=22 <23`) | Build, tests, stub server |
| Deno | 2, in the Supabase edge runtime | Edge functions |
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

No library for forms, text editing, Markdown, translation, dates or comparing texts (diff) is in use. Dates are written with the browser's `Intl.DateTimeFormat`. The editor's text field is a plain one with formatting buttons of its own, articles and analyses are parsed by the project's own code, versions are compared by `src/editorial/versions.ts`, and images are scaled in the browser without a library. The interface texts are two dictionaries in code, not an i18n library.

There is also no library or service for analytics, tracking, advertising, cookie consent or captcha (checked 2026-12-30, also in `supabase/`). E-mail is sent with Resend's HTTP API and `fetch`, without a library. From the browser, the tool's calls (60 seconds) and the contact form's (15 seconds) have a time limit; the public pages' reads have none.

## Backend

| Technology | Version | Used for |
|---|---|---|
| Supabase | CLI 3.6.0, pinned in CI | Database, edge functions, local stack |
| Supabase Auth | | Sign-in for editors, with e-mail and password. Accounts and passwords are handled by hand in the dashboard; its functions for invitation and recovery are not used. One Auth for the whole project, shared with Fulcrum. |
| Resend | HTTP API | Sends contact messages to Torgny's mailbox, from `inbox.auctum.se`. Key and daily limit shared with Fulcrum. |
| Supabase Storage | | The public bucket `images` for article images: JPEG and WebP, at most 5 MB. Editors may add. An administrator may delete a file that a permanent delete has listed. There is no policy to replace. |
| `@supabase/supabase-js` | major version 2, from each function's `deno.json` | Database queries in the functions |
| `pg_cron` | from Supabase | Three jobs: `feed-read` at 17 and `contact-retry` at 37 minutes past every hour, and `contact-delete` at 02:23 UTC |
| `pg_net` | from Supabase | The database's calls to the functions `feed` and `contact` |
| Supabase Vault | from Supabase | The key and address of that call |
| Web Crypto | in Deno | Checking HMAC-SHA256 signatures |
| `@anthropic-ai/sdk` | 1.21.0 locked for tests; major version 1 in `write-draft/deno.json` | Having drafts written |
| Claude Opus 5.5 (`claude-opus-5-5`) | chosen in `claudeWriter.ts` | Perspective pieces. At most 20,000 tokens in an answer and 340 seconds. |
| Claude Haiku 5.5 (`claude-haiku-5-5`) | chosen in `imageHelp.ts:7` | Search words and alt text for images from Commons |
| Wikimedia Commons API | | Image search in the tool, through the function `commons-images` |
| Netlify Edge Functions and Image CDN | | Link previews (`src/preview/edge.ts`) and the preview image through `/.netlify/images` |

Not in use: queues. Database triggers are used for `updated_at`, to refuse changes to an archived article and to lock the language of a linked one, not for keeping versions. Search uses Postgres's own dictionaries for Swedish and English, chosen by the article's language. Tokens and costs of drafts are recorded in `editorial.draft_runs`, and of image help in `editorial.image_help_runs`. The setting `openai_api_key` in `supabase/config.jsonc` belongs to Supabase's local admin page.

The hosted database is shared with the project Fulcrum, which has a schema of its own. See "Releasing a change" in `architecture.md`.

Platform knowledge, not checked in this repository: in Supabase, a file in Storage is removed through the Storage API (or `supabase-js` `storage.remove`); deleting its row in `storage.objects` with SQL leaves the stored file behind. That is why a permanent delete lists the files in the database and the tool then removes them.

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
| Netlify | Static site, one edge function for link previews and the image service for their pictures. Through `netlify-cli` 26.2.0 pinned in CI. |
| Supabase | Database, sign-in, file storage, edge functions and the hourly job |
| GitHub Actions | Checks, deploy, monitoring twice a day |
| GitHub Issues | Monitoring alerts, labelled `monitor-alert` |

Where each service handles data, as far as the repository says, is in `dependencies.md` under "Services that can handle personal data".

## Configuration names

Values are never in the repository.

| Name | Where it is used |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Site build, link preview bundle, sign-up check, smoke test, monitor |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Provided to the function `articles` by Supabase |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Provided to the functions `feed`, `write-draft`, `commons-images` and `contact` by Supabase |
| `RESEND_API_KEY` | Read by `contact`. Set by hand in Supabase, under Edge Functions, Secrets. The same key as Fulcrum's. Without it messages are saved but not sent. |
| `ANTHROPIC_API_KEY` | Read by `write-draft` and `commons-images`. Set by hand in Supabase, under Edge Functions, Secrets. Without it no draft can be asked for, and the image search gives no AI help. |
| `FEED_SECRET_<SOURCE ID>`, such as `FEED_SECRET_RIKSDAGSMONITOR` | The secret shared with a source, at least 32 characters. Set by hand in Supabase, under Edge Functions, Secrets. |
| `feed_read_key`, `feed_address` | In Vault. A migration makes the key, and the deploy sets the address. |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` | Deploy |
| `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` | Deploy |
| `ARTICLES_STUB_PORT` | Local stub server |

In the deploy, each secret is given to the single steps that need it, never to the whole job. A function's own secret takes effect without a release (`supabase/README.md:125`), and no step checks that it is there.

### Settings for the local stack

From `supabase/config.jsonc`. CI does not push this file, so the hosted project can differ and has to be checked there.

| Setting | Local value |
|---|---|
| Schemas open to the API | `public` and `graphql_public`, not `editorial` |
| Most rows in one API answer | 1000 |
| JWT check per function | Off for `feed`, `write-draft` and `commons-images`, which check the caller themselves, and for `contact`, which anybody may call. Not set for `articles`, so the platform's default applies. |
| Function secrets and Vault | Commented-out examples only |
| Sign-up | Closed. The deploy also checks that it is closed in the hosted project. |
| E-mail confirmation | Off |
| Minimum password | 12 characters, no other requirement |
| Anonymous and external sign-in, two-step verification | Off |
| Token lifetime | One hour, with rotating refresh tokens |
| E-mail from Auth | No SMTP; two messages an hour; the template for invitations is commented out. A link is valid for one hour. |
| Site address | `http://127.0.0.1:3000`, though the development server uses 5173. One redirect address, `https://127.0.0.1:3000`. |
| Limits per address and five minutes | 30 sign-ins and sign-ups, 30 verifications. No captcha. |
