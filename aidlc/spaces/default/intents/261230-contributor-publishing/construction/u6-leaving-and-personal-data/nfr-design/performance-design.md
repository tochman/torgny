# How It Is Kept Fast: Leaving and Personal Data (U6)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. NR R-01 to R-10 are findings from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.109 | The person's texts are found by an index on whose they are. Taking 20 back is 20 small changes in one step |
| NFR7.110 | One text or person for each saved step. The test of the whole chain saves a text while a night's run of 100 goes on, and fails if any save takes more than 1 second (NR R-02) |
| NFR7.111 | Two a second is enough, and each is a few changes by key |
| NFR7.112 | The new state is worked out from rows that the lists already read |
| NFR8.9 | The page for the policy is loaded when it is opened (NR R-08). The new parts of the tool are in the tool's own code |

## Assumptions & Open Questions

None.
