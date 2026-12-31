# How It Is Kept Fast: After the Decision (U5)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.81 | One call that finds everything by the text's id. The test of the whole chain makes each call once and fails if one takes more than 1 second (NR R-07) |
| NFR7.82 | The database asks `mail` as soon as the decision is saved. The function starts with e-mails that were never tried |
| NFR7.83 | Asking a server function from the database only adds a row that is handled after the step. This is how the contact form's job works |
| NFR7.84 | The contributor's copy is found by the article's id, which is its key. The one goal is 1 second for 1 000 articles (NR R-07) |
| NFR8.8 | The new parts are in the tool's own code, which public pages never load |

## The Queue

- An index on the e-mails that wait keeps picking fast, however many rows there are.
- Rows are deleted after 30 days, so the table stays small.

## Assumptions & Open Questions

None.
