# Pages and Parts: After the Decision (U5)

What this part adds to the pages. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`, and on `mockups.md` and `interaction-spec.md` from Refined Mockups. The steps are in `functional-spec.md` and the rules in `rules.md`.

## Structure

```
Tool at /redaktion
├─ Editors
│  ├─ List of articles: a label for who has a contributor's text
│  ├─ Article page
│  │  ├─ A text that was taken down: a note about who has it, and today's buttons
│  │  ├─ Dialogs: take down, take away the time, archive, delete permanently
│  │  └─ A text that the contributor has: headline, contributor and decisions
│  └─ Submitted text
│     └─ Dialog: decline, with a second wording
└─ Contributors
   ├─ Mina texter: the message about a text that was taken down
   └─ Write: when it was taken down, and that it is public again
Public pages: nothing new
```

## Parts

| Part | Is given | Remembers | Calls |
|---|---|---|---|
| List of articles, changed | Also contributor_state | As today | As today |
| Note about who has the text, new | The contributor's name, contributor_state | | |
| Publishing panel, changed | Also the contributor's name, whether they have access, whether there are changes that are not published | Which question is open | As today |
| Archive section, changed | The same | As today | Archive, restore, delete |
| A text that the contributor has, new page in place of the form | The text's id | The records | Records |
| Decline dialog, changed | Whether the text has once been public | As today | As today |
| Message in Mina texter, new | The texts whose message has not been seen | | |
| Write a text, changed | The text with taken_down_at | As today | Also: the text has been opened |

The questions use today's dialog. Other articles keep today's questions and words.

## Words

| Place | Swedish | When |
|---|---|---|
| List of articles, label | Hos skribenten, inte ändrad | unchanged |
| | Skribenten arbetar med texten | working |
| | Returnerad. Avböjd. Väntar på beslut | returned, declined, waiting |
| Article page, note | Texten är avpublicerad och ligger som utkast hos [namn]. Du kan ändra och publicera den tills [namn] har sparat en ändring. | unchanged, was public |
| | Tiden är borttagen, och texten ligger som utkast hos [namn]. Du kan ändra och publicera den tills [namn] har sparat en ändring. | unchanged, had a time |
| | [Namn] ser det du sparar. | Below the note |
| Buttons | Publicera igen. Välj tid. Spara. Förhandsgranska. Arkivera | unchanged |
| Take down, dialog | Avpublicera texten? | Title |
| | Texten blir skribentens utkast igen, och [namn] får ett mejl. | Contributor with access |
| | Ändringar som inte är publicerade tas bort. | Only if there are any |
| Archive, dialog | Today's title and words, and the two lines above | The first line only if the text is public or has a time |
| Take away the time, dialog | Ta bort tiden? | Title |
| | Texten publiceras inte [tid]. Den blir skribentens utkast igen, och [namn] får ett mejl. | Contributor with access |
| | Texten publiceras inte [tid]. | Contributor without access |
| | Avbryt. Ta bort tiden | Buttons |
| After | Texten är avpublicerad. Tiden är borttagen. | |
| | Tiden hade redan passerat, så texten har varit publicerad. Den är avpublicerad nu. | BR3.3 |
| Contributor has the text, page | [Namn] arbetar med texten. | Title, working |
| | Du kan läsa och publicera den igen när den har skickats in. | working, returned |
| | Texten är returnerad till [namn]. Texten är avböjd. | Title, returned and declined |
| | Tidigare beslut. Till artiklarna | Title and link |
| Somebody was first | [Namn] har sparat en ändring i texten. Den kan publiceras först när den har skickats in igen. | Title is today's "Ditt beslut gäller inte" |
| | [Namn] avpublicerade texten [tid]. [Namn] tog bort tiden [tid]. | Also in the list of decisions |
| Delete permanently, dialog | Texten försvinner också för [namn], med ändringar som inte har skickats in. | Contributor with access |
| Decline, dialog | Det går inte att ångra. [Namn] ser texten som den är nu och din kommentar. Texten sparas, eftersom den har varit publicerad. | Once public |
| Mina texter, message | "[Rubrik]" är inte längre publicerad. Den är ditt utkast igen. | Was public. The headline is a link |
| | "[Rubrik]" publiceras inte [tid]. Den är ditt utkast igen. | Had a time |
| Mina texter, row | Utkast. Avpublicerad [tid] | |
| | Utkast. Tiden borttagen [tid] | |
| Write | Texten avpublicerades [tid]. Du kan ändra den och skicka in den igen. | Above the form, until it is submitted |
| | Tiden för texten togs bort [tid]. Du kan ändra den och skicka in den igen. | The same |
| Write, published meanwhile | Texten är publicerad igen och kan inte ändras här. | With "Kopiera min text" |

Every word gets an English version.

## E-mails

Plain text, from and to the addresses in C6. The person's name is not in the subject.

| Kind | Subject in Swedish | Subject in English | Says |
|---|---|---|---|
| submitted | En text väntar på beslut | Only in Swedish | The headline, who wrote it, the link to the submitted text |
| returned | Din text har fått en kommentar | Your text has a comment | The headline, that it is returned and that the comment is in the tool, the link |
| declined | Beslut om din text | A decision about your text | The headline, that it is not accepted and that the comment is in the tool, the link |
| published | Din text är publicerad | Your text is published | The headline, the article's address, the link |
| time_set | Din text publiceras [datum] | Your text will be published on [date] | The headline, date and time in Swedish time, the link |
| time_changed | Din text publiceras [datum] | Your text will be published on [date] | The headline, that the time is new, date and time, the link |
| not_published | Din text är inte publicerad | Your text is not published | The headline, that it is a draft again and can be changed and submitted, the link |

- The link to the tool needs a sign-in. It opens the text after that.
- Every e-mail to a contributor says how to reach Torgny.

## What Each Page Shows

| Page | Loading or working | Failed | Empty or special |
|---|---|---|---|
| List of articles | As today | As today | Labels |
| Take down, cancel, archive | "Avpublicerar…", "Tar bort tiden…", "Arkiverar…" | "Det gick inte just nu". The page asks what happened before a new try | Conflict. Somebody was first. The time had passed |
| A text that the contributor has | "Hämtar…" | A new try | Not found, if it was deleted |
| Mina texter | As today | As today | No message when there is nothing to tell |
| Write | As today | As today | Conflict after an editor's save. Public again. Deleted |

If the call that says that a text has been opened fails, nothing is said, and the message is shown once more the next time.

## Fields

None are new. The reason for archiving and deleting is asked for as today, and is not shown to the contributor.

## Calls

| The page asks | Answers it handles |
|---|---|
| List of articles | The list, now with contributor_state |
| Take down or cancel | Done and whether it had been public, conflict, state changed, not found |
| Archive, restore | As today, and state changed with contributor_state |
| Delete permanently | As today, and state changed |
| Save, publish (editors) | As before, and state changed with contributor_state |
| Records | As before, with the two new kinds |
| Own texts, one text | As before, with taken_down_at and whether the message is to be shown |
| The text has been opened | Done |

## Accessibility and Language

- The dialogs are today's: focus starts at the title, stays inside and goes back to the button. "Avbryt" comes before the button that changes something.
- After a text is taken down, the note about who has it gets the focus and is read aloud.
- The message in "Mina texter" comes before the list and is a part of the page with a title of its own. It is not read aloud by itself.
- Labels and states are words and not only colours.
- Times are shown in Swedish time, as in the other parts.
- Every page works with only the keyboard and from 320 px, in both languages (NFR5, NFR6).
- The new code belongs to the tool. Public pages do not load it (NFR8).
