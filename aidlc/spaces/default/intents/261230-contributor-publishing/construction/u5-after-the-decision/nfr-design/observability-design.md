# How We See That It Works: After the Decision (U5)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.88 | `mail` answers `{ "waiting": true }` or `false`. The database works it out from when the e-mail was made. An e-mail that waits for the limit counts, and one that was given up does not. The monitor's check is a copy of the contact form's |
| NFR7.89 | The same check fails if there is no answer after three tries |
| NFR7.90 | `mail` logs one line for each attempt, with the id and "sent" or a code. That an e-mail was given up stands in its row, with the time and the latest code, for 30 days |
| NFR7.91 | A step after the deploy asks for `status`, as for the other functions |
| NFR7.92 | The function adds the two numbers before it says that the cleaning is done |

## What Is Measured, and by Whom

| What | Who looks |
|---|---|
| E-mails that wait for more than two hours | The monitor, twice a day |
| E-mails sent within an hour of the decision, 99% | An administrator, with a question to the database that stands in the instructions. It is looked at when the monitor has raised an issue, and is otherwise an aim (NR R-07) |
| Errors from `mail`, fewer than 1 in 100 | The same, in the log |

## Instructions

`supabase/README.md` gets a section about e-mails about texts: what each code means, how to see what waits, how to start the job by hand, and where the limit is. The codes are the same as for the contact form.

## Assumptions & Open Questions

None.
