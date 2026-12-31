# How Fast It Must Be: Writing and Pictures (U4)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The limits of the first three parts still apply.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.48 | A picture that is sent gets an answer within 15 seconds. If none comes, the page says so, keeps what is written, and lets the person try again | Component test with an answer that never comes |
| NFR7.49 | A stored picture is at most 1 600 px on its longest side, as today. The page scales it down before it is sent | Today's tests of the scaling, and the limit of 5 MB in the storage |
| NFR7.50 | A picture for a reader that has no saved copy is answered within 1 second in 95 of 100 requests | Looked at in the log after the release. In CI, that a request makes one call to the database and one to the storage |
| NFR7.51 | Deleting a text answers within 1 second in 95 of 100 calls | Measured in the test of the whole chain |
| NFR7.52 | Mina texter answers within 1 second with 200 texts | Database test that fills the table and looks at the time |
| NFR8.7 | Pages for readers stay within 2.5 seconds for loading and 0.1 for layout shift when the pictures come from /bilder/. The size of the place is known before the picture is there, as today | Lighthouse in Build and Test, with an article whose pictures come from that address |

## Assumptions & Open Questions

None.
