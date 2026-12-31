# How It Is Watched: Getting In (U2)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 and so on are findings from the review of the NFR design.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| The page with the terms opens with its own title | `monitor.yml` | Three tries in a row fail | People must be able to read what they are asked to accept |
| Outcome and time of `forgot` | The log of `access` | None | Used to look into a fault |
| `limit` for a password | The log, as an error | More than once in a week | The number is raised, or somebody is misusing the page |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| "the terms failed" | The check fails three times, 10 seconds apart | As for the other pages | The GitHub issue `monitor-alert` |
| An e-mail for a new password was not sent | None | Low | Only the log. The page has told the person where to write |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Checks by the monitor that succeed, the terms included | 99.5% | 30 days in a row |

## Logs & Tracing

`forgot` writes two lines: one when it has answered and one when the work is done. Neither has an address.

## What to Do When It Fails

These lines are added to the section "Invitations and sign-in" in `supabase/README.md`:

| What you see | What to do |
|---|---|
| Somebody gets no e-mail for a new password | Look for `forgot` in the log. `no_access`: the address has no access, or is not the one the account has now. `limit`: wait until the next day. `not_sent`: look at the code, as for invitations |
| Somebody is asked for the terms again and again | The site and the database have different versions. The latest release did not finish |
| The terms must be changed | How to do it, with both languages, the version, and whether everybody must accept |
| The test person tries a link | Use a private window, so that nobody's unsaved text is lost |

## Assumptions & Open Questions

None.
