# How It Is Kept Fast: First Slice (U1)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Solutions

| ID | Solution |
|---|---|
| NFR7.1 | The shared time limit of 15 seconds around every call in `src/resources/`, as in the editor tool |
| NFR7.2 | A signal that stops the call after 10 seconds |
| NFR7.3 | A goal, not a condition for the build. `access` logs the time of each call, and the times are looked at after the release (NR R-06) |
| NFR7.4 | The lists give no body. There is an index for each list: a contributor's texts by time, and records by time |
| NFR8.1, NFR8.3 | Three separate parts are loaded when needed: the entrance, the pages for contributors and those for editors. The architecture test follows what each one imports |
| NFR8.2 | Nothing is added to the public pages |

## Time for Each Step

| Call | Steps | At most |
|---|---|---|
| Invite | Database, e-mail, database | About 12 seconds |
| Choose a password | Database, account, database | About 12 seconds |
| Save, submit, lists | Database | A few hundred milliseconds normally |

Nothing is saved for later use (cached). Every page shows what the database says now.

## Assumptions & Open Questions

None.
