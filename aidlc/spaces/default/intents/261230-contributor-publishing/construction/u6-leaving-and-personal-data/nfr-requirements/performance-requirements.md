# How Fast It Must Be: Leaving and Personal Data (U6)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The limits of the first five parts still apply.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.109 | The question before a removal, the removal and giving access back each answer within 1 second for a person with 100 texts, of which 20 wait | Database test that fills the tables and looks at the time |
| NFR7.110 | The deletion of one text or one person takes less than 1 second, so that nobody who saves meanwhile waits longer than that | The same test |
| NFR7.111 | A night's deletions are done within 1 minute for 100 texts and 20 people | The same test |
| NFR7.112 | The list of articles and the list of people are as fast as before, within 1 second for 1 000 articles and 100 people | Database test |
| NFR8.9 | Public pages load none of the new code. The policy's new text adds at most 10 kB to its own page, and nothing to others | The test that exists for this. The size is looked at in the build |

## Assumptions & Open Questions

None.
