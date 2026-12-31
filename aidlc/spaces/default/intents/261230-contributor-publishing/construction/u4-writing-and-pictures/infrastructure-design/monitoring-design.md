# How It Is Watched: Writing and Pictures (U4)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-04 are the findings from the review of the NFR design, in the order they stand there.

## Metrics & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| `/bilder/` leads to the function | `monitor.yml` | Three tries in a row fail | Otherwise the site answers with a page, and every contributor's picture is missing |
| The cleaning is late | `monitor.yml` asks `pictures` | No success for 3 days | Files that should be gone are still stored |
| Requests to `pictures` that fail | The function's log | More than 1 in 100 | Readers miss pictures |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| "address for pictures failed" | See above | As for a page that does not open | The GitHub issue `monitor-alert` |
| "cleaning of pictures is late" | See above | Look at it within a week | The same issue |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Checks by the monitor that succeed | 99.5% | 30 days in a row |
| Nights with a successful cleaning | 28 of 30 | 30 days in a row |

## Logs & Tracing

`pictures` logs a fault with a code, and each cleaning with a number. It never logs an address. Each run of the cleaning has a row in the database.

## What to Do When It Fails

These lines are added to `supabase/README.md`:

| What you see | What to do |
|---|---|
| Contributors' pictures are missing on the site | Open `/bilder/` with a made-up name. If the header `X-Torgny-Pictures` is missing, the rule in `netlify.toml` or the function's deployment is wrong. If it says `failed`, look at the function's log |
| One picture is missing | The article must be public and use the picture, and the picture must belong to that article |
| The cleaning is late | Look at the last rows of the runs and in the log. It can be started by hand |
| Somebody asks for a published picture to be removed at once | Take it out of the article and publish the change. It is gone within 5 minutes, and the file after the next cleaning if no kept version uses it |

## Assumptions & Open Questions

- [assumption] A kept version of an article can still use a picture that readers no longer see. The file is then kept too, closed to readers. An administrator who must remove it for good does as the instructions for personal data say, which are written in the last part.
