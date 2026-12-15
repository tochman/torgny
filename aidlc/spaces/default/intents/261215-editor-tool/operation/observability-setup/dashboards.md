# Dashboards

No new dashboard. For the editor tool, look here:

| What | Where |
|---|---|
| Whether the sign-in form shows | GitHub, Actions, **Monitor**: the line `render /redaktion` |
| Failed sign-ins and the sign-in service | Supabase, Logs, Auth |
| Failed calls from the tool | Supabase, Logs, API: paths with `/rpc/editorial_` and a status of 400 or above |
| Failed image uploads | Supabase, Logs, Storage |
| What was published, when and by whom | The query in `log-queries.md` |

Availability, function traffic, loading speed and releases are where they were: see `261215-finish-partial-stories/operation/observability-setup/dashboards.md`.
