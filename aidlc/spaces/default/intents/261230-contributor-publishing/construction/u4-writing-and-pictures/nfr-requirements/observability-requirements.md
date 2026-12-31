# How We See That It Works: Writing and Pictures (U4)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The monitor already checks that the database, the server functions and the public pages answer.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.64 | The monitor asks for a picture that does not exist, and expects the answer that it does not exist from the function itself and not from the site. This shows that the address leads to the right place | Run by hand once after the release, as the other checks |
| NFR7.65 | The monitor opens an issue when the cleaning has not succeeded for 3 days | Database test of the answer that the monitor reads |
| NFR7.66 | Each run of the cleaning is recorded with its time, how many files it deleted, and whether it succeeded | Database test |

## What Is Measured

| What | Goal | Alert |
|---|---|---|
| The address for pictures answers | 99.5% over 30 days | The monitor, three tries in a row |
| Errors from the function for pictures | Fewer than 1 in 100 requests | Looked at in the log |
| Nights with a successful cleaning | At least 28 of 30 | After 3 days without one |

## Assumptions & Open Questions

None.
