# Accessibility checklist

Target: WCAG 2.2 AA in both languages (NFR5 in `requirements.md`, and "For every story with a page" in `stories.md`). The automatic check is the one that runs in Cypress today (`team-practices.md`).

## Checks

| # | Check | WCAG | In the design | Tested by |
|---|---|---|---|---|
| 1 | Text contrast at least 4.5:1 | 1.4.3 | Only today's colours. Orange is never text on white | axe on every new page |
| 2 | State not by colour alone | 1.4.1 | Every state is a word | Component test |
| 3 | Borders and focus at least 3:1 | 1.4.11 | Black borders on fields and buttons. The orange border on "Returnerad" is decoration, since the word carries the meaning | axe, and by eye |
| 4 | Only the keyboard | 2.1.1, 2.1.2 | Real buttons, links and fields. Dialogs keep focus and close with Escape | Cypress: invite, write, submit, return |
| 5 | Focus is seen and not hidden | 2.4.7, 2.4.11 | Today's 3 px ring. Nothing sticks to the edge of the screen | Cypress |
| 6 | Focus goes somewhere sensible | 2.4.3 | Something missing: to the list of problems. Dialog closed: back to its button. Row gone after a decision: to the message above the list. Form becomes reading: to the message | Component test |
| 7 | Results are announced | 4.1.3 | Saved, submitted and sent: politely. Errors: at once | Component test |
| 8 | Errors in words at the field | 3.3.1, 3.3.3 | The list, and the message at the field through `aria-describedby` and `aria-invalid` | Component test |
| 9 | Labels, not only placeholders | 3.3.2 | Every field has a visible label. Required and optional is said in words | axe |
| 10 | Passwords | 3.3.8 | Pasting and password managers work. "Visa" is a button that says whether it is on. No puzzles | Cypress |
| 11 | Asks before what cannot be undone | 3.3.4 | Decline, delete, remove access, take down and cancel a time | Cypress |
| 12 | Headings and landmarks | 1.3.1 | One `h1` on each page, panels are `h2`, the menu has a name | axe, component test |
| 13 | Language of parts | 3.1.2 | A headline has its text's own `lang` in every list, and so do the text fields | Component test |
| 14 | Names say what they act on | 2.4.6, 2.5.3 | "Ta bort tillgång för Karin Holm" for screen readers, beginning with the visible words | Component test |
| 15 | Size of targets | 2.5.8 | Buttons are 44 px high | By eye |
| 16 | No sideways scrolling | 1.4.10 | One column from 320 px. Long headlines, names and addresses wrap | Cypress at 320, 390, 834 and 1440 px |
| 17 | Pictures have descriptions | 1.1.1 | Required before submitting | Database and component test |
| 18 | No time limit without help | 2.2.1 | If the sign-in ends, the text stays. A link that has expired can be replaced | Cypress |
| 19 | Page titles | 2.4.2 | "Mina texter – Torgny redaktion" and so on, one for each page | Component test |
| 20 | Help in the same place | 3.2.6 | Terms, privacy policy and how to reach Torgny are at the foot of every contributor page | By eye |

## Checked by a person

Before the invited test person begins: one round with VoiceOver through invite, write, submit and return, and one with the page enlarged to 200%.

## Assumptions & Open Questions

- [assumption] The e-mails are plain text, so they need no design of their own to be readable.
