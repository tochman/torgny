# How We See That It Works: Getting In (U2)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The monitor of the first slice already checks that `access` and the database answer.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.27 | `forgot` writes one line when it has answered and one when the work afterwards is done, with a code for how it went: `sent`, `no_access`, `limit` or a failure | Unit test of the log |
| NFR7.28 | A failure or a reached limit is written as an error, so that it can be found | Unit test |
| NFR7.29 | The monitor also opens the page with the terms | A run of the monitor |
| NFR4.9 | `no_access` is written without anything that tells whom it was about | The same test as NFR4.6 |

## What Is Measured

| What | Goal | Alert |
|---|---|---|
| The page with the terms opens | 99.5% over 30 days | As for the other pages |
| E-mails for a new password that failed | None | The log only. The person asks again |

## Assumptions & Open Questions

None.
