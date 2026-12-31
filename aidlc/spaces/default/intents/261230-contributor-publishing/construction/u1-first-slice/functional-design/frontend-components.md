# Pages and Parts: First Slice (U1)

What the pages are made of. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`, and on `mockups.md` and `interaction-spec.md` from Refined Mockups. The steps are in `functional-spec.md` and the rules in `rules.md`.

## Structure

```
Tool at /redaktion
├─ Password page, open without signing in            /redaktion/losenord
└─ Session: signed out, checking, no access, editor, contributor, covered by a sign-in
   ├─ Editor
   │  ├─ Menu, with Inkommet and its number
   │  ├─ Today's pages
   │  ├─ Inkommet                                    /redaktion/inkommet
   │  ├─ A submitted text                            /redaktion/inkommet/:id
   │  └─ Skribenter, with access and the invitation  /redaktion/skribenter
   └─ Contributor
      ├─ Menu: Mina texter, Ny text
      ├─ Mina texter                                 /redaktion
      └─ Write or read a text                        /redaktion/texter/ny, /redaktion/texter/:id
```

The pages for contributors and those for editors are loaded separately. Public pages load neither (NFR8).

## Parts

| Part | Is given | Remembers | Calls |
|---|---|---|---|
| Session, changed | | Who the person is: account, role, name | Who is this |
| Password page | The code from the address | Checking, form, not working, signing in | Open, use, sign in |
| Mina texter | | The list | The person's texts |
| Write a text | The id, or a new one | The content, the saved revision, problems, conflict | Read, save, submit |
| Read a text | The text | | |
| Menu for editors, changed | The number that waits | | What waits |
| Inkommet | | The list | What waits |
| A submitted text | The id | The text | One submission |
| Access in Skribenter | | The list | Who has access |
| Invitation dialog | | The fields, the answer | Invite, send again |

**Shared with the editor tool.** The fields for headline, introduction and text, the choice from a list, the conflict message, the list of what is missing and the warning for unsaved text are taken out of the article page. They give no rights by themselves, and today's page uses the same parts afterwards. Nothing changes for editors.

## Fields

| Page | Field | Checked on the page | Checked by the server |
|---|---|---|---|
| Invitation | Namn | Required, at most 200 | BR1.2 |
| | E-postadress | Required, looks like an address | BR1.2 to BR1.4 |
| | Språk för mejl | Svenska chosen in advance | BR1.2 |
| Password | Lösenord | At least 12 characters | BR2.3 |
| Text | Språk | Required to submit. Nothing chosen in advance | BR5.1 |
| | Föreslå format, Föreslå sektion | None | BR4.3 |
| | Rubrik, Ingress, Text | Required to submit. Too long is said at once | BR4.3, BR5.1, BR5.2 |

- The page's own checks are for speed. The server's answer decides.
- An error stands at its field, and is connected to it for screen readers. When submitting fails, focus goes to the list of what is missing.
- The password can be shown, so it is asked for once.

## What Each Page Shows

| Page | Loading | Empty | Failed | Special |
|---|---|---|---|---|
| Password | "Laddar…" | | "Det gick inte just nu" and "Försök igen" | A link that does not work. An address that has an account. Busy |
| Mina texter | "Laddar…" | "Du har inga texter än." and "Skriv din första text" | "Försök igen" | "Utan rubrik" |
| Text | "Laddar…" | | The text stays | Conflict. Changed state. No answer |
| Inkommet | "Laddar…" | "Inget väntar på beslut." | "Försök igen" | |
| A submitted text | "Laddar…" | | "Försök igen" | "Texten väntar inte längre." |
| Skribenter | As today | As today | The list of contributors is shown even if the access cannot be fetched, with a message | "Inbjudan är inte skickad" |

## Calls

| Call | Contract |
|---|---|
| Who is this | C1, `tool_me` |
| Invite, send again, open, use | C2, `access` |
| The person's texts, one text, save, submit | C3 |
| What waits, one submission, who has access | C5 |

All calls go through `src/resources/`. Each has 15 seconds, and answers with a result or a named error. Inviting and choosing a password can take longer than that on the server. The page then says that no answer came, and what to do.

## Accessibility and Language

- Everything works with the keyboard alone, and nothing scrolls sideways from 320 px.
- "Sparad", "Texten är inskickad", errors and loading are announced.
- The number in the menu is read as "Inkommet, 3 texter väntar". One text is "1 text väntar".
- Every word exists in Swedish and English. The text being written has its own language, also for screen readers.
- The password page is not shown in search engines and does not pass on its address (NFR4).
