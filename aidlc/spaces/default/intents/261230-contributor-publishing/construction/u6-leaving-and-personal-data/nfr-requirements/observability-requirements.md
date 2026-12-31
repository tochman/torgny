# How We See That It Works: Leaving and Personal Data (U6)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The monitor already checks the database, the server functions, the public pages and the queues for e-mail.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.116 | The monitor asks `access` whether something should have been deleted more than 26 hours ago, and opens an issue if so. It looks at what is left, not only at whether the job ran | Database test just before and after 26 hours, for a text, a person and an account |
| NFR7.117 | The monitor opens an issue of its own when it cannot be known whether Fulcrum uses an account, with where to read what to do | Database test. The check is run by hand once after the release |
| NFR7.118 | Each night's step leaves a row with when it began, when it succeeded and how many were deleted, for 90 days | Database test |
| NFR7.119 | A deletion that fails is in the database's log with the id and the reason, and no text, name or address | Database test that makes one fail |
| NFR7.120 | The release is stopped as failed if `access` does not answer `status` after the deploy | The step in `ci.yml` |

## What Is Measured

| What | Goal | Alert |
|---|---|---|
| Deletions done within a day of when they are due | 99% over 30 days | After 26 hours, by the monitor |
| Requests to Torgny about personal data that are answered within a month | All | Kept in the mailbox, looked at by the person who answers |

## Assumptions & Open Questions

None.
