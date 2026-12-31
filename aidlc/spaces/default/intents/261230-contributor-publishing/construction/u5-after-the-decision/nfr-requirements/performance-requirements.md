# How Fast It Must Be: After the Decision (U5)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The limits of the first four parts still apply.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.81 | Taking down, cancelling, archiving and deleting answer within 1 second in 95 of 100 calls | Measured in the test of the whole chain |
| NFR7.82 | An e-mail is given to the mail service within 1 minute after the decision, when nothing is down and the limit is not reached | The test of the whole chain waits for the e-mail at the stand-in |
| NFR7.83 | Putting an e-mail in the queue calls nothing outside the database while the person waits | Database test that the request to send is only noted in the step |
| NFR7.84 | The editors' list of articles is as fast as today, with the new label, for 1 000 articles of which 500 come from contributors: within 1 second | Database test that fills the tables and looks at the time |
| NFR8.8 | Public pages load none of the new code | The test that exists for this |

## Assumptions & Open Questions

None.
