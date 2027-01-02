# Technology Stack

Versions are those locked in `package-lock.json` unless noted. They come from the scan of 2026-12-21 and earlier. In the scans since 2026-12-22 only the CI file and the version ranges in `package.json` were re-read, last earlier on 2027-01-01; no package has been added since. The scan for US-0211 the same day re-read neither; the one for US-0311 after it re-read both, and no package has been added. The scan for US-1014 on 2027-01-02 read `package.json` again: no package for claps, analytics or consent.

## Languages and runtimes

| Technology | Version | Used for |
|---|---|---|
| TypeScript | 6.0.3, strict with `noUncheckedIndexedAccess` | Site, tool, functions, tests |
| Node.js | 22 (`>=22 <23`) | Build, tests, stub server |
| Deno | 2, in the Supabase edge runtime | Edge functions |
| PostgreSQL | 17 | Database, and the tool's backend in SQL and PL/pgSQL |
| SQL | | Migrations, seed, pgTAP tests |
| Python | 3, by hand only | Making the films for writers, see "Tools for the guide" |

## Site

| Technology | Version | Used for |
|---|---|---|
| React, React DOM | 19.3.1 | User interface |
| react-router-dom | 7.18.7 | Routing, with `BrowserRouter` |
| Tailwind CSS, `@tailwindcss/vite` | 4.3.5 | Styling; tokens in `src/styles/` |
| `@supabase/functions-js` | 2.120.0 | Calling the function from public pages |
| `@supabase/supabase-js` | 2.120.0 | The tool only: sign-in, database functions, image upload |
| Fontsource Archivo | 5.3.1 | Headings and interface |
| Fontsource Source Serif 4 | 5.3.2 | Article text |
| Vite, `@vitejs/plugin-react` | 8.4.3, 6.3.1 | Development server and build |

No library for forms, text editing, Markdown, translation, dates or comparing texts (diff) is in use. Dates are written with the browser's `Intl.DateTimeFormat`. The tool's text field is a plain one with formatting buttons of its own, articles and analyses are parsed by the project's own code, versions are compared by `src/editorial/versions.ts`, and images are scaled in the browser without a library. The interface texts are two dictionaries in code, not an i18n library. Icons are SVG written in the components, and movement is CSS; there is no library for either. Films are shown with the browser's own `<video>` element and subtitles in WebVTT.

There is also no library or service for analytics, tracking, advertising, cookie consent or captcha (checked again in `src/` and `package.json` on 2027-01-02, also in `supabase/`), and none for making a PDF, recording a screen, playing or editing video, or speech (`package.json`, 2027-01-01). E-mail is sent with Resend's HTTP API and `fetch`, without a library. From the browser, the tool's calls (60 seconds, 15 for a contributor's pages), the contact form's and claps' (15 seconds) have a time limit; the public pages' reads have none.

## Backend

| Technology | Version | Used for |
|---|---|---|
| Supabase | CLI 3.6.0, pinned in CI | Database, edge functions, local stack |
| Supabase Auth | | Sign-in for editors and contributors, with e-mail and password. Editors' accounts are made by hand in the dashboard; contributors' by the function `access`, which also sets passwords. Supabase's own e-mails for invitation and recovery are not used. One Auth for the whole project, shared with Fulcrum. |
| Resend | HTTP API | Sends contact messages and news of submitted texts to Torgny's mailbox, and invitations, password links and decisions to contributors, from `inbox.auctum.se`. Key and daily limit shared with Fulcrum. |
| Supabase Storage | | The public bucket `images` for editors' images, and the private bucket `contributor-pictures` for contributors': JPEG and WebP, at most 5 MB. An administrator may delete a file in `images` that a permanent delete has listed. There is no policy to replace. |
| `@supabase/supabase-js` | major version 2, from each function's `deno.json` | Database queries in the functions |
| `pg_cron` | from Supabase | Ten jobs, below |
| `pg_net` | from Supabase | The database's calls to the functions `feed`, `contact`, `mail`, `pictures` and `access` |
| Supabase Vault | from Supabase | The key of the hourly read and the address that the others are worked out from |
| Web Crypto | in Deno | Checking HMAC-SHA256 signatures, random link codes and their fingerprints |
| `@anthropic-ai/sdk` | 1.21.0 locked for tests; major version 1 in `write-draft/deno.json` | Having drafts written |
| Claude Opus 5.5 (`claude-opus-5-5`) | chosen in `claudeWriter.ts` | Perspective pieces. At most 20,000 tokens in an answer and 340 seconds. |
| Claude Haiku 5.5 (`claude-haiku-5-5`) | chosen in `imageHelp.ts:7` | Search words and alt text for images from Commons |
| Wikimedia Commons API | | Image search in the tool, through the function `commons-images` |
| Netlify Edge Functions and Image CDN | | Link previews (`src/preview/edge.ts`) and the preview image through `/.netlify/images` |

| Job | When (UTC) | Does |
|---|---|---|
| `clap-addresses-delete` | 7 minutes past every hour | Counts of claps by hashed address, before they are 24 hours old |
| `feed-read` | 17 minutes past every hour | Reads the sources of analyses |
| `contact-retry` | 37 past every hour | Contact messages not yet sent |
| `mail-retry` | 52 past every hour | E-mails about texts not yet sent |
| `contact-delete` | 02:23 | Contact messages after 12 months |
| `mail-delete` | 02:29 | Rows of sent or given-up e-mails after 30 days |
| `texts-clean` | 02:41 | Contributors' texts whose time has come |
| `people-clean` | 02:51 | People whose time has come, and old links |
| `accounts-clean` | 03:01 | Their accounts, through `access` |
| `pictures-clean` | 03:41 | Pictures that no text uses, through `pictures` |

Not in use: queues, except the table `editorial.outgoing_mail`. Database triggers are used for `updated_at`, to refuse changes to an archived article or to a text that is with its writer, to lock the language of a linked one, to make a profile visible and to queue an e-mail, not for keeping versions. Search uses Postgres's own dictionaries for Swedish and English, chosen by the article's language. Tokens and costs of drafts are recorded in `editorial.draft_runs`, and of image help in `editorial.image_help_runs`. The setting `openai_api_key` in `supabase/config.jsonc` belongs to Supabase's local admin page.

The hosted database is shared with the project Fulcrum, which has a schema of its own. See "Releasing a change" in `architecture.md`.

Platform knowledge, not checked in this repository: in Supabase, a file in Storage is removed through the Storage API (or `supabase-js` `storage.remove`); deleting its row in `storage.objects` with SQL leaves the stored file behind. That is why a permanent delete lists the files in the database and the tool then removes them.

## Quality tools

| Technology | Version | Used for |
|---|---|---|
| Vitest, `@vitest/coverage-v8` | 5.1.2 | Unit, component and integration tests |
| Testing Library: React, user-event, jest-dom | 16.3.3, 14.6.15, 8.0.0 | Component tests |
| jsdom | 31.3.0 | Browser stand-in for Vitest |
| Cypress | 15.21.2 | Browser tests, and by hand the pictures for the guide. Recording of video is turned off in `cypress.config.ts`. |
| axe-core, cypress-axe | 4.14.1, 1.7.0 | Accessibility checks |
| pgTAP | from the Supabase local stack | Database tests |
| Lighthouse CI | 0.17.0 | Loading speed and layout shift on the homepage, an article, `/eu` and `/skribenter`, with the Chrome of the CI machine |
| ESLint, typescript-eslint | 10.17.0, 8.75.0 | Linting |
| Prettier | 3.10.3 | Formatting |

Cypress and Lighthouse CI are the only tools in CI that drive a browser.

### Tools for the guide

Used by hand when the guidebook or the films are made again (`docs/guide/README.md`), and needed neither by the site, the tests nor CI: Google Chrome for the PDF and the pictures, Python 3 and `ffmpeg` for the films, `cwebp` for the still pictures, and ElevenLabs for the voice. They are not in `package.json`, no versions are pinned, and nothing in the repository calls ElevenLabs. The finished files are in the repository.

## Hosting and operations

| Service | Used for |
|---|---|
| Netlify | Static site with the guidebook and the films, the way to contributors' pictures at `/bilder/`, one edge function for link previews and the image service for their pictures. Through `netlify-cli` 26.2.0 pinned in CI. |
| Supabase | Database, sign-in, file storage, edge functions and the scheduled jobs |
| GitHub Actions | Checks, deploy, monitoring twice a day |
| GitHub Issues | Monitoring alerts, labelled `monitor-alert` |

Where each service handles data, as far as the repository says, is in `dependencies.md` under "Services that can handle personal data".

## Configuration names

Values are never in the repository.

| Name | Where it is used |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Site build, link preview bundle, sign-up check, smoke test, monitor. CI's checks build with `http://localhost:54321` and a placeholder key. They are the only `VITE_` names. Both are optional in `src/vite-env.d.ts:3-6`, and only the deploy step "Build frontend" gets the real values (`ci.yml:283-287`). |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Provided to the function `articles` by Supabase |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Provided to the other eight functions by Supabase |
| `RESEND_API_KEY` | Read by `contact`, `access` and `mail`. Set by hand in Supabase, under Edge Functions, Secrets. The same key as Fulcrum's. Without it messages are saved but not sent. |
| `CLAP_ADDRESS_KEY` | Read by `claps`, for the hash of an address. Set by hand in the same place. The deploy stops without it. |
| `ANTHROPIC_API_KEY` | Read by `write-draft` and `commons-images`. Set by hand in the same place. Without it no draft can be asked for, and the image search gives no AI help. |
| `FEED_SECRET_<SOURCE ID>`, such as `FEED_SECRET_RIKSDAGSMONITOR` | The secret shared with a source, at least 32 characters. Set by hand in the same place. |
| `feed_read_key`, `feed_address` | In Vault. A migration makes the key, and the deploy sets the address. |
| `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF` | Deploy. The last is also written into `netlify.toml` before the site is deployed. |
| `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` | Deploy |
| `ARTICLES_STUB_PORT` | Local stub server, 54321 by default |
| `CHROME` | Another Chrome than the usual one, for making the guide |

In the deploy, each secret is given to the single steps that need it, never to the whole job. A function's own secret takes effect without a release, and only `CLAP_ADDRESS_KEY` is checked.

A value that is set only in "Build frontend" is missing in development, in the unit tests, in the builds for Cypress and Lighthouse, and in a preview that Netlify builds (`netlify.toml:4-6`). A measurement ID for US-1014 kept there, as an optional `VITE_` name, would mean that none of them can ask or send. It is public, so it need not be a secret. Nothing decides a name yet.

### Settings for the local stack

From `supabase/config.jsonc`, read in full on 2026-12-30. CI does not push this file, so the hosted project can differ and has to be checked there.

| Setting | Local value |
|---|---|
| Schemas open to the API | `public` and `graphql_public`, not `editorial` |
| Most rows in one API answer | 1000 |
| JWT check per function | Off for all but `articles`. `feed`, `write-draft`, `commons-images` and `access` check the caller themselves where it matters; `contact`, `claps`, `pictures` and `mail` may be called by anybody. Not set for `articles`, so the platform's default applies. |
| Function secrets and Vault | Commented-out examples only |
| Sign-up | Closed. The deploy also checks that it is closed in the hosted project. |
| E-mail confirmation | Off |
| Minimum password | 12 characters, no other requirement |
| Anonymous and external sign-in, two-step verification | Off |
| Token lifetime | One hour, with rotating refresh tokens |
| E-mail from Auth | No SMTP; two messages an hour; the template for invitations is commented out. A link is valid for one hour. |
| Site address | `http://127.0.0.1:3000`, though the development server uses 5173. One redirect address, `https://127.0.0.1:3000`. |
| Limits per address and five minutes | 30 sign-ins and sign-ups, 30 verifications. No captcha. |
