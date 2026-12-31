# How It Handles Many at Once: Writing and Pictures (U4)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## The Order of Locks

It is the order from the first slice, with nothing new: addresses, article with its public row, text, contributor.

| Step | Takes |
|---|---|
| Delete a text | Article, text, contributor |
| Add a picture | Nothing. The state is read when the file is added |
| Clean | Nothing. A file is only listed when it is old, or its text is gone |

## Solutions

| ID | Solution |
|---|---|
| NFR7.53 | The second call waits for the text, and then sees that it is gone or that it waits. A text that has no article yet is locked by its own row |
| NFR7.54 | The order above |
| NFR7.55 | A copy near the reader for 2 minutes. 100 readers of ten pictures then give about ten requests in two minutes to the function, for each place that keeps copies |

**A picture that is added at the moment when the text is submitted** is not in the text, since the text was saved before. It is deleted a night later.

**Two uploads at the same moment** can pass a limit by one or two. That does no harm.

## When to Think Again

- More than 1 000 files to delete in a night, or more than 1 GB of pictures.

## Assumptions & Open Questions

None.
