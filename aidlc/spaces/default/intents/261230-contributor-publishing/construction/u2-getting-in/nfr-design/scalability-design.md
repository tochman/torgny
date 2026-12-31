# How It Handles Many at Once: Getting In (U2)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Solutions

| ID | Solution |
|---|---|
| NFR7.20 | The contributor is locked, and the table allows one row for each person and version. The second call finds the row and answers `accepted` |
| NFR9.7 | Counting takes the one lock that e-mails already have. Links get their time from the clock when the lock is held, so they always have an order. An e-mail that has been sent stops only links that are older, so the newest link that was sent always works |

## When to Think Again

- `limit` for passwords is in the log more than once in a week.

## Assumptions & Open Questions

None.
