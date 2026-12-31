# How It Handles Many at Once: After the Decision (U5)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## The Order of Locks

It is the order from the first slice: addresses, article with its public row, text, contributor. The queue comes last.

| Step | Takes |
|---|---|
| Take down, cancel, archive | Addresses, article, text, contributor, then the text's e-mails |
| Restore | Article, text, contributor |
| Delete permanently | Addresses, article, text, contributor, then the text's e-mails |
| An editor saves | Addresses, article, text, contributor |
| The contributor saves. New: the article comes first | Article, text, contributor |
| Take the next e-mail | The queue's own lock, then one e-mail. It reads the contributor without a lock |

Addresses are included when a text is taken down, because the editors' version can get its public address back.

A sender never holds a lock while it talks to the mail service. The most a decision can wait for is the moment it takes to pick one e-mail.

## Solutions

| ID | Solution |
|---|---|
| NFR7.85 | Both lock the article first. The second one then sees who holds it and which revision it has |
| NFR7.86 | The order above. Saving by a contributor locked only the text before |
| NFR7.87 | The second editor's revision is old, and gets today's conflict message with what happened |

## When to Think Again

- More than 20 e-mails about texts in a day, more than once in a week.
- More than about 100 e-mails that wait at the same moment.

## Assumptions & Open Questions

None.
