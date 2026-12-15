## Developer Code Scan Results

Commit `cd96c609ea849436029fc842239e1e6ae1a14ddb`, 2026-12-15. Files were read only. No test, build or program was run. Inferences are marked.

### Scan Coverage

**Analyzed deeply**

- Site: `src/app/`, `src/pages/`, `src/components/`, `src/domain/`, `src/resources/`, `src/hooks/`, `src/i18n/`, `src/test/`, `src/styles/app.css`, `src/main.tsx`, `src/architecture.test.ts`, `index.html`, `package.json`
- Backend: `supabase/functions/`, `supabase/migrations/`, `supabase/tests/`, `supabase/README.md`, `supabase/config.jsonc`, `supabase/seed.sql`
- Tests and release: `cypress/`, `.github/workflows/`, `netlify.toml`
- Product: `docs/FEATURES.md`, `docs/design/`, and in `docs/epics/` the README, OPEN-QUESTIONS and EPIC-00 to EPIC-06, EPIC-09 and EPIC-10

**Skimmed only**

- `src/lib/`, `scripts/`, the root tool configurations, `README.md`, `docs/legal/`, `docs/user-stories/`
- EPIC-07 and EPIC-08: external analysis and membership, which do not bear on this intent

**Left out**

- `.env*` files (never opened), dependency folders, build output, `.claude/`, `.thadeus/`, and `aidlc/` apart from the existing store

### Packages Found

One npm package, `torgny` (the site), and one Deno function, `supabase/functions/articles`, with its handler in `supabase/functions/_shared/`.

### Build System

Vite 8 and TypeScript 6 on Node 22, npm with a lock file. Supabase CLI and Netlify CLI are installed in CI at pinned versions.

### APIs Discovered

One endpoint, `POST /functions/v1/articles`, with eight read-only actions: `list`, `filters`, `home`, `contributors`, `search_contributors`, `get`, `contributor`, `related`. Details are in the store's `api-documentation.md`.

### Frameworks & Libraries

React 19, react-router-dom 7, Tailwind 4, `@supabase/functions-js` in the browser, `@supabase/supabase-js` 2 in the function, Postgres 17. There is no form, editor, authentication or upload library in use.

### Test Coverage

Vitest with an 80% line floor on `src/`, Cypress with axe, pgTAP, Lighthouse CI. No test signs in, writes through the API or tests a role other than `anon`.

### Code Quality Indicators

Consistent layering, strict types, validated input and validated answers. No TODO or FIXME comments.

### Technical Debt Signals

The full list is in the store's `code-quality-assessment.md`. What matters here is under Risks below.

## Handoff Summary

### Intent-relevant finding

There is no sign-in, role, user table, storage bucket or write path in the code. Articles are entered by migration or directly in the database.

**1. Data**

| Fact | Where |
|---|---|
| A published article needs slug, language, headline, body, contributor, publication date and at least one section | `20261214130000_create_articles.sql:4-26`, `20261215090000_content_model.sql:83-88` |
| A draft already needs slug, language, headline, body and contributor. Empty text passes the database. | same |
| Format and origin have the default `editorial`; status has `draft`. Coverage area, topic, standfirst, image, alt text and credit are optional. | same, `53-69` |
| `body_word_count` and `search_vector` are generated, so a published change is searchable at once | `20261215090000_content_model.sql`, `20261215150000_reader_discovery.sql:34-54` |
| The slug is unique. A comment says it never changes, but nothing enforces it and there are no redirects. | `20261214130000_create_articles.sql:29` |
| `updated_at` changes on every update. Nothing records who wrote, changed or published an article, its first publication, or earlier versions. | same, `36-50` |
| An article is one row. Saving a change to a published article makes it public at once. | schema; no revision table |
| Unpublishing means setting status back to `draft`. The address then answers 404, like an unknown one. | `20261214130000_create_articles.sql:56-60` |
| The site is stricter than the database. One published row with a blank headline or an image address that is not `/…` or `https://…` makes a whole list or the homepage fail. A blank body fails the article page. | `src/domain/article.ts:207-259` |
| An opposing view is paired by `paired_article_id`. The homepage slot is empty when the newest one lacks a published other side. | `articleHandler.ts:480-489` |

**2. Access**

- Row level security is on for all three tables, with select policies only, for `anon` and `authenticated` alike. No write policy and no `security definer` function exist.
- The function uses the anon key and ignores who is calling (`articles/index.ts:41-49`). A signed-in person would see exactly what a reader sees.
- Nothing distinguishes an editor. A write policy for `authenticated` would cover everyone who can create an account.
- `search_words` can be executed by `anon`, `authenticated` and `service_role` only. Any other role that saves articles needs the same grant (`20261215150000_reader_discovery.sql:207-210`).
- `supabase/config.jsonc` has sign-up open, e-mail confirmation off, a six-character minimum password, no SMTP and two e-mails an hour (lines 206-283), and no storage bucket. **These are local settings. CI never pushes them, so they say nothing certain about the hosted project, which must be checked before the tool is released.**

**3. Function**

- `_shared/articleHandler.ts` has no Deno or Supabase imports. It parses the request (`315-346`), dispatches by action (`545-570`) and gets storage passed in as `ArticleRepository` (`157-178`), whose contract is published rows only.
- Errors are `{ "error": "..." }` with 400, 404, 405 or 500. There is no 401, 403 or 409, no error per field, no size limit and no rate limit.
- CORS allows any origin, POST, and the `authorization` header.
- No `verify_jwt` setting is in the repository, so the platform default applies (inference: on). The public anon key passes that check, so it does not identify a person.
- New actions here touch the parser, dispatch, the repository interface and its three implementations. A separate function also needs its own deploy line: `ci.yml:143` deploys `articles` by name, and the stubs answer only that address.

**4. Front end**

- All routes are in `src/app/App.tsx:14-41`, inside the public header and footer. Pages are imported eagerly, with no guarded route and no error boundary.
- Only `src/resources/` may import Supabase; ESLint and `src/architecture.test.ts` enforce it. The client there can call functions but has no sign-in support (`supabaseClient.ts:39-43`).
- The hooks only read. The resource layer reports every HTTP error except 404 as `network`, so refused access, a validation error and a lost connection look the same (`articleResource.ts:68-85`).
- `SearchForm` (text field with hint and error) and `SelectFilter` are the only form parts. There is no text area, date, checkbox group, password or file field, no confirmation dialog and no pattern for saving.
- The body is plain text. Blocks are separated by a blank line: `## ` subheading, `> ` quote, `![alt](address) Caption | Credit` image. Links, bold, italics and lists show as typed (`src/domain/articleBody.ts`).
- Images are addresses: a file in `public/` or any https address. Nothing can be uploaded.
- `ArticleView` takes one `Article` and fetches nothing, so a preview could reuse it. `Article` needs a publication date, an update date and a full contributor, which a draft may lack (`src/domain/article.ts:320,354`).
- Every text needs a Swedish and an English entry in `src/i18n/dictionaries.ts`.
- The interface language is the only thing stored on the device today, and `src/i18n/language.test.tsx` asserts it. A kept session changes that. `App.test.tsx` also asserts that the homepage does not contain "konto".

**5. Tests and release**

- Cypress and Lighthouse run the real handler over sample data. Their repository is read-only and computes what is published once, and nothing stands in for the sign-in service.
- A push to `main` runs four check jobs, then migrations, the function, the site and a smoke test. There is no staging environment. Each step must work with the previous version of the next.
- Lighthouse fails the build above 2.5 s largest paint or 0.1 layout shift on three public pages. The site is one bundle, so editor and sign-in code imported the usual way reaches every reader (inference: it costs loading time).

**6. Stories**

All of these are unreviewed drafts with priority TBD.

| Story | Criteria that bear on a first version | Outside the intent's wording |
|---|---|---|
| US-0603 | Create, publish, update and unpublish; state and timestamps recorded; only authorized roles; language chosen and kept; a failed publication is visible and leaves the public version intact; updates distinguishable from original publication | Review step, scheduling with time zone |
| US-0401 | Sign in and out; credentials and sessions handled securely; verified account recovery; reading stays open without an account | Open registration for readers, and its verification |
| US-0605 | Actions limited by role; nobody can raise their own rights; sensitive changes auditable; commercial roles get no editorial control | The full set of roles and an interface to assign them |
| US-0609 | A saved revision does not replace the public version until it is published; a failed save loses nothing; who saved, and when | Comparing versions, linked language versions |
| US-0108, US-0607 | Original date, last update and correction notices. No field holds any of this today. | Complaints handling |
| US-0107 | Sources per article. No field holds them, and the body cannot contain links. | All of it, unless chosen |
| US-0109 | The editor sees the processed image before publishing. Needs upload, storage and processing. | All of it, unless chosen |
| US-0610 | Nothing; depends on scheduling and review | All of it |
| US-1001, US-1002, US-1003, US-1006 | Editor accounts are the first personal data of users that Torgny stores. No terms, privacy or cookie information exists. | Terms acceptance belongs to public registration |
| US-1012 | Published content must be documented for six months after removal, if Torgny gets an utgivningsbevis. Overwriting or unpublishing keeps no record today. | The certificate itself |

**Open product decisions**

Recorded in the epics:

- Who may appoint, suspend and remove editors? (EPIC-06)
- Which changes need a visible correction notice rather than a routine update? (EPIC-06)
- Which account verification methods are required? (EPIC-04)
- Which legal entity is the data controller? (EPIC-10)

Raised by this scan:

- How are editor accounts created, and who is the first administrator?
- Does saving a change to a published article publish it, or is there a working version?
- Should a future publication date be refused, or should it schedule the article?
- Can an editor also manage contributors? Every article needs one, and nothing but the database can add them.
- Are images in the first version chosen by address, or uploaded?
- May the address change after publication?
- Are sponsored and external-analysis articles entered here too? US-0904 says sponsored status must not be removable by ordinary editing.

### Risks / follow-up

| Risk | Consequence |
|---|---|
| An article with a future date is public at once and stays first in lists. No query or policy compares the date with the clock. | A mistyped or planned date publishes early |
| The database accepts rows that the site rejects | An editor could break the homepage by publishing one incomplete article, unless the write path applies the site's rules |
| Hosted sign-up settings are unknown | If sign-up is open, "signed in" does not mean "editor" |
| The function's `service_role` key, if used for writing, bypasses row level security | The function would be the only guard (inference) |
| No history and no check for simultaneous edits | Two editors can overwrite each other, and a lost text cannot be restored |
| No test covers `authenticated`, updates or deletes | Access mistakes would pass CI as it is today |
| No security headers in `netlify.toml` | An editor page could be framed by another site |
| Fictional sample content is published in production | Editors would work beside it. The migration adds back deleted rows only if it is run again, which a deploy does not do. |
