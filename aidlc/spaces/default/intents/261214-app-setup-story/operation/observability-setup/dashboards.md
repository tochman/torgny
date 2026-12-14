# Dashboards

No custom dashboard is built in this slice. The deployed stack (Netlify, Supabase, GitHub Actions) already provides the views below, and they cover the golden signals for a single read-only page.

| Signal | Where to look | What it shows |
|---|---|---|
| Availability (SLI) | GitHub → Actions → **Monitor** workflow | pass/fail of every 15-minute check, with the run summary showing availability, latency and detail |
| Function latency | Monitor run summaries; Supabase → Edge Functions → `articles` → **Metrics** | per-check latency; invocation count, execution time and error rate per function |
| Errors | Supabase → Edge Functions → `articles` → **Logs** (filter level `error`); open `monitor-alert` issues | handler errors (logged by the 500 path) and failed checks |
| Traffic | Netlify → Site → **Analytics** (if enabled) / Supabase function invocations | page requests; article reads (function calls) |
| Saturation | Supabase → Project → **Reports** (database CPU, connections) | relevant only once traffic grows |
| Deploys | GitHub → Actions → **CI** (`deploy` job), Netlify → Deploys | what changed and when, for correlating with incidents |

## Weekly review (5 minutes)

1. Monitor workflow: count failed runs in the last 7 days (log-queries.md).
2. Latency p95 from the same query: if it is above 900 ms, investigate.
3. Supabase function logs: any `error` lines.
4. Close or act on any open `monitor-alert` issues.

A real dashboard (for example Grafana, or Supabase's Prometheus metrics endpoint) is worth adding once there are readers and more than one function.
