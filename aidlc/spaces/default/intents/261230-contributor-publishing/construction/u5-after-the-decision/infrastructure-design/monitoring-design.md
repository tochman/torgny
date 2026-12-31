# How It Is Watched: After the Decision (U5)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-03 are the findings from the review of the NFR design, in the order they stand there.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| An e-mail about a text waits | `monitor.yml` asks `mail` | More than two hours | Somebody does not know what was decided |
| `mail` answers | `monitor.yml` | Three tries in a row fail | No e-mail about texts is sent |
| The cleaning of pictures is late | Today's check | No success for 3 days | It now also covers editors' pictures |
| Attempts that fail | The function's log | More than 1 in 100 | Shows a fault before e-mails are given up |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| "an e-mail about a text has waited more than two hours" | See above | Look at it the same day. After three days the e-mail is given up | The GitHub issue `monitor-alert` |
| "function mail did not answer" | See above | The same | The same issue |

The monitor runs twice a day, so an alert comes at most about 14 hours after the decision, well before the three days have passed.

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Checks by the monitor that succeed | 99.5% | 30 days in a row |
| E-mails sent within an hour of the decision | 99%, an aim that is looked at after an alert | The rows of the last 30 days |

## Logs & Tracing

`mail` logs one line for each attempt, with the row's id and "sent" or a code, and one line when a run is over, with a number. It never logs an address, a name or a headline. An e-mail that was given up has the time and the latest code in its row.

## What to Do When It Fails

These lines are added to `supabase/README.md`, with the questions to the database written out:

| What you see | What to do |
|---|---|
| An e-mail has waited | Look at the codes of those that wait. They mean the same as for the contact form |
| No code, and 20 were sent in the last day | The limit is reached. They are sent when there is room |
| `http_429` | Resend's limit is reached, perhaps by Fulcrum |
| `mail` does not answer | Look at the function's log, and at whether the latest release deployed it |
| The fault is corrected | Start the job by hand, or wait for the next hour |
| An e-mail was given up | It is not sent again. The contributor sees what was decided in the tool. Write to the person if it is important |

## Assumptions & Open Questions

None.
