# SLO / SLI Configuration

Decided in this stage [Q1]. The requirements set no earlier targets.

| SLO | Target | Window | SLI (how it's measured) |
|---|---|---|---|
| **Availability** | 99.5% of monitor checks succeed | 30-day rolling | Share of `Monitor` workflow runs (every 15 min) whose `Probe production` job succeeded. A check succeeds when `/` and the SPA route serve the app shell AND the `articles` function returns 200, each within 3 attempts over about 30 s |
| **Function latency** | p95 < 1,000 ms | 30-day rolling | `time_total` of the monitor's `POST /functions/v1/articles {"action":"list"}`, logged per run as `function list: HTTP 200 in <n> ms` |

## Error budget (availability)

- Checks per 30 days: about 2,880 (every 15 min). GitHub may delay or skip scheduled runs under load, and a skipped run counts as neither good nor bad.
- 0.5% budget ≈ **14 failed checks ≈ 3.6 hours** of detected downtime per 30 days.

## Alerting relative to the SLO

- **Page-level alert:** the first failed check opens an issue (see alarms.md). One failed check spends 1/14 of the monthly budget, so the alert fires long before the SLO is breached.
- **Latency:** a single slow sample raises a run warning, not an issue. Compute p95 weekly with the query in log-queries.md, and open a ticket by hand if p95 is above 900 ms (90% of target, so there is time to act before the 1,000 ms SLO is breached).

## Measurement caveats

- GitHub-hosted runners are mostly in the US, and the Supabase project is in Stockholm. Measured latency includes about 100–150 ms of transatlantic round trip plus any edge-function cold start. The first sample (run 49323866043) was 1,112 ms. If p95 stays above target because of probe location rather than real reader experience, either move the probe nearer Europe (an external uptime service) or restate the SLI.
- GitHub disables scheduled workflows after 60 days with no repository activity. A push or a manual run re-enables them.
- Availability as seen by the probe does not cover Netlify CDN regions other than the one the runner reaches.
