# How It Must Cope with Faults: First Slice (U1)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. FD R-01 and so on are findings from the review of the functional design.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.7 | Nothing that was written is lost because of an error, a sign-out or a missing answer | Component tests for each |
| NFR7.8 | Every change in the database happens completely or not at all | Database tests that make the last step fail |
| NFR7.9 | The same call again does nothing twice: inviting, choosing a password, saving, submitting | A test that sends each one twice |
| NFR7.10 | The limit for e-mails is checked before the earlier link is stopped. If it is reached, the earlier link still works (FD R-01) | Database test |
| NFR7.11 | Whether an e-mail was sent is remembered for each link and not for the person. After a failed new try, the list says "Inbjudan är inte skickad", also if an earlier e-mail was sent (FD R-01) | Database test, and a test of `access` |
| NFR7.12 | A text that has never been saved is always saved before it is submitted, also when it is empty, so the person sees what is missing (FD R-08) | Component test |
| NFR7.13 | A headline without letters or digits that fit in an address gives the address `text`, with a number if it is taken (FD R-03) | Database test |
| NFR5.1 | Every new page passes the automatic accessibility check, works with the keyboard alone, and has no sideways scrolling at 320 px, in both languages | Cypress with axe |
| NFR5.2 | Results and errors are announced to screen readers | Component tests |
| NFR6.1 | Every word in the tool and in the e-mail exists in Swedish and English | The type of the texts, as today, and a test of the e-mail |

## When Something Is Down

| What is down | What still works |
|---|---|
| Resend | Everything except that the invitation is sent. "Försök igen" is there |
| The account service | Nobody new gets in, and nobody can sign in. Those who are signed in can go on for up to an hour |
| The server function `access` | Writing, submitting and reading |
| The database | Nothing in the tool. The text stays on the page |
| What waits cannot be fetched | Everything else in the editor tool |

## Goals

- The tool has the same goal as the site: 99.5% of the checks succeed over 30 days in a row.
- **Backups** are Supabase's own, as for articles. A text that has not been saved is in no backup.
- **Going back:** the site first, then the functions. The new tables and columns stay, and the old version does not notice them.

## Assumptions & Open Questions

- What is lost if the database must be restored from a backup is the same as for articles today.
