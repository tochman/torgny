# How It Is Watched: Leaving and Personal Data (U6)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Something should have been deleted | `monitor.yml` asks `access` | More than 26 hours ago | The policy promises it |
| It is uncertain whether Fulcrum uses an account | The same call | Any | Personal data stays until somebody has looked |
| `access` answers | The same call | Three tries in a row fail | No invitations or new passwords |
| The policy is there, in the new version | `monitor.yml`, as for the terms | Three tries in a row fail | Contributors must be able to read it |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| "a deletion of personal data is late" | See above | Look at it the same day | The GitHub issue `monitor-alert` |
| "it is uncertain whether an account is used in Fulcrum" | See above | Within a week. Nothing is lost | The same issue |
| "function access failed" | As today | The same day | The same issue |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Checks by the monitor that succeed | 99.5% | 30 days in a row |

## Logs & Tracing

`access` logs one line for each account, with the person's id and "deleted", "kept" or a code, and one when the run is over. The database logs each text or person that failed, with the id and the database's code. Neither has a name, an address or a headline. `editorial.cleaning_runs` has one row for each step and night.

## What to Do When It Fails

These lines are added to `supabase/README.md`, with the questions to the database written out:

| What you see | What to do |
|---|---|
| A deletion is late | Look at the latest rows in `editorial.cleaning_runs`. One without a time for success has a line in the database's log, with the id and the reason |
| No new rows | The jobs do not run. Look at them in Supabase, and start one by hand |
| Only accounts are late | Look at the log of `access` |
| An account is uncertain | Fulcrum's tables have changed. Look at them, and correct the function in a new migration. Until then nothing is deleted |
| Something must not be deleted tonight | The statement that stops the three jobs, and the one that starts them |
| Access was removed by mistake | "Ge tillbaka tillgång" in the list. After 30 days the unpublished texts are gone |

## Assumptions & Open Questions

None.
