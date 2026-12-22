# Torgny

**Politics, ideas and debate for Sweden and Europe.**

Torgny is an online political magazine with a social-liberal outlook. It brings together editorial writing and political analysis with reader contributions and guest op-eds, making room for both informed perspectives and lively debate.

## A magazine with a conversation

Torgny aims to be more than a publication readers visit: it invites them to contribute articles, share ideas and engage with one another in comment-based debates. The ambition is a modern, engaging and opinionated space where different perspectives can meet.

Inspired by the energy of *Wired*, the political culture of the 1990s *George* magazine and the participatory spirit of Medium, Torgny is focused on the questions shaping Sweden and Europe.

## Visual identity and design references

The current visual direction combines a black-and-white editorial foundation with signal orange, bold typography, monochrome imagery, halftone texture and angular graphic accents.

### Wordmark

The primary wordmark is an SVG with a transparent background. It uses white lettering and the orange diagonal mark, so it is intended for dark backgrounds.

[Open the Torgny wordmark SVG](assets/design/torgny-wordmark.svg)

### Homepage and content direction

![Torgny homepage mockup](assets/design/homepage-mockup.png)

![Torgny content formats](assets/design/content-formats.jpg)

### Contributor avatars

These portraits are visual examples for contributor profiles and avatar presentation.

| Flat cap | Straw hat |
|---|---|
| ![Bart Ketling avatar, flat cap](assets/design/avatar-flat-cap.jpg) | ![Bart Ketling avatar, straw hat](assets/design/avatar-straw-hat.jpg) |

### Design documentation

- [Visual identity](docs/design/visual-identity.md)
- [Colour palette](docs/design/color-palette.md)
- [Typography](docs/design/typography.md)
- [Content components](docs/design/content-components.md)

The images are design references, not production-ready page implementations. The wordmark is a reusable vector asset.

## Product planning

- [Features](docs/FEATURES.md) — all epics and the status of every story.
- [Epic overview](docs/epics/README.md) — product areas, boundaries and canonical epic documents.
- [User stories](docs/user-stories/README.md) — index of draft user stories and acceptance criteria.
- [Open product decisions](docs/epics/OPEN-QUESTIONS.md) — unresolved cross-epic decisions and capabilities requiring scope.

The epics and stories are working drafts. They must be reviewed before being treated as approved implementation scope.

## Development

The app is a React + Vite + TypeScript single-page app with a Supabase backend (PostgreSQL and Edge Functions). Components never talk to Supabase directly: they use the hooks in `src/resources/`, and only `src/resources/` may import the Supabase client (enforced by ESLint and `src/architecture.test.ts`).

### Prerequisites

- Node.js 22 and npm
- [Supabase CLI](https://supabase.com/docs/guides/cli) (or use `npx supabase`)
- Docker, for the local Supabase stack and the database tests

### Run locally

```bash
npm install
npx supabase start          # starts the local stack (Docker)
npx supabase db reset       # applies supabase/migrations and loads supabase/seed.sql
npx supabase functions serve articles   # in a second terminal: serves the edge function
cp .env.example .env.local  # then fill in the values below
npm run dev                 # http://localhost:5173
```

Fill `.env.local` with the API URL and the anon key printed by `npx supabase status`:

```bash
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<anon key from `npx supabase status`>
```

Only the public anon key is used in the browser. Never commit `.env` or `.env.local`.

The seed has two published articles, `/articles/europa-behover-en-gemensam-energipolitik` (Swedish, every field) and `/articles/liberal-democracy-needs-better-arguments` (English, no standfirst, topic or image), plus a draft that is never shown.

### Checks and tests

| Command | What it does |
|---|---|
| `npm run lint` | ESLint, including the rule that only `src/resources/` may import Supabase |
| `npm run typecheck` | TypeScript in strict mode (app, configs and Cypress) |
| `npm run test:unit` | Vitest unit tests (`src/` and `supabase/functions/_shared/`) |
| `npm run test:coverage` | Unit tests with coverage; fails below 80% line coverage |
| `npm run test:e2e` | Opens Cypress against `npm run preview` (start the preview first) |
| `npm run test:e2e:ci` | Starts `vite preview` on the existing `dist/` build and runs Cypress headless |
| `npx supabase test db` | pgTAP database tests in `supabase/tests/` (needs `npx supabase start`) |
| `npm run build` | Type check and production build into `dist/` |

The end-to-end tests stub the `articles` edge function, so they need no running Supabase. Build first with any placeholder values:

```bash
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=placeholder npm run build
npm run test:e2e:ci
```

### Link previews

A shared link shows a title, a description and an image on Facebook and other platforms, which do not run JavaScript. A Netlify edge function therefore writes them into the first HTML of every public page.

- **Code:** `src/preview/linkPreview.ts` chooses the texts and the image and writes the tags. `src/preview/edge.ts` is the function itself. If an article cannot be fetched within 1.5 seconds, the page is sent with the general preview.
- **Region:** the preview asks Supabase to run `articles` in Frankfurt, the nearest region to the database in Stockholm that runs functions. Otherwise it runs near the caller, and from the USA the answer often takes longer than the limit. There is no failover: if that region is down, links show the general preview. Change `FUNCTION_REGION` if the database moves.
- **Build:** `npm run build` also bundles the function into `netlify/edge-functions/link-preview.js` (`vite.edge.config.ts`), with the same `VITE_*` values as the site. `npm run preview` does not run it.
- **Images:** Netlify's image service makes a 1200 x 630 JPEG of the article's image. `[images]` in `netlify.toml` limits it to Torgny's storage; `ci.yml` writes the Supabase project's id there before the deploy.
- **Common image:** `public/images/link-preview.jpg` is drawn from `assets/design/link-preview.html`. After a change (macOS):

  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1200,630 --screenshot="$PWD/link-preview.png" "file://$PWD/assets/design/link-preview.html"
  sips -s format jpeg -s formatOptions 88 link-preview.png --out public/images/link-preview.jpg && rm link-preview.png
  ```

- **Rollback:** publish the previous deploy under Deploys in Netlify. The edge function belongs to the deploy, so it goes back too, and the database is not involved. Then revert the commit, or the next push to `main` deploys the function again.

### Continuous integration and deployment

`.github/workflows/ci.yml` runs lint, type check, unit tests with coverage, the build, Cypress and the pgTAP database tests on every pull request and every push to `main`. A push to `main` that only changes `.thadeus/`, `docs/` or `aidlc/` is skipped. A push to `main` that passes all of them applies the database migrations, deploys the `articles` edge function to the hosted Supabase project, and deploys the frontend to Netlify. The deploy job runs in the GitHub `production` environment, where you can add required reviewers.

Set these GitHub Actions secrets (repository or `production` environment):

| Secret | Used for |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | Supabase CLI authentication |
| `SUPABASE_DB_PASSWORD` | `supabase link` and `supabase db push` |
| `SUPABASE_PROJECT_REF` | The hosted Supabase project |
| `VITE_SUPABASE_URL` | Hosted Supabase API URL, built into the frontend |
| `VITE_SUPABASE_ANON_KEY` | Hosted Supabase anon (public) key, built into the frontend |
| `NETLIFY_AUTH_TOKEN` | Netlify CLI authentication |
| `NETLIFY_SITE_ID` | The Netlify site to deploy to |
