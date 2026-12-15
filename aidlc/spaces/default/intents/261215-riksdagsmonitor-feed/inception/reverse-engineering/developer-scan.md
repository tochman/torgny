# Developer Scan: torgny

Focused scan at commit `b13ef53` for US-0710 (receive analyses from Riksdagsmonitor) and US-0701 (show them to editors with their status). Files were read only; nothing was run. Statements marked "platform knowledge" come from how Supabase and GitHub normally work and cannot be confirmed in the repository.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `supabase/`
  - `src/editorial/`
  - `src/app/`
  - `src/domain/`
  - `src/resources/`
  - `src/i18n/`
  - `.github/workflows/`
  - `docs/epics/EPIC-06-editorial-operations-and-moderation.md`
  - `docs/epics/EPIC-07-political-intelligence-and-analysis.md`
  - `docs/epics/OPEN-QUESTIONS.md`
  - `docs/FEATURES.md`
  - `package.json`
- **Less closely within those paths**: most test files in `src/`, `articleHandler.test.ts` and the two older feature tests in `supabase/tests/` were read by their test names and assertions, not line by line. The sample content migration was read for how it inserts, not for its texts.
- **Skimmed only**: `cypress/`, `scripts/`, `src/test/`, `src/architecture.test.ts`, `src/components/ArticleView.tsx`, `src/lib/backGuard.ts`, `README.md`, `netlify.toml`, `eslint.config.js`, `vitest.config.ts`, `vitest.integration.config.ts`, `tsconfig.app.json`
- **Left out**:
  - `node_modules/`
  - `dist/`
  - `coverage/`
  - `.thadeus/`
  - AI-DLC's own folders

### Packages Found

- `torgny`: one npm package, TypeScript. The public site and the editor tool, built together.
- `supabase/functions/articles`: one Deno edge function, TypeScript. Serves all public content.
- `supabase/functions/_shared`: plain TypeScript used by the function, the unit tests and the stand-in backends.
- `supabase/migrations`: six SQL migrations. The last one adds the editor tool.

### Build System

- **Type**: npm scripts with Vite and `tsc`; Supabase CLI 3.6.0 for the database and functions
- **Config Files**: `package.json`, `vite.config.ts`, `vitest.config.ts`, `vitest.integration.config.ts`, `tsconfig.app.json`, `eslint.config.js`, `supabase/config.jsonc`, `supabase/functions/articles/deno.json`, `netlify.toml`
- **Build Dependencies**: the function imports `_shared`. The site and the functions share no shipped code.

### APIs Discovered

- Edge function `articles`: `POST /functions/v1/articles`, eight read actions
- Database functions for the tool: nine `public.editorial_*`, called through `/rest/v1/rpc/`
- Database functions for readers: `article_filter_options`, `search_articles`, `search_contributors`, `search_words`
- Supabase Auth (password sign-in) and Storage (bucket `images`), used only by the tool
- No endpoint receives anything from another system

#### The edge function

| Question | Answer | Where |
|---|---|---|
| Imports | `npm:@supabase/supabase-js@2` through the function's own `deno.json`, without a lock file; the handler through a relative path with `.ts` | `articles/deno.json`, `articles/index.ts:4-15` |
| Shape | A thin `Deno.serve` wrapper. `_shared/articleHandler.ts` validates and answers, and gets its storage, logger and clock passed in | `articles/index.ts:212-237`, `articleHandler.ts:157-178`, `204`, `572-590` |
| CORS | Any origin, `POST` and `OPTIONS` | `articles/index.ts:17-21` |
| Keys | `SUPABASE_URL` and `SUPABASE_ANON_KEY` from the runtime. No function uses the service role | `articles/index.ts:41-49` |
| JWT check | Nothing is configured, so the platform default applies: a valid key is needed (platform knowledge) | no `functions` block in `supabase/config.jsonc` |
| Deploy | By name: `supabase functions deploy articles` | `ci.yml:171-175` |
| Tests | The handler only, in Vitest. The entry file is linted, but neither type-checked nor tested before the smoke test | `tsconfig.app.json` `include`, `package.json:15-16` |

#### What a second function needs

1. A folder with `index.ts` and `deno.json`, and its logic with tests in `supabase/functions/_shared/`. Tests elsewhere under `supabase/functions/` are not run.
2. The JWT check turned off for that function, if the sender signs with HMAC and has no Supabase key: a `functions` block in `supabase/config.jsonc`, or a flag on the deploy line. CI never pushes `config.jsonc` as a whole, so check which of the two the deploy command follows.
3. Its name on the deploy line in `ci.yml`.
4. Its secrets. The deploy handles none: no step sets function secrets, and the `secrets` example in `config.jsonc:465-467` is commented out.
5. Its own checks in the smoke test and the monitor. Both call only `articles`.

#### Secrets in the deploy

Seven GitHub secrets, each given to single steps and never to the whole job (`ci.yml:130-134`): `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`.

#### Scheduled work

The only schedule is the monitor's GitHub cron, every 15 minutes (`monitor.yml:12`). The repository has no `pg_cron`, `pg_net`, Vault, HMAC or webhook code.

| Option | What the repository allows | To check |
|---|---|---|
| `pg_cron` with `pg_net` | A migration can create extensions. The local stack and CI run the same migrations. | Whether the live project has both. The job needs a key to call the function, and Vault is unused (`config.jsonc:65-67`). |
| GitHub scheduled workflow | The monitor is a working example, with secrets already in place. | Runs can be late (platform knowledge). The function must recognise this caller too. |

#### The `editorial` schema

All line numbers are in `supabase/migrations/20261216090000_editor_tool.sql`.

- Three tables: `editors` (20-28), `articles` with working versions (32-75) and `article_events` (79-92). Row level security is on without policies (98-100), and no role has table rights.
- `article_events` needs an article, so it cannot hold the history of a source record.
- `editorial.is_editor()` (106-122) looks in the tables at every request, not only at the token. `require_editor()` (127-139) is the first line of every tool function and gives 401 or 403.
- The nine `public.editorial_*` functions (571-1092) run with the owner's rights and an empty search path. Only `authenticated` may run them (1109-1135).
- Postgres and Supabase let everybody run new functions by default (comment at 1107-1108). Every new migration must take that away again.
- `service_role` cannot use the schema either. A function that receives analyses needs its own database function to write through.
- `external_analysis` is an allowed origin (59). `editorial_save` refuses to set or remove it (740-744), and `publish_problems` stops an article whose public label differs (481-484). The product owner decided this (`EPIC-06`, line 204).
- No column links an article to a source record.

#### The editor tool

- `src/app/App.tsx:39-57` loads it on demand at `/redaktion/*`, outside the public layout. `src/editorial/EditorialApp.tsx` holds the menu and four routes; addresses are in `paths.ts`.
- `ArticleListPage.tsx` is the model for a list: it loads everything, filters in the browser, shows 50 at a time and keeps the choice in the address (`?q=`, `?status=`). `useLoaded.ts` does the loading.
- `src/resources/editorialResource.ts:53-77` makes every call. It turns HTTP errors into five kinds and logs only status and code.
- `src/editorial/model.ts` checks every answer. It ignores extra fields, but one unknown state, format or origin fails a whole list.
- `src/editorial/texts.ts` has the tool's Swedish and English texts. A missing English text is a type error.
- Every request goes through `run` in the session, which shows the sign-in form or the no-access page when needed.

### Frameworks & Libraries

- React 19.3.1, react-router-dom 7.18.7, Tailwind CSS 4.3.5, Vite 8.4.3: the site and the tool
- `@supabase/functions-js` 2.120.0: public pages
- `@supabase/supabase-js` 2.120.0: the editor tool; version 2 in the edge function
- No library for HMAC, schema validation or queues is installed. The runtime has Web Crypto (platform knowledge).

### Test Coverage

- **Test Directories**: `src/`, `supabase/functions/_shared/`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest, Testing Library, pgTAP, Cypress with axe
- **Coverage Config**: 80% of lines, counted in `src/` only (`vitest.config.ts`)

| Kind | How it is written and run |
|---|---|
| Unit | `*.test.ts(x)` beside the code. Pages mock the resource and use `src/test/editorialFactories.ts` and `editorialRender.tsx`. CI job `checks`. |
| Database | pgTAP in `supabase/tests/*.test.sql`, inside a transaction that is rolled back. CI job `database`. |
| Integration | `supabase/tests/*.integration.test.ts`: the tool's real code against a local Supabase. Same CI job. No edge function is called. |
| Browser | Cypress with stand-ins. `cypress/support/editorialStub.ts` answers the `editorial_*` functions and gives 404 for a name it does not know. CI job `e2e`. |

`supabase/tests/editor_tool.test.sql` already guards anything new:

- It counts exactly nine `editorial_*` functions (96-100). A tenth fails until the number is changed.
- It calls every `editorial_*` function as a visitor, a stranger, a removed editor and an editor (102-129).
- No role, not even `service_role`, may have rights on a table in `editorial` (132-141), and row security must be on (142-146).
- `is_editor` must be the only function there that the public roles may run (152-158).

### Code Quality Indicators

- **Linting**: ESLint for all TypeScript (`eslint.config.js`), in CI
- **CI/CD**: `.github/workflows/ci.yml` and `.github/workflows/monitor.yml`
- **Documentation**: `supabase/README.md` covers the content model, the tool, migrations, release and rollback. Comments explain why and name the requirement.

#### Release

A push to `main` deploys to production after four check jobs. The order is: contact address check, closed sign-up check, migrations, function, site, smoke test (`ci.yml:138-266`). There is no staging environment.

- Each step must work with the older version of the next. The migration cannot assume the new function, and the new function must be there before the new site.
- An editor can have the old tool open after a release. It copes with new functions and fields, but not with new values in answers that it already reads.
- A rollback goes in the other order: site, then function. Migrations stay (`supabase/README.md`, "Release and rollback").

### Technical Debt Signals

- The edge function's entry file is neither type-checked nor tested before production: `tsconfig.app.json` `include`
- `@supabase/supabase-js` in the function follows major version 2 without a lock file: `supabase/functions/articles/deno.json`
- `supabase/README.md` says that `author_name` is dropped; the column is still there: `20261215090000_content_model.sql:91-94`
- Allowed formats, sections and origins are repeated in two tables, the handler and the site
- The newest migration is dated 2026-12-16 09:00, which is after today. A new one must sort after `20261216090000`.

## Handoff Summary

- **Intent-relevant finding**: nothing today can receive, fetch or store anything from outside. The work adds the first function that writes, the first function secrets, the first use of a schedule for product data, and the first records that are not articles. The editor tool has the patterns for the rest: private tables, checked database functions, a list page and strict answers.
- **Risks / follow-up**:
  - Riksdagsmonitor's feed and notifications (its US-0210) are not settled. The format, the header names and the withdrawal event are assumptions until then.
  - US-0710 contradicts itself: a repeated notification "changes nothing" (line 170), but a replayed one is "refused" (line 176). Requirements must settle which answer is right.
  - The HMAC secret and the feed address have no way into production. Someone with administrator access must set them before the function can work.
  - The function that receives notifications will be open to the internet without a Supabase key. The signature is then the only guard, so it must be checked before anything else is done.
  - A withdrawal must flag "every Torgny article built on it", but no article can be linked to a source record yet. The flag has nothing to point at until US-0704 or US-0711.
  - Database functions for receiving should not be named `editorial_*`: the tests treat those as functions for editors.
  - US-0710 lists US-0703 and US-0707 as dependencies, and both are only planned.
