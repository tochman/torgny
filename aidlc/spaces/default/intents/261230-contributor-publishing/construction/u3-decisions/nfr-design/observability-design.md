# How We See That It Works: Decisions (U3)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 to R-06 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.46 | A record for each step, written in the same function. Publishing also writes today's event for the article |
| NFR7.47 | The guard raises an error with a fixed sentence, a code and the id. Supabase keeps it in the database's log |

The monitor needs no change. The public list of writers that it already opens goes through the new policy, so an empty list would be noticed as today.

## Assumptions & Open Questions

None.
