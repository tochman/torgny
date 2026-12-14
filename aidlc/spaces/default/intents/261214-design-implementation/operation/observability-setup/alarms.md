# Alarms

Implemented in `.github/workflows/monitor.yml`. Routing, severities and escalation are unchanged from the app setup work (`261214-app-setup-story/operation/observability-setup/alarms.md`); the conditions are wider [Q1, Q2].

| Alarm | Condition | Severity | Action | Routing |
|---|---|---|---|---|
| **Production down** | any check fails after 3 attempts: a page (`/`, article route, `/eu`, contributor page) not 200 with the app shell; **the homepage renders no headline in headless Chrome**; or the function's `home`, `list`, section or `contributor` action not 200. Also fires if the probe job errors | High (P2) | opens or comments on the `monitor-alert` issue; the detail names each failed check (for example `homepage did not render (no headline)`) | GitHub issue → owner notification |
| **Recovered** | first passing check while an alert issue is open | Info | comments and closes the issue | same issue |
| **Function slow** | `home` call over 1,000 ms on its passing attempt | Low (warning) | `::warning::` on the run | Actions run list, weekly review |
| **Deploy broken** | the deploy pipeline's smoke step fails | High | CI run fails | GitHub Actions email |

## What the render check catches

The incident of 2026-12-14: Netlify published builds without `VITE_SUPABASE_*`. Every page returned 200 with the app shell, so the old checks passed while readers saw an error. The render check runs the app and requires the homepage headline, which only appears once the function call succeeds.

Tested locally on 2026-12-14: against https://torgny.netlify.app it finds the lead headline; against a page with an empty `#root` it finds none, so the check fails.

## Escalation

Unchanged: repository owner → rollback runbook (`261214-design-implementation/operation/deployment-pipeline/rollback-runbook.md` for this release) → Netlify and Supabase status pages. Every alert issue still links the app setup runbook; both runbooks apply.
