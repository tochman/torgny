# Pages and Parts: Decisions (U3)

What this part adds to the pages. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`, and on `mockups.md` and `interaction-spec.md` from Refined Mockups. The steps are in `functional-spec.md` and the rules in `rules.md`.

## Structure

```
Tool at /redaktion
├─ Editors
│  ├─ Inkommet: what waits, and "Inte längre här"
│  │  └─ Dialog: the decisions about one text
│  ├─ A submitted text: today's article page, with a panel for the contributor
│  │  ├─ Dialog: return
│  │  └─ Dialog: decline
│  └─ Skribenter
│     ├─ Dialog: invite, with a choice of profile
│     └─ Dialog: profile, for a new one, a free one or today's form
└─ Contributors
   ├─ Mina texter: what happened last
   ├─ Write: a returned text, with the comment first
   └─ Read: waiting with "Ta tillbaka", declined, scheduled, published
```

## Parts

| Part | Is given | Remembers | Calls |
|---|---|---|---|
| Inkommet, changed | What waits | What has left the list, and how far it is loaded | Waiting, past submissions |
| Decisions dialog | A text's id | The records | Records |
| Article page, changed | The article, and the submission if it comes from a contributor | As today | As today |
| Contributor panel | Contributor, suggestions, records, whether a profile is missing | | |
| Return and decline dialog, one part with two kinds | The headline, the name, whether changes go along | The comment, also when it is closed | Return or decline |
| "Somebody was first" message | What was done, by whom and when | | |
| Invitation dialog, changed | | The choice of profile | Invite, then save or connect a profile |
| Profile dialog, changed | A profile or none, and the contributor if it is for one | As today | Save, or save for a contributor, or connect |
| Read a text, changed | The text with its records | Working | Take back |
| Write a text, changed | The same | As today | As today |

The page for a submitted text is not a new page. It is the article page that editors know, so checks, preview, saving and conflicts work in the same way.

## Words

| Place | Swedish | When |
|---|---|---|
| Inkommet, labels | Inskickad igen. Profil saknas | |
| Inkommet, second list | Inte längre här | Title |
| | Returnerad [tid]. Tillbakatagen [tid]. Avböjd [tid] | |
| | Visa besluten. Visa fler | Buttons |
| Submitted text | Föreslår: [format], [sektion] | Only if something is suggested |
| | Tidigare beslut | Title, only if there are any |
| | [Namn] har ingen profil än. Texten kan inte publiceras utan den. Skriv profilen | The last words are a button |
| | Namnet och märkningen SKRIBENT kan inte ändras. | In place of the two fields |
| Buttons | Returnera. Avböj | Beside today's |
| Return, dialog | Returnera texten till [namn]? | Title |
| | Kommentar till [namn] | Field |
| | Dina sparade ändringar följer med. | Only if there are any |
| Decline, dialog | Avböj texten? | Title |
| | Det går inte att ångra. [Namn] ser texten som den är nu och din kommentar. Texten tas bort efter 12 månader. | |
| Comment | Skriv en kommentar. Kommentaren får vara högst 2 000 tecken. | At the field |
| Unsaved changes | Spara eller släng ändringarna först. | Before return and decline |
| After | Texten är returnerad till [namn]. Texten är avböjd. | In Inkommet |
| Somebody was first | Ditt beslut gäller inte | Title |
| | [Namn] returnerade texten [tid]. [Namn] tog tillbaka texten [tid]. And so on for each kind | |
| | Kopiera det som inte sparades. Till Inkommet | Buttons |
| Not possible yet | Det här går inte att göra med en skribents text än. | Until U5 (BR2.10) |
| Contributor, waiting | Ta tillbaka | Button |
| | Texten är ett utkast igen. | After it |
| Contributor, decided first | En redaktör hann före: texten är returnerad. / avböjd. / publicerad. / schemalagd. | |
| Contributor, returned | Kommentar från redaktionen | Title |
| Changed by an editor | En redaktör har ändrat i texten. | Beside the comment, or alone after a take-back |
| Contributor, scheduled or published | Vill du ändra något? Skriv till [adress]. | |
| Invite, profile | Skriv profilen senare. Välj en profil som finns. Skriv en ny profil | Three choices, the first is chosen from the start |
| After inviting | Inbjudan är skickad, men profilen är inte sparad. Välj Ändra profil. | When only the profile failed |
| Profile, hidden | Profilen syns för läsarna först när skribentens första text publiceras. | Above the form |
| | Spara. [Namn] är sparad. Profilen syns inte för läsarna än. | Button and message |
| Profile, not free | Profilen har redan en skribent. Välj en annan. | |
| Skribenter, above the list | En ny skribents profil syns för läsarna först när den första texten publiceras. Andra ändringar syns så fort de sparas. | |
| Invitation e-mail, has an account | Logga in med det lösenord du redan har för adressen. Kommer du inte in, skriv till [adress]. | In place of the words about a forgotten password (BR5.3) |

Every word gets an English version.

## What Each Page Shows

| Page | Loading or working | Failed | Empty or special |
|---|---|---|---|
| Inkommet, first list | As today | As today | "Inget väntar på beslut." |
| Inte längre här | "Hämtar…" | "Det gick inte just nu", with a new try. The first list is still shown | Not shown when there is nothing |
| Submitted text | As the article page | As the article page | Somebody was first. The text is gone |
| Return, decline | "Skickar…" | "Det gick inte just nu". The comment stays | Conflict, as today |
| Take back | "Tar tillbaka…" | The page asks what happened before a new try | An editor decided first |
| Profile | As today | As today | Not free |

## Fields

| Page | Field | Checked on the page | Checked by the server |
|---|---|---|---|
| Return, decline | Comment | Required, at most 2 000 characters | The same (BR2.2) |
| Invite | Profile that exists | One must be chosen | Free, and not Torgny's own (BR4.4) |
| Profile | As today | As today | As today |

## Calls

| The page asks | Answers it handles |
|---|---|
| What waits | The list, now with submitted again and profile missing |
| A submitted text | The article, with contributor, suggestions and records. Not found |
| Past submissions | 20 texts, and whether there are more |
| Records | Headline, contributor, state, records. Not found |
| Save | As today, and closed with what happened, and protected |
| Publish, set a time | As today, and closed with what happened |
| Return, decline | Done, comment missing, conflict, somebody was first, not found |
| Take back | Taken back, somebody was first, not found |
| Connect a profile | Done, taken, has texts, not found |
| Save a profile for a contributor | Saved, problems, conflict, not found |

## Accessibility and Language

- The dialogs are today's: focus goes to the title, stays inside, and goes back to the button afterwards. Escape closes them and keeps the comment.
- Going back to Inkommet after a decision moves focus to the message, which is read aloud.
- A comment is shown in the language it was written in, and is not marked as the language of the page.
- The label "Inskickad igen" is text and not only a colour.
- Every page works with only the keyboard and from 320 px, in both languages (NFR5, NFR6).
