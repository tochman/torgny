# How We See That It Works: First Slice (U1)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. Today a monitor checks the site twice a day and opens an issue on GitHub when something is wrong. The first slice uses the same one.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.14 | The monitor asks `access` about a link that does not exist, and expects `invalid`. That shows that the function and the database work, without an e-mail or an account | A run of the monitor by hand after the release |
| NFR7.15 | `access` writes one line for each call: the action, the outcome, the time it took and the id of the contributor when there is one | Unit test of the log |
| NFR7.16 | A failure from Resend or the account service is logged with a code, such as `http_422` or `unreachable` | Unit test |
| NFR4.5 | No line in the log has personal data or a text (see NFR4.1) | The same test |

## What Is Measured

| What | Goal | Alert |
|---|---|---|
| The monitor's check of `access` succeeds | 99.5% over 30 days | An issue after three failed tries in a row, as for the other checks |
| Its answer | Within 1 second for 95 of 100 | As for the function `articles` today |
| Invitations that were not sent | None | The editor sees it at once, so there is no alert |

No dashboard and no tracing are built. The logs in Supabase are enough for this size.

## Assumptions & Open Questions

None.
