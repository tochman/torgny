# Pages and Parts: Leaving and Personal Data (U6)

What this part adds to the pages. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`, and on `mockups.md` and `interaction-spec.md` from Refined Mockups. The steps are in `functional-spec.md` and the rules in `rules.md`.

## Structure

```
Tool at /redaktion
├─ Editors
│  ├─ Skribenter, Tillgång: two new buttons
│  │  ├─ Dialog: remove access
│  │  ├─ Dialog: remove an invitation
│  │  └─ Dialog: invite, with the answer for a removed person
│  ├─ List of articles: one more label
│  └─ Article page
│     ├─ A text that the contributor has: a third wording, and Radera permanent
│     ├─ A declined text, to read (new)
│     └─ A submitted text, and one that was taken down: Radera permanent
└─ Contributors
   └─ Every page: "no access" while somebody is working
Public pages
└─ Privacy policy: version 3
```

## Parts

| Part | Is given | Remembers | Calls |
|---|---|---|---|
| List of people with access, changed | People, with the day until which access can be given back | Which dialog is open, which person an answer is awaited for | List, give back, send again |
| Remove access dialog, new | The person | The numbers, whether the removal is on its way | Preview, remove |
| Invitation dialog, changed | As today | That the address belongs to a removed person | Also: give back |
| A text that the contributor has, changed | Also editors_from, and whether the editor is an administrator | As today | Also: delete |
| Declined text, new | The text's id | The text | Read a declined text, delete |
| Delete for good, taken out of the archive section | The article's id, version, headline and who has it | The reason, whether the question is open | Delete |
| Contributor's pages, changed | | | Every call that answers "no access" leads to the same page |

"Delete for good" is the question and the button that the archive section has today. They are moved to a part of their own, so that four pages share them.

## Words

| Place | Swedish | When |
|---|---|---|
| List, buttons | Ta bort tillgång | Invited and active |
| | Ge tillbaka tillgång | Removed |
| List, row | Sedan [datum]. Tillgången kan ges tillbaka till [datum]. | Removed |
| Remove dialog, active | Ta bort tillgången för [namn]? | Title |
| | [Namn] kan inte längre logga in här. Det gäller direkt. | Always |
| | [1 text] som väntar tas tillbaka. | If any |
| | [3 opublicerade texter] raderas [datum], om du inte ger tillbaka tillgången före dess. | If any. A text that waits is counted here too |
| | [1 text] som har varit publicerad eller godkänd blir kvar hos redaktionen. | If any |
| | Ändringar som [namn] inte har skickat in i dem raderas [datum]. | If there are any |
| | [1 publicerad] och [1 schemalagd] text påverkas inte. Namn och profil finns kvar. | If any |
| | [Namn] har inga texter. | If there are none |
| | Avbryt. Ta bort tillgången | Buttons |
| Remove dialog, invited | Ta bort inbjudan till [namn]? | Title |
| | Länken i mejlet slutar fungera direkt. [Namn] får inget mejl om det. | Always |
| | Profilen blir ledig och kan väljas till en annan inbjudan. | If there is one |
| After | [Namn] har inte tillgång längre. | Removed |
| | [Namn] har tillgång igen. Inget mejl skickas, så berätta det gärna. | Given back |
| | Inbjudan är skickad till [namn]. | Given back, had not accepted the terms |
| | [Namn] är redaktör och kan redan skriva i redaktionen. | is_editor |
| | Det har redan ändrats. Listan visar hur det är nu. | state_changed |
| | Vi fick inget svar. Se i listan hur det är. | No answer |
| Invite dialog, at the address | [Namn] har adressen. Tillgången togs bort [datum]. | As today |
| | Ingen ny inbjudan behövs. Om du ger tillbaka tillgången kan [namn] logga in som förut. | Had accepted the terms |
| | Om du ger tillbaka tillgången skickas en ny inbjudan. | Had not |
| | De opublicerade texterna finns kvar. De opublicerade texterna är raderade. | Before and after the 30 days. Only if there were any |
| List of articles, label | Skribenten har inte tillgång | left |
| Text that the contributor has, page | [Namn] har inte längre tillgång. | Title, left |
| | Texten blir redaktionens [datum], som den senast var publicerad. | Once public |
| | Texten blir redaktionens [datum], som den senast var godkänd. | Never public |
| Declined text, page | Texten är avböjd. Den kan läsas men inte ändras. | Above the text |
| Record | [Redaktör] tog bort skribentens tillgång [tid]. Texten väntar inte längre. | access_removed |
| Mina texter, row | Utkast. Togs tillbaka [tid], när din tillgång togs bort | access_removed, after the access was given back |
| Delete permanently, dialog | Today's words, and U5's line about the contributor | |
| Contributor, no access | Kontot har inte tillgång till redaktionen. | As today for a new sign-in |

Every word gets an English version. A number and its noun follow the number: one text, two texts.

## What Each Page Shows

| Page | Loading or working | Failed | Empty or special |
|---|---|---|---|
| Remove dialog | "Hämtar…" in place of the numbers, and the button cannot be pressed. "Tar bort…" | "Det gick inte att hämta vad som händer med texterna." and a new try. The dialog stays | No texts. Changed meanwhile |
| Give back | "Ger tillbaka…" on the button | No answer: the list is read again | Invited again. The invitation was not sent. An editor |
| Declined text | "Hämtar…" | A new try | Not found, if it was deleted |
| Delete for good | As today | As today | Conflict, and somebody was first |
| Contributor without access | | | Only the message and "Logga ut" |

## Fields

None are new. The reason for deleting is asked for as today.

## Calls

| The page asks | Answers it handles |
|---|---|
| What a removal means | The numbers and the day, not found |
| Remove access | Removed, state changed, not found |
| Give access back | Active, must be invited and then the answers of "send again", is an editor, state changed, not found |
| List of people | As before, with the day until which access can be given back |
| Read a declined text | The text, not found |
| Delete for good | Done, not allowed, conflict, state changed, not archived, not found |

## The Privacy Policy

The same page and form as today. Only the text changes.

| Section | Change |
|---|---|
| Det som sparas i din webbläsare | Also the sign-in for people who write, until they sign out |
| När du skriver för Torgny | Written again: the account, texts, pictures, comments, decisions, e-mails, terms and profile, why Torgny needs them, and how long each is kept. No longer "om du vill, en presentation". Then what happens when the access ends, and that a text which has been public is not deleted by itself |
| När du skriver till oss | The same as today, and says that it is about e-mail and the contact form |
| Vilka får uppgifterna? | Resend also sends invitations, links for passwords and e-mails about texts. Supabase also has the accounts and the pictures |
| Dina rättigheter | Also the right to get one's data in a file, where the basis is an agreement |
| Ändringar | Version 3 and the day |

The words are written in the code plan, from the official sources that apply then, and are shown to the product owner before the release (BR5.4).

## Accessibility and Language

- The dialogs are today's: focus starts at the title, stays inside and goes back. After a removal the button that was pressed is gone, so the focus goes to the message about what happened.
- "Avbryt" comes before the button that changes something.
- Buttons in the list have the person's name in what a screen reader says, as today: "Ta bort tillgång: [namn]".
- The numbers are a list, read in the order above. When they have come, that is announced.
- The message to a contributor without access gets the focus, and is announced.
- Days are in Swedish time. States are words and not only colours.
- Every page works with only the keyboard and from 320 px, in both languages (NFR5, NFR6).
- The new code belongs to the tool. Public pages load only the policy's new text (NFR8).
