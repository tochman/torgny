# Anomaly Detection

**No automated anomaly detection in this slice.** With no readers yet and an empty article table, there is no baseline traffic to detect anomalies against. The fixed-threshold monitor (alarms.md) covers outright failure and slow responses.

## What we watch by hand meanwhile (weekly review in dashboards.md)

| Signal | Normal | Investigate when |
|---|---|---|
| Monitor failures | 0 per week | any failure without an explanation |
| Function latency p95 | below 1,000 ms (first sample 1,112 ms from a US runner) | p95 above 900 ms, or a sustained rise week on week |
| Function error logs | none | any `error` line |
| Function invocations | about 96 per day from the monitor alone | a sudden spike (scraping or abuse) or a drop to zero (calls failing in the browser) |

## When to add it

Once there is real traffic (after launch), add rate-based alerts on function invocations and 4xx/5xx ratios: Supabase metrics via its Prometheus endpoint into Grafana, or an external uptime/APM service with baseline anomaly alerts.
