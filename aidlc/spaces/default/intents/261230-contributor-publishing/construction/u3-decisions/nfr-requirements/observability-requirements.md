# How We See That It Works: Decisions (U3)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The monitor already checks that the database and the public pages answer.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.46 | Every decision can be followed afterwards in the records, and every publication also in today's list of events for the article | Database test |
| NFR7.47 | A write that the guard in the database stops is an error in the database's log, with a code and the id of the article | Database test of the error |

## What Is Measured

| What | Goal | Alert |
|---|---|---|
| The database answers editors and contributors | 99.5% over 30 days | The monitor, as today |
| Published texts whose profile is hidden | None | The test in CI. The guard makes it impossible to publish without a visible time |

## Assumptions & Open Questions

- No new alert is needed. A decision that fails is seen at once by the person who makes it.
