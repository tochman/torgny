# How It Must Cope with Faults: Getting In (U2)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. FD R-01 and so on are findings from the review of the functional design.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.21 | A save after one that got no answer is a conflict only if somebody else has changed the text. The page reads the stored text first. If the revision is still the one it began from, the first save never arrived, and it saves again. If the text is what it sent, it goes on from the new revision. Only otherwise is it a conflict (FD R-01) | Component tests: the first save arrived, did not arrive, and somebody else saved in between. Also for a text that had never been saved |
| NFR7.22 | What was written stays while new terms are shown, also after a failed or unanswered try to accept | Component and browser test |
| NFR7.23 | The server goes on working after `forgot` has answered, until the e-mail is sent or has failed. The platform is told to wait for it (FD R-09) | Test of the function, and the whole chain in CI |
| NFR7.24 | A link that could not be sent does not stop an earlier one that was | Database test |
| NFR7.25 | If something stops after the password is set but before the link is used up, the same link works again within its hour | Test of the function that stops at each step |
| NFR7.26 | A person who must accept a version that the page does not have is asked to load the page again, and never gets stuck in a circle | Component test |
| NFR5.3 | The page with the terms, the terms to accept, the covering dialog and the page that asks for a link pass the same checks as in the first slice, in both languages | Cypress with axe, at 320 px and wider |
| NFR6.2 | The terms have the same sections in both languages, and each point in FR3.5 has a section | Test of the text |
| NFR6.3 | The two new e-mails exist in both languages, and say the same to everybody. The e-mail about signing in points to "Glömt lösenordet?" first, and to writing to Torgny if nothing comes (FD R-08) | Test of the e-mails |

## When Something Is Down

| What is down | What happens |
|---|---|
| Resend | No e-mail comes. The page has already said what to do then |
| The account service | A new password cannot be saved. The link still works |
| `access` | "Det gick inte just nu". Accepting the terms still works, since it goes to the database |

## Assumptions & Open Questions

- NFR7.24 means that the earlier link is stopped when the new e-mail has been sent, and not when the new link is made. In the short time between, both work. They lead to the same account.
