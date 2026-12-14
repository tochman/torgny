# Health Check Report — Implement the Torgny design

Checked 2026-12-14 about 19:55 UTC, after release 2.

| Check | Expected | Actual | Status |
|---|---|---|---|
| Site reachable | HTTP 200 on every page type | 200 on `/`, section, contributor list, profile, article | Healthy |
| Published deploy | the pipeline's latest | pipeline deploy 19:51 (`fe3a2f7`); Netlify's own builds off | Healthy |
| Function availability | 200 on every action, 404 on unknown slug | as expected | Healthy |
| Function latency | p95 < 1,000 ms (NFR4) | single calls 0.16–0.51 s from Europe | Healthy (monitor measures p95 over time) |
| Database migrations | both new migrations applied | applied in CI run 49373331350 | Healthy |
| Public access is read-only | anon cannot insert; drafts invisible | insert into `ads` refused (401); anon query for unpublished articles returned `[]` | Healthy |
| Sample content | every homepage slot filled; original article untouched | 7 of 7 slots filled; original article served with its contributor | Healthy |
| Old-version compatibility | `get` still returns `author_name` | yes | Healthy |
| Production monitor | `.github/workflows/monitor.yml` still runs every 15 minutes | unchanged; covered in Observability Setup | Healthy |

## Rollback readiness

The previous Netlify deploys and the previous function source are available (`rollback-runbook.md`). The schema change is additive, so a rollback of the function or frontend needs no database change.
