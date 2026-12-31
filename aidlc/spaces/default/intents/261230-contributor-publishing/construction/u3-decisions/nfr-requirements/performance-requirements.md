# How Fast It Must Be: Decisions (U3)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The limits of the first two parts still apply.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.30 | Returning, declining, taking back, publishing and setting a time answer within 1 second in 95 of 100 calls | Measured in the test of the whole chain, as in the first slice |
| NFR7.31 | Inkommet and the list of what has left it each answer within 1 second with 500 texts and 2 000 records | Database test that fills the tables and looks at the time |
| NFR7.32 | The list of what has left Inkommet is loaded after the first list and never delays it | Component test |
| NFR8.6 | The check of whether a profile is visible adds no call and no wait to a public page. Loading stays within 2.5 seconds and layout shift within 0.1 | Lighthouse in Build and Test. The number of calls in the tests of the function |

## Assumptions & Open Questions

None.
