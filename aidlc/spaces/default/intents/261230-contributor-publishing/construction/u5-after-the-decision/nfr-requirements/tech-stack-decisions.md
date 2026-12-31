# Technology: After the Decision (U5)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. **No new package and no new service is needed.** There is one new server function, `mail`, as agreed in C6.

## Decisions

| What | Choice | Why | Not chosen |
|---|---|---|---|
| The queue | A table in the closed part of the database | It is saved in the same step as the decision. The contact form already works like this | A service for queues: one more that gets names and addresses, and it cannot share a step with the database |
| Sending | A server function that takes what is due from the queue | The database cannot talk to the mail service safely, and the key stays with the functions | Sending from the page: it would stop when the editor closes it |
| Starting the sending | The database asks the function when the decision is saved, and every hour | The same way as for the contact form and the cleaning of pictures | Only every hour: a contributor would wait for up to an hour |
| The mail service | Resend, through the code that the contact form and the invitations share | Decided in C6. It refuses copies with the same key | |
| The words | Fixed texts in the code, in Swedish and English, with a test for each | As for the invitations | Templates at Resend: changes there would not be tested |
| Removing editors' pictures | The nightly job from the part before, with today's list of files | One job for both storages. Today's list gets rows without an editor when a contributor's deletion wrote them (FD R-03) | A second job, or letting the contributor's page remove files |

## Versions

As in `technology-stack.md`.

## Assumptions & Open Questions

None.
