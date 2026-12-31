# How Much It Must Handle: Decisions (U3)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The sizes from the first slice still apply: fewer than 50 contributors in the first year.

## People at the Same Moment

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.33 | Two editors who decide about the same text at the same moment give one decision and one record. The other is told what was done | Test in CI with real calls at once, for each pair of return, decline and publish |
| NFR7.34 | A take-back and a decision at the same moment give one of them, and both people see which | Test in CI |
| NFR7.35 | Two texts by the same contributor that are published or given a time at the same moment give the profile the earlier time. Accepting, changing a time and connecting a profile lock the contributor for themselves alone, and work out the time after that (FD R-03) | Test in CI |
| NFR7.36 | Connecting a profile first takes the lock that saving and submitting take, then the contributor's articles in the order of their id, then the texts and last the contributor. It and a decision can never wait for each other (FD R-03) | Test in CI that does both at once, 20 times, without an error |

## Expected Size

| What | First year |
|---|---|
| Submitted texts | Fewer than 500 |
| Records | Fewer than 2 000 |
| Editors at work at once | Fewer than 5 |

## Assumptions & Open Questions

None.
