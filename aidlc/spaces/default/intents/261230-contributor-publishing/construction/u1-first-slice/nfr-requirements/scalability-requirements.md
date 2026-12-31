# How Much It Must Handle: First Slice (U1)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The magazine has a few editors and will begin with a few contributors, so nothing is built for a load that nobody expects.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.5 | 10 contributors who save at the same moment all get an answer within 15 seconds | A test in CI with 10 saves at once |
| NFR7.6 | Submitting takes the shared lock for addresses only while the text is copied. Saving a draft does not take it | Database test that saves while the lock is held |
| NFR9.3 | The counter for e-mails takes one lock of its own, so 21 invitations at once give 20 e-mails | Database test, and the lock is described in the code |

## Expected Size

| What | First year | Grows with |
|---|---|---|
| Contributors | Fewer than 50 | Invitations |
| Texts | Fewer than 1 000 | Contributors |
| E-mails with a code | Fewer than 5 a day | Invitations |

## When to Think Again

- More than 200 texts for one contributor, or 200 that wait: divide the lists into pages.
- `limit` is answered more than once in a week: raise the number, after a look at what Resend allows.

## Assumptions & Open Questions

None.
