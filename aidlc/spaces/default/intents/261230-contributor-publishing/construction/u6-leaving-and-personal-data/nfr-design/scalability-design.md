# How It Handles Many at Once: Leaving and Personal Data (U6)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. NR R-01 to R-10 are findings from the review of the quality requirements, in the order they stand there.

## The Order of Locks

It is the order that exists, with the counter of e-mails first (NR R-06): counter, addresses, article with its public row, text, contributor, account, link. The queue comes last.

| Step | Takes |
|---|---|
| Remove access | Addresses, the person's articles in the order of their ids, their texts in the same order, contributor, links, then the queue |
| Give access back | Contributor. If the person becomes "invited", nothing is sent in this step |
| Delete or give back one text at night | Addresses, article, text, contributor, then the queue |
| Erase one person | Texts, contributor, account, links, then the queue |
| Delete permanently | Unchanged |
| A link for a password was sent | Counter, link |

A text can be submitted while a removal waits for the others. That is why the removal takes the lock for addresses first: every submission takes it too, so none can come in between.

## Solutions

| ID | Solution |
|---|---|
| NFR7.113 | The order above |
| NFR7.114 | Submitting, saving, accepting and using a link all lock the contributor and ask again whether there is access |
| NFR7.115 | A second run finds the row locked, waits, looks again and has nothing to do |

## When to Think Again

- More than 200 texts are due in one night. The rest are taken the next night, and the monitor raises an alert.

## Assumptions & Open Questions

None.
