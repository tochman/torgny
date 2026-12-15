# Service levels

The targets are unchanged. Only the availability check is wider [Q1].

| Service level | Target | Window | How it is measured |
|---|---|---|---|
| Availability | 99.5% of monitor runs succeed | 30-day rolling | `Monitor`, every 15 minutes. A run now covers five pages, the rendered homepage and five function calls |
| Response time | p95 under 1,000 ms | 30-day rolling | The monitor's `home` call |
| Loading speed | Largest contentful paint at most 2.5 s, layout shift at most 0.1 | Every change | Lighthouse in CI |

## Error budget

About 14 failed runs per 30 days, out of about 2,880. Alerts start at the first failed run, well before the target is missed.
