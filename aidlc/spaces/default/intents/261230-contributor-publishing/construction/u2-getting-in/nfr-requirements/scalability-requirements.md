# How Much It Must Handle: Getting In (U2)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The sizes from the first slice still apply: fewer than 50 contributors in the first year.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.20 | Accepting the terms twice at the same moment gives one row | Test in CI with two calls at once |
| NFR9.7 | Ten people who ask for a new password at the same moment, for the same account, cause at most 3 e-mails, and only the last link works | Test in CI |

## Expected Size

| What | First year |
|---|---|
| Versions of the terms | Fewer than 5 |
| Accepted versions | Fewer than 250 rows |
| E-mails for a new password | Fewer than 2 a day |

## Assumptions & Open Questions

None.
