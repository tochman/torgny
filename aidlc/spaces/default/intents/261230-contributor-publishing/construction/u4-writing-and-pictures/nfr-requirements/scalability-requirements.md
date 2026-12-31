# How Much It Must Handle: Writing and Pictures (U4)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The sizes from the first slice still apply: fewer than 50 contributors in the first year.

## People at the Same Moment

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.53 | Deleting a text and submitting it at the same moment give one of them. The other is told what happened | Test in CI with real calls at once |
| NFR7.54 | Deleting a text takes the locks in the same order as decisions and connecting a profile, so they never wait for each other | Test in CI that does both at once, 20 times, without an error |
| NFR7.55 | 100 readers who open an article with ten pictures at the same moment all get them. The copies near the readers take most of the requests | The number of calls for each picture is tested. The rest follows from the saved copies |

## Expected Size

| What | First year |
|---|---|
| Submitted texts | Fewer than 500 |
| Pictures for each text | Fewer than 5 on average, at most 50 |
| Stored pictures | Fewer than 2 500, about 1 GB |
| Files that the cleaning deletes in one night | Fewer than 100. It takes at most 1 000, and the rest the next night |

## Assumptions & Open Questions

- [assumption] A prepared picture is about 400 KB. The storage that Torgny and Fulcrum share must have room for 1 GB more. This is looked up before the release, together with Resend's limit.
