# How Much It Must Handle: Leaving and Personal Data (U6)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The sizes from the first slice still apply: fewer than 50 contributors in the first year.

## People at the Same Moment

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.113 | Every new step takes the locks in the agreed order: addresses, article, text, contributor, account, link, and the queue last. This applies to removing, giving back, the nightly deletions and the administrator's deletion (FD R-11) | Test in CI that runs each together with a save, a submission and a publication, 20 times, without an error |
| NFR7.114 | A removal at the same moment as a submission, a save, an accepted version of the terms, a used link or another removal gives one of them first, and never a text that waits for a person without access | Test in CI with real calls at once, for each pair |
| NFR7.115 | Two nightly runs at once delete everything once | Test in CI |

## Expected Size

| What | First year |
|---|---|
| Removals | Fewer than 10 |
| Declined texts that are deleted | None before the end of 2027, then fewer than 100 a year |
| People who are erased | Fewer than 10 a year |
| Accounts that are deleted | Fewer than 10 a year |

## When to Look Again

- More than 100 texts are deleted in one night: look at why before raising anything.

## Assumptions & Open Questions

- [assumption] The numbers follow from the sizes in the first slice.
