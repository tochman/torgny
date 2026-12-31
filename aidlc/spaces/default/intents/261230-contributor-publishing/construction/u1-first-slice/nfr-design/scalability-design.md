# How It Handles Growth: First Slice (U1)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements. The expected size is small, and nothing is built for more.

## Solutions

| ID | Solution |
|---|---|
| NFR7.5 | Contributors lock only their own rows, so their saves do not wait for each other |
| NFR7.6 | The shared lock for addresses is taken by submission alone, as its first step |
| NFR9.3 | One lock for the counter of e-mails, held only while counting and never while an e-mail is sent |

## Order of Locks

The counter for e-mails, addresses, the article, the text, the contributor. Every function takes the ones it needs in this order.

Saving takes the text and then the contributor. The contributor's row is locked in a way that lets two of the person's own saves go on at once, but makes a removal wait. After the lock, `removed_at` is read again.

## Limits

| What | Limit | Where it is changed |
|---|---|---|
| E-mails with a code in 24 hours | 20 | One line in the database |
| Contributors, texts | None | |

## Assumptions & Open Questions

None.
