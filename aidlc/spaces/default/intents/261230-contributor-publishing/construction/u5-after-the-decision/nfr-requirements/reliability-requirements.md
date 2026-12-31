# How It Must Cope with Faults: After the Decision (U5)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. FD R-01 to R-07 are findings from the review of the functional design, in the order they stand there. Where this document says more than the functional design, it decides.

## E-mails

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.67 | The change, its record and its e-mail are saved together or not at all. Nothing about an older e-mail can stop a decision (FD R-01) | Database test that makes the last step fail, and one that decides while an e-mail is being sent |
| NFR7.68 | A decision is answered as usual when the mail service, or the function that sends, is down | Test of the whole chain with the stand-in for the mail service switched off |
| NFR7.69 | A newer e-mail about the same text to the same recipient always takes the place of an older one that waits, also while the older one is being sent. The older one is given up in the same step and is never tried again. One that is on its way at that moment can still arrive, at most a minute after the decision (FD R-01) | Database test for an e-mail that was never tried, one that is being sent and one that failed |
| NFR7.70 | A result that comes back for an e-mail that was given up changes nothing | Database test |
| NFR7.71 | An attempt counts as under way for 50 minutes, as for the contact form. A sender that stopped halfway is therefore followed by a new attempt the next hour | Database test |
| NFR7.72 | Only one caller can take an e-mail at a time | Test in CI with two at once |
| NFR7.73 | An e-mail that is no longer true is not sent. One about a submission is given up when the text no longer waits. One about a time that has passed says instead that the text is published, with a key of its own (FD R-05) | Database test for each |
| NFR7.74 | Every other attempt for an e-mail has the same content and the same key, so that the mail service refuses a copy for 24 hours | Unit test that compares two attempts |

## Texts That Change Hands

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.75 | Taking down, cancelling, archiving, leaving the archive and deleting are done as a whole or not at all | Database test that makes the last step fail |
| NFR7.76 | When a contributor's first saved change or submission takes a text out of the archive, the archive's record says that the contributor did it. A record may therefore be without an editor, and only then (FD R-02) | Database test. The page for an archived article shows such a record |
| NFR7.77 | The first time of publication is never changed once it is filled. A text that was public, taken down, given a new time and then cancelled has therefore been public: it cannot be deleted by its contributor, and is told about as a cancelled time (FD R-06) | Database test of the whole row of steps |
| NFR7.78 | When an action gets no answer, the page finds out what happened before the person can try again | Component test for taking down, cancelling and archiving |
| NFR7.79 | What a contributor or an editor had not saved stays on the page and can be copied, in every row of "Both at once" (W6) | Component test for each row |
| NFR7.80 | An editor tool that was open before the release keeps working. An answer it does not know is shown as "Det gick inte just nu" | Test of today's functions with today's answers |

## Pages

| ID | Requirement | How it is checked |
|---|---|---|
| NFR5.8 | The new page, notes, dialogs and message pass the same checks as before, in both languages | Cypress with axe, at 320 px and wider |
| NFR5.9 | After a text is taken down, focus goes to the note about who has it, which is read aloud | Component test |
| NFR6.7 | Every new word in the tool exists in Swedish and English, and so does every e-mail to a contributor | The test that compares the languages, and a unit test of each e-mail |

## When Something Is Down

| What is down | What happens |
|---|---|
| The mail service | Decisions count. E-mails wait and are tried every hour for three days |
| The function `mail` | The same |
| The hourly job | New e-mails are still sent at once. Those that failed wait, and the monitor says so after two hours |
| The database | "Det gick inte just nu". What is written stays on the page |

## Assumptions & Open Questions

- "With changes I have not submitted" in AC5.4.4 can be tried by a person only when the last part is built, since a text with such changes is never archived (FD R-07). The deletion itself is built and tested here with prepared data, and the last part must open it for those states.
- [assumption] A contributor can in rare cases get two e-mails close together where the first is no longer true. The tool always shows what applies.
