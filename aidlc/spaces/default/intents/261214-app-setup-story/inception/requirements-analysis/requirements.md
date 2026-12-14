# Requirements — Application setup through US-0101 Read editorial articles

## Intent analysis

The repository holds product planning only: 11 epics of draft stories, design documentation and brand assets, and no application code. The request is to go through the epics and pick a story that sets the application up `[desc]`.

After reviewing every epic, **US-0101 Read editorial articles** (EPIC-01) was chosen `[Q1]`. It has no dependencies, most reader-facing stories (US-0103, US-0104, US-0106, US-0107, US-0108, US-0301, US-0801) build on an article page, and delivering it touches every layer: database, backend, data access, page, styling, tests, CI and deployment. The goal is a walking skeleton. One real story is delivered end to end on the chosen stack, so later stories only add features.

Type: new application (greenfield). Scope: one story, system-wide setup. Complexity: standard.

## Functional requirements

### FR1 — Article reading page (US-0101)

- **FR1.1** — The system shall show a published editorial article at a stable public URL made from a unique slug (for example `/articles/<slug>`). The URL does not change when the article is edited. `[Q1]`
- **FR1.2** — The article page shall present the headline, standfirst or summary, body, author byline, publication date and topic information. `[Q1]`
- **FR1.3** — The article page shall label the content as editorial so it can be told apart from contributor, external-analysis and sponsored content. The content origin is stored with every article. `[Q1]`
- **FR1.4** — The article page shall expose its publication language (Swedish `sv` or English `en`) in the document (`lang` attribute) and in page metadata (title, description, canonical URL, Open Graph tags). `[Q1]`
- **FR1.5** — Optional fields that are missing (standfirst, topic, lead image) shall be left out of the page entirely, never shown as empty placeholders. `[Q1]`
- **FR1.6** — A request for a slug that does not exist, or for an article that is not published, shall show a "not found" page with HTTP-equivalent 404 semantics and a way back to the start page, and shall never reveal unpublished content. `[Q1]`

### FR2 — Content and data

- **FR2.1** — The database shall hold an `articles` table with at least: id, slug (unique), language (`sv`/`en`, required, validated), origin (`editorial` for this story), status (`draft`/`published`), headline, standfirst, body, author name, topic, lead image URL, published_at, updated_at. `[Q1]` `[Q3]`
- **FR2.2** — A seed script shall load at least two sample editorial articles: one in Swedish and one in English, and at least one of them without the optional fields so FR1.5 can be demonstrated. `[Q3]`
- **FR2.3** — Only published articles shall be readable by anonymous visitors. This is enforced in the backend (row-level security and/or the edge function), not only in the UI. `[Q1]`

### FR3 — Application architecture

- **FR3.1** — The frontend shall be a React single-page application built with Vite and written in TypeScript. `[Q2]`
- **FR3.2** — Backend functionality shall run on Supabase (PostgreSQL plus Supabase Edge Functions). `[Q2]`
- **FR3.3** — Data access shall follow the resource pattern. Each domain entity (here `article`) has one resource module that owns every call to Supabase. No React component imports or calls the Supabase client directly. `[Q2]`
- **FR3.4** — An automated check (lint rule or test) shall fail the build if a component imports the Supabase client, so FR3.3 stays enforced. `[Q2]`

### FR4 — Delivery pipeline

- **FR4.1** — A GitHub Actions workflow shall run lint, type check, unit tests with coverage, end-to-end tests and the production build on every pull request and every push to `main`. `[Q4]`
- **FR4.2** — A merge to `main` that passes FR4.1 shall deploy the frontend to Netlify automatically. `[Q4]` `[Q5]`
- **FR4.3** — A merge to `main` shall apply pending database migrations and deploy edge functions to the hosted Supabase project automatically. `[Q4]` `[Q5]`
- **FR4.4** — The README shall explain how to run the app locally (Supabase local stack, seed, dev server) and how to run each test suite. `[Q4]`

## Non-functional requirements

- **NFR1 — Test coverage:** Unit tests run with Vitest, with at least 80% line coverage over the application source. CI fails below 80%. `[Q2]`
- **NFR2 — End-to-end tests:** Cypress tests cover the article page happy path (FR1.1–FR1.4), the missing-optional-fields case (FR1.5) and the not-found case (FR1.6), and run in CI. `[Q2]`
- **NFR3 — Responsive layout:** The article page is readable without horizontal scrolling at 360 px, 768 px and 1280 px viewport widths. Cypress checks at least the 360 px and 1280 px widths. `[Q1]`
- **NFR4 — Accessibility:** The primary reading flow can be done by keyboard alone. The page uses semantic landmarks (`header`, `main`, `article`) and one `h1`. Text stays readable at 200% zoom. An automated axe check in Cypress reports no serious or critical violations on the article page. `[Q1]`
- **NFR5 — Secrets:** No credentials are committed. The Supabase and Netlify keys come from environment variables locally and from GitHub Actions secrets in CI. The frontend only ever receives the Supabase public anon key. `[Q4]`
- **NFR6 — Type safety:** TypeScript strict mode is on. The type check is part of CI and fails the build on any error. `[Q2]`
- **NFR7 — Error handling:** When the backend is unreachable or returns an error, the article page shows a readable error message instead of a blank page, and the error is logged to the browser console. The resource layer passes errors up as typed results and never swallows them. `[Q2]`

## Constraints

- Stack: React + Vite + TypeScript, Supabase (PostgreSQL + Edge Functions), Vitest, Cypress, Netlify, GitHub Actions `[Q2]` `[Q5]`.
- Visual direction comes from `docs/design/` (colour palette, typography, visual identity). This slice applies the base palette and typography only, not the full component library.
- Product decisions marked TBD in the epics must not be invented (from `docs/epics/OPEN-QUESTIONS.md`).

## Assumptions

- `[assumption]` "Resource pattern" means a per-entity module (for example `src/resources/articleResource.ts`) that exposes typed functions such as `getArticleBySlug(slug)`, with React hooks over it for components. Reason: this is the usual meaning, and it fits "no component talks directly to Supabase".
- `[assumption]` Reading one article goes through a Supabase Edge Function (`articles`) called by the article resource. Row-level security still protects the table as defence in depth. Reason: you asked for edge functions for backend functionality. A direct read through supabase-js inside the resource would also satisfy FR3.3.
- `[assumption]` The 80% coverage floor (NFR1) applies to frontend source under `src/`. Edge-function code gets its own unit tests but is not counted toward that figure in this slice.
- `[assumption]` The hosted Supabase project and the Netlify site already exist, or you will create them. This work wires up deployment but does not create accounts.
- `[assumption]` "Vitetest" means Vitest, and "e3e" means end-to-end.

## Out of scope

- Editor tools for writing or publishing articles (US-0102 editor UI, US-0603).
- Translations and the language switcher (US-0103, US-0104).
- Start page, article lists, navigation and search (EPIC-05). A minimal start page linking to the seeded articles is allowed so the app has a root.
- Accounts, comments, subscriptions, advertising, cookie consent (EPIC-03, 04, 08, 09, 10).
- Sources/references and correction notices (US-0107, US-0108).

## Open questions

- Should `/` show a minimal list of seeded articles, or redirect to one of them? Proposed: a minimal list, so the e2e tests have an entry point.
- Do the Swedish and English URLs need a language prefix (`/sv/...`, `/en/...`) now, or does that wait for US-0103? Proposed: no prefix in this slice. The slug stays unique across languages.
