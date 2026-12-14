# SLO / SLI Configuration

The targets are unchanged from the app setup work (NFR4). Only the SLIs change, to cover what this release added [Q1, Q2].

| SLO | Target | Window | SLI (how it's measured) |
|---|---|---|---|
| **Availability** | 99.5% of monitor checks succeed | 30-day rolling | Share of `Monitor` workflow runs (every 15 min) whose `Probe production` job succeeded. A check succeeds when all of these pass, each within 3 attempts about 10 s apart: the app shell on `/`, `/articles/monitor-check`, `/eu` and `/skribenter/bart-ketling`; **the homepage renders a headline in headless Chrome**; the `articles` function returns 200 for `home`, `list`, section `eu` and `contributor` |
| **Function latency** | p95 < 1,000 ms | 30-day rolling | `time_total` of the monitor's `home` call (the heaviest action: seven homepage slots in one response), logged per run as `function home: HTTP 200 in <n> ms` |
| **Loading speed** (NFR3) | LCP ≤ 2.5 s, CLS ≤ 0.1 on homepage, article, section | per change | Lighthouse mobile in CI on every pull request and merge; a breach fails the build. Not measured in production: NFR8 rules out real-user analytics |

## Error budget

Unchanged: about 2,880 checks per 30 days; 0.5% ≈ 14 failed checks ≈ 3.6 hours of detected downtime. A failed render now spends budget too, which is the point: a blank site is down for readers.

## Measurement notes

- Latency moved from `list` to `home`, so expect higher numbers than before (single calls from Europe: `home` 0.51 s, `list` 0.25 s on 2026-12-14). The 1,000 ms budget is unchanged; the runner location caveat from the app setup work (US runners, Stockholm database) still applies.
- The render check adds about 15–30 s per run (headless Chrome is preinstalled on GitHub's Ubuntu runners; no new dependency).
