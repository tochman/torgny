# Dashboards

No new dashboard. The views in `261214-design-implementation/operation/observability-setup/dashboards.md` still apply:

| What | Where |
|---|---|
| Availability and response time | GitHub, Actions, **Monitor**: the summary of each run |
| Function traffic and errors | Supabase, Edge Functions, `articles` |
| Loading speed | GitHub, Actions, **CI**: the Core Web Vitals job |
| Releases | GitHub, Actions, **CI**: the deploy job |

The new checks appear in the monitor's log as `page /sverige` and `function filters`.
