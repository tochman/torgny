# How It Must Cope with Faults: Decisions (U3)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. FD R-01 to R-09 are findings from the review of the functional design, in the order they stand there.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.37 | A decision is done as a whole or not at all: state, copy, article, record and the time of the profile | Database test that makes the last step fail |
| NFR7.38 | Return, decline and take-back that are sent again after a lost answer give the same answer and one record | Database and component test |
| NFR7.39 | What an editor has written is kept when a decision fails, when somebody else was first and when the dialog is closed | Component and browser test |
| NFR7.40 | The article page is given, for a contributor's text in every state that editors hold: that it comes from a contributor, the name, the suggestions, the records, and whether a profile is missing. While it waits, also whether saved changes would go along. One call gives all of it together with the article (FD R-01) | Database test of the answer, and component tests with changes and without |
| NFR7.41 | Connecting a profile does not change the revision of an article. An editor who has the text open keeps what is written, the message about the profile goes away, and the next save works (FD R-02) | Database test, and a component test with unsaved text |
| NFR7.42 | A picture that was already in the article when the text went back does not stop it from being submitted again. A new one does, until U4 (FD R-04) | Database tests with a picture in the text and as main picture, both added by an editor |
| NFR7.43 | The page a main picture came from follows the picture. If the picture is another one after a new submission, that address is emptied (FD R-04) | Database test |
| NFR7.44 | The profile that was chosen or written in the invitation is saved also when the e-mail could not be sent. If saving the profile fails, the form for it opens with everything that was written (FD R-08) | Component test for each answer |
| NFR7.45 | Editors get the list of profiles with whether each one is hidden, free, or whose it is, and the list of contributors with the profile of each (FD R-07) | Database test, and a component test of the choice |
| NFR5.4 | Every new page and dialog passes the same checks as in the first slice, in both languages | Cypress with axe, at 320 px and wider |
| NFR5.5 | After a decision or a take-back, focus goes to the message about it, and it is read aloud | Component test |
| NFR6.4 | Every new word exists in Swedish and English, also what is said for each decision that came first | The test that compares the languages |
| NFR6.5 | The words for declining say that the text is deleted after 12 months. The second wording, for a text that has once been public, is added in U5, which first makes such a text possible to decline (FD R-09) | Noted in the plan for U5 |

## When Something Is Down

| What is down | What happens |
|---|---|
| The database | "Det gick inte just nu". What is written stays on the page |
| `access` | Nobody can be invited. Decisions and profiles work, since they go to the database |
| Resend | An invitation is saved without an e-mail, as today, and so is the profile |

## Assumptions & Open Questions

None.
