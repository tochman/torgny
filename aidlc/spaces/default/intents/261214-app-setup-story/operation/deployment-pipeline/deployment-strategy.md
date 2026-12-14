# Deployment Strategy

## Decisions

| Decision | Choice | Source |
|---|---|---|
| Environments | Production only, deployed on every merge to `main` | [Q1] |
| Production approval | None: the merge to `main` is the approval | [Q2] |
| Post-deploy verification | Smoke test of the live site and the `articles` function | [Q3] |

This is continuous deployment to production. AI-DLC's default is a staging deploy on merge with a manually approved production deploy. You chose otherwise for this project, which the default allows as a team decision. What makes it safe enough for this slice:

- every merge has already passed lint, type check, the 80% coverage floor, the browser e2e and accessibility tests, and the database tests;
- the site is read-only for anonymous visitors, and only published rows are exposed;
- Netlify keeps every previous deploy, so the frontend can be rolled back in seconds;
- the GitHub `production` environment is already in place, so you can add a required reviewer later without changing code.

## Strategy type

**Atomic replace (recreate)** for both parts:

- **Frontend:** Netlify publishes the new deploy atomically. Requests switch from the old immutable deploy to the new one all at once. There is no canary or traffic split.
- **Backend:** migrations apply forward-only, then the function is redeployed. They run before the frontend publishes, so the new frontend never meets an old schema.

Canary or blue/green isn't warranted at this traffic level and with one read-only route.

## Database migration rules

- Migrations must be **backward compatible** with the frontend that is currently live, because the schema changes a few seconds before the new frontend goes live. Add columns as nullable or with defaults. Rename or drop in a later release, after nothing reads the old column (expand, then contract).
- Migrations are forward-only. A rollback is a new corrective migration, never an edit to an applied one.

## Abort conditions

The run stops, and nothing later in the sequence happens, when:

- any gate job fails, in which case nothing deploys;
- `supabase db push` fails, in which case the function and frontend are not deployed;
- the function deploy fails, in which case the frontend is not deployed;
- the smoke test fails after publish, in which case the run is red and the rollback runbook applies.

## Health checks

The smoke test is the deploy health check. Ongoing health metrics and error-rate monitoring belong to Observability Setup, later in this plan.
