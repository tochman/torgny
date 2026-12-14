# CD Configuration

Source of truth: `.github/workflows/ci.yml`, plus `netlify.toml` for the Netlify build and SPA fallback.

## Triggers

| Event | Jobs |
|---|---|
| `pull_request` (any branch) | `checks`, `e2e`, `database` |
| `push` to `main` | `checks`, `e2e`, `database`, then `deploy` |

## Quality gates before deploy

`deploy` has `needs: [checks, e2e, database]`, so a failure in any of these blocks the release:

- **checks:** ESLint (including the resource-pattern import rule), strict TypeScript type check, Vitest with the 80% line-coverage floor, production build
- **e2e:** Cypress against `vite preview` with the backend stubbed, including the viewport and axe accessibility checks
- **database:** `supabase start` applies the migrations and seed to a fresh stack, then `supabase test db` runs the pgTAP tests

## Deploy job (production)

Runs only on `push` to `main`, in the GitHub `production` environment, with `concurrency: deploy-production` so deploys never overlap.

1. `supabase link` to the hosted project
2. `supabase db push`: applies pending migrations (forward-only)
3. `supabase functions deploy articles`
4. `npm ci` and `npm run build` with the production `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
5. `netlify-cli deploy --prod --dir=dist --no-build --json`: captures the deploy URL
6. **Smoke test (added in this stage):**
   - `GET /` and `GET /articles/smoke-check-route` return the app shell (`id="root"`), which proves the deploy and the SPA fallback work
   - `POST {VITE_SUPABASE_URL}/functions/v1/articles` with `{"action":"list"}` returns HTTP 200, which proves the function, the database and the keys work
   - Each call retries 5 times, 5 s apart. Any failure fails the run.

## Environment promotion matrix

| Environment | Frontend | Backend | Deployed when | Approval |
|---|---|---|---|---|
| Local | `npm run dev` | `supabase start` (Docker) | by the developer | — |
| CI (ephemeral) | `vite preview` | stubbed (e2e) / local stack (database job) | every PR and push | — |
| Production | Netlify site | hosted Supabase project | every push to `main` after all gates pass | none: merging to `main` is the approval |

## Secrets (GitHub Actions)

`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_REF`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`. Store them as environment secrets on `production` or as repository secrets. Only the anon key ever reaches the browser.

## Feature flags

None in this slice. There is one route and one feature. Revisit when unfinished features need to ship dark.

## Security notes

- Workflow token permissions are `contents: read`.
- The service-role key is never used. The function reads through the anon key and row-level security.
- The database password and access token exist only in the deploy job's environment.
