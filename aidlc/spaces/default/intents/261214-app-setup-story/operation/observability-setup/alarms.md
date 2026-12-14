# Alarms

Implemented in `.github/workflows/monitor.yml` (runs every 15 min, plus manual `workflow_dispatch`). Routing goes to GitHub issues [Q4].

| Alarm | Condition | Severity | Action | Routing |
|---|---|---|---|---|
| **Production down** | any check fails after 3 attempts over about 30 s: `/` or `/articles/monitor-check` not 200 with app shell, or the `articles` function not 200; also fires if the probe job errors | High (P2: site or reads unavailable) | opens issue "Production down: torgny.netlify.app" labelled `monitor-alert`, assigned to the repo owner; each further failed check adds a comment | GitHub issue → GitHub email/mobile notification to the owner |
| **Recovered** | first passing check while a `monitor-alert` issue is open | Info | comments "Recovered" with the time, and closes the issue | same issue |
| **Function slow** | function `time_total` > 1,000 ms on the passing attempt | Low (warning) | `::warning::` annotation on the run, no issue | visible in the Actions run list; reviewed weekly (slo-config.md) |
| **Deploy broken** | the deploy pipeline's smoke step fails (ci.yml) | High | the CI run fails, and GitHub notifies the pusher | GitHub Actions failure email |

## Escalation

1. The repository owner (tochman) gets the issue notification. This is the only escalation path today, so add a second person here when the team grows.
2. Follow `aidlc/spaces/default/intents/261214-app-setup-story/operation/deployment-pipeline/rollback-runbook.md` (linked from every alert issue).
3. Platform status if the cause is upstream: https://www.netlifystatus.com, https://status.supabase.com.

## Verified

- Run 49323866043 (manual, 2026-12-14): probe passed, the alert job ran, no issue was opened, and the latency warning fired at 1,112 ms.
- Failure path tested locally against a non-existent site and a wrong key: the probe exits 1 with `availability=down` and a detail naming every failed check.
