# How We See That It Works: Getting In (U2)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Solutions

| ID | Solution |
|---|---|
| NFR7.27 | Two lines: `forgot received` and `forgot sent`, `forgot no_access`, `forgot limit` or `forgot not_sent (code)`. The last ones have the time the work took |
| NFR7.28 | `limit`, `not_sent` and everything unexpected are written as errors |
| NFR7.29 | The address of the terms is added to the pages that the monitor opens. It is added in the release, since the page does not exist before that |

The monitor's own question to `access` about a link that does not exist still shows that the function and the database work. It does not ask for a password, since that would use the limit or need a real address.

## Assumptions & Open Questions

None.
