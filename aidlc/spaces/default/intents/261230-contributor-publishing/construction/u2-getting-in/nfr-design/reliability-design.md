# How It Copes with Faults: Getting In (U2)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 and so on from the review of the quality requirements.

## Solutions

| ID | Solution |
|---|---|
| NFR7.21 | The page remembers the text and the revision of a save that got no answer. Before the next save it reads what is stored and compares, in the order the requirement gives |
| NFR7.22 | The dialog lies over the pages, which stay in place. It has its own message for a failed try |
| NFR7.23 | `access` gives the platform the work that remains, in the same way as the contact form does today |
| NFR7.24 | Older links are stopped by `access_sent` when the e-mail has been taken, and not before |
| NFR7.25 | The link is used up last. A call that stops leaves it reserved for at most 60 seconds, and then it works again |
| NFR7.26 | The page compares the version in its own code with the one in the database before it shows the button. If they differ, it shows "Ladda sidan igen" instead. If they still differ after that, it also shows where to write |
| NFR5.3 | Today's parts for pages, dialogs, fields and messages. Cypress runs axe on each in both languages |
| NFR6.2 | The two languages have the same type and the same number of sections. A list in the test names the section for each point of FR3.5 |
| NFR6.3 | Fixed words, as for the invitation. A test looks for what each e-mail must say |

## Trying Again

| What | By itself | By a person |
|---|---|---|
| E-mail for a new password | No | Asks again |
| Choosing the new password | No | The same link within its hour |
| Accepting the terms | No | The same button |

## Going Back

1. The site is taken back first. The database then still asks for the terms, and the old site does not know them. **Contributors could then not save**, so the version is marked as not needed with a new migration if the site is taken back for longer than a short while.
2. The first slice and this part are released together, so there is no earlier site for contributors to go back to. Editors are not affected in any case.

## Assumptions & Open Questions

None.
