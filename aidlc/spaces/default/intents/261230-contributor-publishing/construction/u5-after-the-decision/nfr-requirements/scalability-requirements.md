# How Much It Must Handle: After the Decision (U5)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The sizes from the first slice still apply: fewer than 50 contributors in the first year.

## People at the Same Moment

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.85 | A contributor's first save and an editor's save, publication or archiving at the same moment give one of them. The other is told what happened | Test in CI with real calls at once, for each pair |
| NFR7.86 | Every new step, and saving by a contributor, takes the locks in the agreed order: addresses, article, text, contributor. None wait for each other for ever | Test in CI that does two at once, 20 times, without an error |
| NFR7.87 | Two editors who take down the same text at once give one record and one e-mail | Test in CI |

## Expected Size

| What | First year |
|---|---|
| Submitted texts | Fewer than 500, so one or two a day |
| E-mails about texts | About three for each text: fewer than 1 500 in a year, about five a day |
| Rows in the queue | Fewer than 200, since they are deleted after 30 days |
| Texts that are taken down | Fewer than 20 |

## When to Look Again

- The limit of 20 e-mails a day is reached more than once in a week: raise it, after a look at what Resend allows.
- One attempt takes at most 20 e-mails. After a stop of three days about 15 are waiting, so one run is enough.

## Assumptions & Open Questions

- [assumption] The numbers follow from the sizes in the first slice. Nobody has written for Torgny in this way before.
