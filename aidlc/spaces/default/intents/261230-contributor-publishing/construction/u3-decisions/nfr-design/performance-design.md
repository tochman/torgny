# How It Is Kept Fast: Decisions (U3)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 to R-06 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.30 | Each decision is one call to the database that locks three rows and writes at most five |
| NFR7.31 | An index on the records by text and time, and one on texts by state. The list of what has left is read 20 at a time, from the time and id of the last one |
| NFR7.32 | The page asks for the two lists in two calls, and shows the first as soon as it is there |
| NFR8.6 | The policy compares one column with the clock. The site's function makes the same calls as today |

As in the earlier parts, the speed is looked at in the log after the release. The tests check the number of calls and that the lists use the indexes.

## Assumptions & Open Questions

None.
