# How We See That It Works: First Slice (U1)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Solutions

| ID | Solution |
|---|---|
| NFR7.14 | One more check in `monitor.yml`, for a link that does not exist. It expects `invalid` |
| NFR7.15 | One line for each call when it is finished |
| NFR7.16 | Failures are turned into codes in the shared code for e-mail and accounts |

## The Line in the Log

`[access] use done contributor=<id> ms=840`

| Part | Values |
|---|---|
| Action | `invite`, `resend`, `open`, `use` |
| Outcome | The words in the contract, or `failed` with a code |
| Contributor | The id, when it is known |
| ms | The time in milliseconds |

## Goals and Alerts

| What | Goal | Alert |
|---|---|---|
| The check of `access` | 99.5% over 30 days | An issue on GitHub, as for the other checks |
| Its time | 95 of 100 within 1 second | As above, with today's limit |

After the release, `ci.yml` also checks that an invitation without a sign-in is refused (NR R-05).

## Assumptions & Open Questions

None.
