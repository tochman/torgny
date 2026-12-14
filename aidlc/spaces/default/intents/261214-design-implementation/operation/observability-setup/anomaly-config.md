# Anomaly Detection

**Still no automated anomaly detection**: the readers are the sample content's readers, so there is no traffic baseline. The fixed-threshold monitor covers outright failure, blank renders and slow responses.

## What to watch by hand (weekly)

| Signal | Normal | Investigate when |
|---|---|---|
| Monitor failures | 0 per week | any failure, especially `homepage did not render` |
| `home` latency p95 | below 1,000 ms (single call 0.51 s from Europe) | p95 above 900 ms, or rising week on week |
| Function invocations | about 384 per day from the monitor alone (4 calls per run) plus readers | a spike (scraping) or a drop to the monitor's own baseline (browsers failing to call it) |
| Lighthouse LCP in CI | homepage about 1.8 s, article about 2.3 s, section about 0.8 s | any page above 2.2 s, before it breaks the 2.5 s gate |
| Production deploys | only pipeline deploys | any Netlify deploy with a commit title (Netlify's own builds were turned back on) |
