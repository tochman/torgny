# How We See That It Works: Leaving and Personal Data (U6)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`.

## Solutions

| ID | Solution |
|---|---|
| NFR7.116 | `access` answers `{ "late": false, "uncertain_account": false }`. Late is asked of the same functions that decide what is due, for the time 26 hours ago |
| NFR7.117 | The monitor has one step for each of the two. The issue names the section in the instructions |
| NFR7.118 | A table with one row for each step and night. The job for texts deletes rows older than 90 days |
| NFR7.119 | The procedure writes the id and the database's code as a warning, never the message, since that can contain what is in a row |
| NFR7.120 | A step after the deploy asks for `status`, as for the other functions |

## What Is Measured, and by Whom

| What | Who looks |
|---|---|
| Something is more than a day late | The monitor, twice a day |
| How many were deleted, and when | An administrator, with a question to the database that stands in the instructions |
| Requests about personal data | The person who answers Torgny's mailbox. The month counts from the day the request came |

## Instructions

`supabase/README.md` gets a section about people who leave: what happens when, what each alert means, how to stop and start the nights, what to do with an uncertain account, and the steps for a request about personal data.

## Assumptions & Open Questions

None.
