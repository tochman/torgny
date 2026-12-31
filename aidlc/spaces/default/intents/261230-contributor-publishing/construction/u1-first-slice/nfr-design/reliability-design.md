# How It Copes with Faults: First Slice (U1)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Solutions

| ID | Solution |
|---|---|
| NFR7.7 | The page keeps what was written until a save has been confirmed. A covering sign-in leaves it in place |
| NFR7.8 | Each call is one transaction in the database. `access` has three: reserve, finish and release |
| NFR7.9 | The page chooses ids. Saves and submissions are compared with what is stored |
| NFR7.10 | The limit is checked before the earlier link is stopped, in the same transaction |
| NFR7.11 | `sent_at` on the link |
| NFR7.12 | The page always saves a text that has never been saved. Submitting then finds what is missing |
| NFR7.13 | The database makes the address with the same steps as `toSlug`, and uses `text` if nothing is left. One list of examples tests both |
| NFR5.1, NFR5.2 | Today's parts for fields, dialogs and messages, which have labels and are announced. Cypress runs axe on every new page in both languages |
| NFR6.1 | The type of the texts makes a missing translation an error in the build. The e-mail has one function for each language |

## Trying Again

| What | By itself | By a person |
|---|---|---|
| An invitation | No | "Försök igen" |
| Choosing a password | No | The same link, after at most a minute |
| Saving and submitting | No | After the page has read what is stored |

Nothing tries again by itself, since a person is waiting and sees the answer.

## Going Back

1. The site is taken back in Netlify. The old tool does not know the new pages.
2. `access` is left in place or taken back. Without the pages nobody calls it.
3. The database keeps the new tables, columns and functions. The changed functions work as before for all other articles, so nothing has to be undone.

## Assumptions & Open Questions

None.
