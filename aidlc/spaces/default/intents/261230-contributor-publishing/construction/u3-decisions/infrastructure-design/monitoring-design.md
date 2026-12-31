# How It Is Watched: Decisions (U3)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-07 are the findings from the review of the NFR design, in the order they stand there.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| The profile `bart-ketling` opens, as a page and from the function | `monitor.yml`, as today | Three tries in a row fail | The new rule must not hide those who are visible |
| How many texts wait | Inkommet | None | The number is in the menu |
| Refused writes | The database's log | Any | Something tried to go around the rules, or there is a fault in the code |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| "function contributor failed" | As today | As today | The GitHub issue `monitor-alert` |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Checks by the monitor that succeed | 99.5% | 30 days in a row |

## Logs & Tracing

A decision is followed in the records. The log of the database has only refused writes and faults, without texts or names.

## What to Do When It Fails

These lines are added to `supabase/README.md`:

| What you see | What to do |
|---|---|
| A published text shows no writer, or a profile is missing on the site | Look at `visible_from` for the profile. It must have passed. The function that works it out can be run again |
| An editor is told that the decision does not count | It is as it should be. The records say who decided |
| "This article belongs to a contributor" in the log | A function tried something that is not allowed. Look at which one, and what the guard says |

## Assumptions & Open Questions

None.
