# How Fast It Must Be: First Slice (U1)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The first slice is used by a few people at a time, so the limits protect the person who waits and the readers of the site, not a large load.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.1 | The page waits at most 15 seconds for any answer. Then it says so and keeps what was written | Component tests with an answer that never comes |
| NFR7.2 | A call from the server to Resend or to the account service is stopped after 10 seconds | Tests of the server function with a stand-in that never answers |
| NFR7.3 | Inviting and choosing a password answer within 3 seconds, and saving, submitting and lists within 1 second, in 95 of 100 calls when the services work normally | Measured in the test of the whole chain in CI. A slower time is written in the log and does not stop the build, since CI machines vary |
| NFR7.4 | A list of 200 texts, and one of 200 contributors, is fetched in one call without the texts themselves | Database test with 200 rows, which looks at the fields in the answer |
| NFR8.1 | Public pages load none of the code for the tool, for contributors or for editors | `src/architecture.test.ts`, extended |
| NFR8.2 | Public pages stay within 2.5 seconds for loading and 0.1 for layout shift | Lighthouse in CI, as today |
| NFR8.3 | A contributor does not load the pages for editors, and an editor does not load the pages for contributors | `src/architecture.test.ts` |

## Limits on Size

| What | At most |
|---|---|
| A text | 200 000 characters, as for articles |
| A request to `access` | 4 KB |

## Assumptions & Open Questions

- [assumption] Fewer than 50 contributors and 1 000 texts in the first year. Nothing breaks if there are more.
