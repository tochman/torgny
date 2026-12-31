# How Fast It Must Be: Getting In (U2)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. The limits of the first slice still apply.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.17 | `forgot` answers within 1 second in 95 of 100 calls, and before anything is looked up, so the time says nothing about the address | Test of the function: the answer has come while the look-up has not been let go |
| NFR7.18 | Accepting the terms answers within 1 second in 95 of 100 calls | Measured in the test of the whole chain, as in the first slice |
| NFR7.19 | Asking who somebody is does not become slower to notice: one call, as today, that also says whether the terms are missing | The number of calls in a component test |
| NFR8.4 | The page with the terms loads none of the code of the tool, and stays within 2.5 seconds for loading and 0.1 for layout shift | `src/architecture.test.ts`, and the same kind of page as the privacy policy in Lighthouse |
| NFR8.5 | The text of the terms is not part of the code that every public page loads | Test of what the front page loads |

## Assumptions & Open Questions

None.
