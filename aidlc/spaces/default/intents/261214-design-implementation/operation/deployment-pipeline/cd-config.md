# CD Configuration — Implement the Torgny design

The pipeline is the existing GitHub Actions workflow `.github/workflows/ci.yml`, extended by this work. One environment: production (GitHub environment `production`, no required reviewer).

## Trigger

- Pull requests: `checks`, `e2e`, `lighthouse`, `database` run; nothing deploys.
- Push to `main`: the same four jobs, then `deploy`.

## Jobs

| Job | What it does | Gate for deploy |
|---|---|---|
| `checks` | `npm ci`, lint, type check, unit tests with the 80% line-coverage threshold, build with placeholder backend values | yes |
| `e2e` | Build, then Cypress against `vite preview` with the function stubbed by the real handler; axe, overflow, keyboard, language and reduced-motion checks | yes |
| `lighthouse` (new) | Build, `vite preview` plus a local stand-in for the function, Lighthouse mobile on `/`, an article and `/eu`; fails when LCP > 2.5 s or CLS > 0.1 (median of 3) | yes |
| `database` | `supabase start` applies migrations and seed to a fresh local stack; `supabase test db` runs the pgTAP suites, including the new `content_model.test.sql` | yes |
| `deploy` | Link the project, `supabase db push` (applies the two new migrations), deploy the `articles` function, build with production values, deploy to Netlify, smoke check | — |

## Smoke check (extended)

After the Netlify deploy, the run fails unless all of these answer correctly:

- The site serves the app shell on `/`, `/articles/smoke-check-route`, `/eu` and `/skribenter/bart-ketling`.
- The `articles` function returns HTTP 200 for `list`, `home`, `list` filtered to section `eu`, and `contributor` for `bart-ketling`.

## Secrets (unchanged)

`SUPABASE_ACCESS_TOKEN`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` (production environment); `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (repository). No new secrets. The service role key is not used anywhere.

## Other changes in this stage

- `supabase/migrations/20261215090000_content_model.sql`: `articles.author_name` is made optional instead of dropped (expand, then contract); `supabase/tests/articles.test.sql` checks it is nullable.
- `supabase/functions/_shared/articleHandler.ts`: the `get` response also carries `author_name` (the contributor's name) so the previous frontend keeps working between the function deploy and the Netlify deploy; one new unit test.
- `.gitignore`: ignores `.lighthouseci/`.

## Security notes

No permissions, secrets or access rules change. The workflow keeps `permissions: contents: read`. Row-level security is unchanged in kind: the two new tables are read-only for the public (contributors fully, ads published only), verified by the `database` job before every deploy.
