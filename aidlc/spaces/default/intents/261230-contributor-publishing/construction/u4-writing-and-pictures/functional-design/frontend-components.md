# Pages and Parts: Writing and Pictures (U4)

What this part adds to the pages. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`, and on `mockups.md` and `interaction-spec.md` from Refined Mockups. The steps are in `functional-spec.md` and the rules in `rules.md`.

## Structure

```
Tool at /redaktion
├─ Contributors
│  ├─ Mina texter: language, date, what happened last, state, times and days
│  ├─ Write
│  │  ├─ Main picture: file, description, who took it
│  │  ├─ Text, now with "Bild"
│  │  │  └─ Dialog: picture, without Wikimedia Commons
│  │  ├─ Preview, in place of the form
│  │  └─ Dialog: delete
│  └─ Read: pictures, link to the site, day of deletion
└─ Editors
   ├─ Article page: a contributor's pictures
   └─ Skribenter
      └─ Dialog: profile, with a way to choose another
Public pages: a contributor's pictures at /bilder/, with no new parts
```

## Parts

| Part | Is given | Remembers | Calls |
|---|---|---|---|
| Mina texter, changed | | As today | Own texts |
| Write a text, changed | The text | Also the main picture, and whether the preview is open | Save, submit, delete |
| Picture upload, changed | Where the picture is to be stored: Torgny's own, or a text | Working, ready, error | Upload to that place |
| Picture dialog, changed | Whether it is a contributor's own text | As today | Upload |
| Picture in the tool, new | An address | The fetched file, until the part is closed | Fetch with the sign-in, only for addresses under `/bilder/` |
| Preview, today's | The text on the page, and the person's name | | |
| Question before deleting | The headline | Working | Delete |
| Read a text, changed | The text | As today | As today |
| Profile dialog, changed | Whether the profile can be exchanged | Which of form and choice is shown | Connect a profile |

"Picture in the tool" is used wherever the tool shows a picture: at the upload field, in the preview, in kept versions and in a text to read. Any other address is shown as before.

## Words

| Place | Swedish | When |
|---|---|---|
| Write | Huvudbild | Title |
| | Alternativtext. Fotograf. Bildtext | Fields, as in the editors' tool |
| | Texten är sparad som utkast, så att bilden kan läggas till. | After BR1.4 |
| Picture, refused | Today's words for type, size and unreadable | At the field |
| | Bilden laddades inte upp. Försök igen. | |
| | Bilden kan inte läggas till, för texten är inte längre ett utkast. | The state changed meanwhile |
| Picture, not shown | Bilden kunde inte hämtas. | In its place |
| Problems at submission | Beskriv huvudbilden. | At the main picture |
| | En bild i texten saknar beskrivning. | At the text |
| | Huvudbilden kan inte användas. Ta bort den och ladda upp den igen. | At the main picture |
| | En bild i texten kan inte användas. Ta bort den och ladda upp den igen. | At the text |
| Buttons | Förhandsgranska. Radera | |
| Preview | Så här ser texten ut för läsarna. Tillbaka till texten | Today's |
| Delete, dialog | Radera "[rubrik]"? | Title. "Utan rubrik" if it has none |
| | Texten, bilderna och kommentarerna försvinner. Det går inte att ångra. | |
| | Radera texten. Avbryt | Buttons |
| | Raderar… | Working |
| After | Texten är raderad. | In the list |
| Not deleted | Texten är inte raderad. Försök igen. | |
| | Texten har ändrats någon annanstans och är inte raderad. | With a button to load the newer version |
| | Texten är redan inskickad och kan inte raderas. | |
| Once public | Texten har varit publicerad. Skriv till Torgny om du vill att den tas bort. | In place of Radera, with the address |
| Mina texter | Svenska. Engelska. Inget språk valt | |
| | Publiceras [tid]. Raderas [datum] | |
| | Öppna på torgnymagasin.se | Published |
| Editor, before publication | Bilden hör till en annan text. Ladda upp den här i stället. | At the field |
| Profile dialog | Fel profil? Välj en annan | Button, while no text has been accepted |

Every word gets an English version.

## What Each Page Shows

| Page | Loading or working | Failed | Empty or special |
|---|---|---|---|
| Mina texter | As today | As today | As today |
| Picture upload | "Bilden förbereds…", as today | Why. The earlier picture stays | |
| A picture in the tool | Its place is kept | "Bilden kunde inte hämtas." The description is still read aloud | |
| Preview | | | Headline missing |
| Delete | "Raderar…". The buttons wait | Not deleted, with the reason | Already gone counts as deleted |
| Read | As today | As today | Declined, scheduled, published |

## Fields

| Page | Field | Checked on the page | Checked by the server |
|---|---|---|---|
| Write | File | JPEG, PNG or WebP, at most 10 MB, can be read (BR1.1) | JPEG or WebP, at most 5 MB, own text in the right state (BR1.3) |
| Write | Description of the main picture | Required to submit when there is a picture | The same (BR3.1) |
| Picture dialog | Description | Required, as today | At submission (BR3.1) |
| Write | Photographer, caption | Optional | |

## Calls

| The page asks | Answers it handles |
|---|---|
| Own texts | The list, now with address, day of deletion and once public |
| Upload | The address, not allowed, no access, invalid, no answer |
| Fetch a picture | The file, or failed |
| Submit | As before, and the two new reasons at a picture |
| Delete | Deleted, conflict, state changed, once public, not found |
| Publish (editors) | As before, and that a picture belongs to another text |

## Accessibility and Language

- On a narrow screen the text comes first, then the main picture, then submitting.
- The result of an upload is read aloud, as today. So is "Texten är raderad.", which gets the focus in the list.
- The dialog for deleting starts at its title, and "Avbryt" comes before "Radera texten". Afterwards the focus goes back to "Radera", if nothing was deleted.
- States, days and languages are words and not only colours.
- Every page works with only the keyboard and from 320 px, in both languages (NFR5, NFR6).
- The new part for pictures belongs to the tool. Public pages do not load it (NFR8).
