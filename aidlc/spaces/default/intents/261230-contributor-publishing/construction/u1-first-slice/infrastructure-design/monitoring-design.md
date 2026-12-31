# How It Is Watched: First Slice (U1)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 and so on are findings from the review of the NFR design. The monitor in GitHub Actions that runs twice a day gets one more check. Nothing else is new.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| `access` answers `invalid` to a link that does not exist | `monitor.yml` | Three tries in a row fail | Shows that the function and the database work, without an e-mail or an account |
| Time for that answer | `monitor.yml`, in the output of the run | 1 second is the goal. It is noted and gives no alert | Slowness is seen before people complain |
| Outcome and time of each call | The log of `access` in Supabase | None | Used to look into a fault |
| `limit` as an outcome | The log | More than once in a week | Then the number is raised |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| "function access failed" | The check fails three times, 10 seconds apart | As for the other functions | The GitHub issue `monitor-alert`, assigned to the owner of the repository |
| An invitation was not sent | At once | Low | The editor sees it in the list, with "Försök igen" |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Checks by the monitor that succeed, `access` included | 99.5% | 30 days in a row |
| Answers from `access` within 1 second | 95%, a goal only | 30 days in a row |

## Logs & Tracing

- `access` writes one line for each call, as described in `observability-design.md`. Supabase keeps the lines for as long as the plan allows, as for the other functions.
- The log has ids and codes, and never names, addresses, texts or links.
- There is no dashboard and no tracing.

## What to Do When It Fails

A section "Invitations and sign-in" is added to `supabase/README.md`:

| What you see | What to do |
|---|---|
| The monitor reports `access` | Look at the function's log. If the latest release caused it, take the function back |
| `http_401` or `http_403` in the log | The key to Resend is wrong or has been changed |
| `http_429` in the log | The daily limit at Resend is reached, perhaps by Fulcrum |
| `limit` | Torgny's own limit of 20 is reached |

## Assumptions & Open Questions

None.
