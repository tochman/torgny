# How It Is Kept Fast: Getting In (U2)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Solutions

| ID | Solution |
|---|---|
| NFR7.17 | `access` answers `forgot` when the form of the request has been checked. The rest is done afterwards. Nothing is waited for before the answer |
| NFR7.18 | One call to the database that reads two small tables |
| NFR7.19 | `tool_me` also says whether the terms are missing. No new call when somebody signs in |
| NFR8.4 | The page has its own part of the code, which is loaded when it is opened. It has no pictures |
| NFR8.5 | The text is in that part, and in the part of the tool that shows the terms. The architecture test follows what the front page loads |

Times are written in the log by `access` and looked at after the release (NR R-08). The tests show the order, not the speed: the answer to `forgot` comes while the look-up is still held.

## Assumptions & Open Questions

None.
