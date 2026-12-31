# How We See That It Works: After the Decision (U5)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The monitor already checks the database, the server functions, the public pages and the contact form's queue.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.88 | The monitor asks the function `mail` whether an e-mail has waited for more than two hours, and opens an issue if one has. The issue has no names, addresses, headlines or numbers | Database test just before and after two hours. The check is run by hand once after the release |
| NFR7.89 | The same check shows that the function answers at all | As above |
| NFR7.90 | Each attempt is logged with the e-mail's id and "sent" or a code. An e-mail that is given up after three days is logged as such | Unit test that catches the log |
| NFR7.91 | The release is stopped as failed if the function `mail` does not answer after the deploy | The step in `ci.yml` |
| NFR7.92 | The record of the nightly cleaning counts the files from both storages together | Database test |

## What Is Measured

| What | Goal | Alert |
|---|---|---|
| E-mails sent within an hour of the decision | 99% over 30 days | After two hours, by the monitor |
| Errors from the function `mail` | Fewer than 1 in 100 requests | Looked at in the log |
| E-mails that were given up after three days | None | The monitor has raised an issue long before |

The rows that are kept for 30 days show when each e-mail was made and sent, which is enough to work out the first line.

## Assumptions & Open Questions

- [assumption] An e-mail that the mail service has taken counts as sent. Torgny does not see whether it reached the person's inbox.
