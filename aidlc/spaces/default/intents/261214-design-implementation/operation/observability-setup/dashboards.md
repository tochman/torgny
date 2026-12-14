# Dashboards

No custom dashboard; the views listed in the app setup work still apply (`261214-app-setup-story/operation/observability-setup/dashboards.md`). Changes for this release:

| Signal | Where to look | Change |
|---|---|---|
| Availability | GitHub → Actions → **Monitor**, run summary | the summary now lists each failed page, render or function check by name |
| Function latency | Monitor run summaries (`home`); Supabase → Edge Functions → `articles` → **Metrics** | latency is now the `home` action; Supabase shows every action together |
| Loading speed | GitHub → Actions → **CI** → `Core Web Vitals (Lighthouse, mobile)` job; reports under the job's artifacts | new: LCP and CLS per page type on every change |
| Deploys | GitHub → Actions → **CI** (`deploy`); Netlify → Deploys | Netlify's own builds are off: every production deploy is a pipeline deploy with no commit title |

## Weekly review (5 minutes)

As before, plus: check the last merge's Lighthouse job for LCP creeping towards 2.5 s (the article page is closest, about 2.3 s).
