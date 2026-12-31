# Interaction specification

It covers what is new. Everything else works as in the editor tool today. Swedish texts are proposals, and each gets an English version. Stories are in `stories.md` and requirements in `requirements.md`.

## Rules for every page

- **Loading:** "Laddar…", announced politely.
- **Loading failed:** what could not be fetched, and "Försök igen".
- **An action is running:** the button is disabled and says what is happening ("Sparar…", "Skickar in…"). Other buttons that change the same text wait too.
- **No answer within 15 seconds:** "Vi fick inget svar. Det du skrev finns kvar här." The page then asks the server what happened before the person can try again, so nothing is done twice (NFR7, AC3.1.3).
- **Signed out while working:** today's covering sign-in dialog. The text is still there afterwards (AC1.4.4).
- **Access removed while working:** "Kontot har inte tillgång till redaktionen", and all texts leave the page (AC6.1.2).
- **New terms while working:** a covering dialog with the terms. After accepting, the person is back where they were, with the text still there (AC1.6.4).
- **An address the person may not open:** "Sidan finns inte i redaktionen". The link says "Till mina texter" for a contributor and "Till artiklarna" for an editor.
- **Unsaved text:** the same warning as today when the page is left.

## Session and menu

| Field | Value |
|---|---|
| Component | `SessionProvider` and `Frame`, extended |
| Description | Signs in, finds out who the person is, and shows the right menu and pages |
| Category | navigation |

| State | What is shown |
|---|---|
| Editor | Today's menu plus "Inkommet" with the number that waits |
| Contributor | "Mina texter", "+ Ny text", site, language, name, sign out. Terms, privacy policy and the address to Torgny at the foot |
| Contributor who has not accepted the terms | Only the terms, "Jag godkänner villkoren" and "Logga ut" |
| No access | As today |

The number that waits is fetched when a page in the tool opens and after each decision. It is not updated while a page is just open. If it cannot be fetched, the menu item is shown without a number. 0 shows no number.

The menu's accessible name is "Inkommet, 3 texter väntar".

## Password page

| State | What happens |
|---|---|
| Valid link | One password field with the rules under it. "Spara och fortsätt" signs the person in |
| Password refused | What is missing, at the field. The link still works |
| Used, expired or wrong link | "Länken fungerar inte längre", with two ways on: write to Torgny, or ask for a new link if you have an account |
| Asked for a link | The same answer for every address, and what to do if nothing comes |

- The field can show the password ("Visa"), so it is not asked for twice.
- `autocomplete` is `new-password` here and `current-password` at sign-in.
- The link's secret is removed from the address as soon as the page has read it.
- Opening the link does not use it up, since some e-mail programs open links by themselves. It is used when the password is saved.

## My texts

| State | What is shown |
|---|---|
| Empty | "Du har inga texter än." and "Skriv din första text" |
| Filled | Headline, language, what happened last and when, and the state. Last changed first |
| No headline yet | "Utan rubrik" |
| After take-down or cancelled time | A message above the list with a link to the text, until the text is opened |

| State of the text | Words | Opens as | Can do |
|---|---|---|---|
| Draft | Utkast | Form | Save, preview, submit, delete |
| Draft that has been public | Utkast, "Avpublicerad [tid]" | Form | Save, preview, submit |
| Waiting | Väntar | Reading | Take back |
| Returned | Returnerad | Form, with the comment first | Save, preview, submit, delete |
| Declined | Avböjd, "Raderas [datum]" | Reading, with the comment first | Nothing |
| Scheduled | Schemalagd, "Publiceras [tid]" | Reading | Write to Torgny about changes |
| Published | Publicerad | Reading | Open on the site, write to Torgny about changes |

**A text that has once been public** has no "Radera" in any state, also when it is returned. In its place it says: "Texten har varit publicerad. Skriv till Torgny om du vill att den tas bort." If it is declined, it does not say "Raderas [datum]", because it is kept (FR11.7).

## Writing a text

| Field | Rule before submitting | Message |
|---|---|---|
| Språk | Required. Nothing chosen in advance | Välj språk. |
| Föreslå format, Föreslå sektion | Optional | |
| Rubrik, Ingress, Text | Required | Skriv en rubrik. / Skriv en ingress. / Skriv en text. |
| Every picture's description | Required | Beskriv huvudbilden. / En bild i texten saknar beskrivning. |
| Who took the picture | Optional | |

- **Save** needs nothing filled in. It answers "Sparad [tid]".
- **Submit** saves and checks. If something is missing, the draft is saved, focus goes to the list of what is missing, and each line leads to its field. Otherwise the page changes to reading, with "Texten är inskickad".
- **Changed somewhere else:** today's conflict message, with "Kopiera min text" and "Ladda den nyare versionen". A third choice is new: "Behåll det som står här", which saves over the other version after a question (AC2.1.5).
- **Pictures:** today's upload, without Wikimedia Commons and AI help. A refused file is explained at the field, and the picture that was there stays.
- **Delete:** a question that names the text, and that the pictures and comments go too. Then back to the list with "Texten är raderad."
- **An editor has changed the text:** said beside the comment, or on its own if the contributor took the text back. It does not say what was changed.

## Taking back a text

No question first: nothing is lost, and it can be submitted again. If an editor has decided already, the page says what was decided and shows the text in its new state.

## Submitted texts (Inkommet)

- The list has the oldest first. Labels say "Inskickad igen" and "Profil saknas".
- Empty: "Inget väntar på beslut."
- "Inte längre här" lists what was returned, taken back or declined in the last 12 months, 20 at a time. "Visa besluten" opens a dialog with who, when, what and the comments, but not the text.
- A returned text that is submitted again moves up to the first list.

## Deciding about a text

| Action | First | Then |
|---|---|---|
| Spara | | "Sparad". The contributor sees nothing yet |
| Publicera nu, Välj tid | Today's checks. A missing profile is one of them, with a link to it | The page becomes the ordinary article page |
| Returnera | Dialog with a required comment, and "Dina sparade ändringar följer med" if there are any | Back to the list: "Texten är returnerad till [namn]." |
| Avböj | Dialog with a required comment. Says that it is final, and that the text is deleted after 12 months, or kept if it has once been public | Back to the list: "Texten är avböjd." |

- With unsaved changes, returning and declining first ask the editor to save or drop them.
- A comment is at most 2 000 characters, as for analyses today, and what is written stays if the dialog is closed by mistake.
- If somebody else decided first, or the contributor took the text back: "Ditt beslut gäller inte", with who, what and when. What the editor had not saved can be copied.
- The contributor's name and the label SKRIBENT are text and not fields.

## Taken down

- "Avpublicera" and "Arkivera" ask first, as today. On a contributor's text the question also says: "Texten blir skribentens utkast igen, och [namn] får ett mejl."
- "Gör till utkast igen" asks nothing today. On a contributor's text it gets a question: "Ta bort tiden?" "Texten publiceras inte [tid]. Den blir skribentens utkast igen, och [namn] får ett mejl." The buttons are "Avbryt" and "Ta bort tiden". Other articles work as today.
- The text stays in the editors' list of articles, with the state "Utkast" and a label that says who has it.

| | The contributor has not saved a change | The contributor has saved a change |
|---|---|---|
| Label in the list | Hos skribenten, inte ändrad | Skribenten arbetar med texten |
| Clicking it opens | The whole text, in the same page as a submitted text | A page with the headline as it was last public or accepted, the contributor, and the earlier decisions. Not the text |
| What can be changed | Everything, as in a submitted text | Nothing |
| Buttons | Publicera igen, Välj tid, Spara, Förhandsgranska, Arkivera | Till artiklarna. An administrator also has Radera permanent |
| Returning or declining | Not possible, since the contributor already has it | Not possible until it is submitted |

- **If the editor saves a change,** the contributor's draft gets it, and the contributor sees "En redaktör har ändrat i texten". The editor can still publish until the contributor has saved something.
- **If the contributor has the text open** when an editor saves or publishes, the contributor's next save does not overwrite anything. After a save by an editor, the usual conflict message is shown. After a publication, the page says that the text is public again, and what the contributor had not saved can be copied.
- **An archived text** can be restored until the contributor has saved a change. After that there is nothing to restore: the label is "Skribenten arbetar med texten".
- If both happen at once, the first counts and the other person is told.
- If the access is removed and the contributor had not changed the text, it becomes an ordinary draft for the editors, without the label.
- If the contributor had already lost access when the text was taken down, it is an ordinary draft for the editors (AC5.4.5).
- **If access is removed later,** when the contributor has changes that were not submitted, nothing changes for 30 days, so that the access can be given back. The page then says: "Skribenten har inte längre tillgång. Texten blir redaktionens [datum], som den senast var publicerad." After 30 days the changes are deleted, and the text is an ordinary draft for the editors as it was last public or accepted (AC6.2.7).

### Deleting a text that has once been public

Such a text is always in the editors' list of articles, whatever its state. An administrator has "Radera permanent" on its page in every state. It does not have to be archived first, unlike other articles. Editors who are not administrators do not see the button.

| State | The page the button is on |
|---|---|
| Published, scheduled | No button. The text must be taken down first |
| Draft, not changed by the contributor | The whole text, as in the table above |
| Draft, changed by the contributor | The page without the text |
| Waiting | The submitted text, the same page as from "Inkommet" |
| Returned | The page without the text. The label in the list is "Returnerad" |
| Declined | The text as it was declined, for reading only. The label in the list is "Avböjd" |

The question is today's, and also says: "Texten försvinner också för [namn], med ändringar som inte har skickats in." It says this only when a contributor with access has the text. The person must confirm in the same way as today.

## Contributors

| Access | Words | Buttons |
|---|---|---|
| Active | Aktiv, sedan [datum] | Ändra profil, Ta bort tillgång |
| Invited | Inbjuden, skickad [tid] | Ändra profil, Skicka igen, Ta bort tillgång |
| E-mail not sent | Inbjudan är inte skickad | Ändra profil, Försök igen, Ta bort tillgång |
| Removed | Borttagen, sedan [datum] | Ändra profil, Ge tillbaka tillgång (for 12 months) |
| No account | Utan konto | Ändra profil |

A person is "Inbjuden" until they have accepted the terms for the first time. If they have chosen a password but not accepted, "Skicka igen" sends the e-mail that asks them to sign in, without a new password link. "Ta bort tillgång" for an invited person asks: "Ta bort inbjudan till [namn]?" "Länken i mejlet slutar fungera direkt. [Namn] får inget mejl om det." The buttons are "Avbryt" and "Ta bort tillgången". The person is then listed as "Borttagen". "Ge tillbaka tillgång" sends a new invitation, and the person is "Inbjuden" again. A wrong address is corrected by removing the access and inviting the right address. The profile is then free, and is among those that can be chosen.

**The profile form** says different things depending on whether readers can see the profile:

| The profile | Text above the form | Button | After saving |
|---|---|---|---|
| Not public yet | Profilen syns för läsarna först när skribentens första text publiceras. | Spara | [Namn] är sparad. Profilen syns inte för läsarna än. |
| Public | As today: Ändringar av en skribent syns för läsarna så fort de sparas. | As today: Spara och visa för läsarna | As today |

The sentence above the list of contributors says both: "En ny skribents profil syns för läsarna först när den första texten publiceras. Andra ändringar syns så fort de sparas." "Lägg till skribent", for people without an account, works as today and is public at once.

**The invitation dialog, after "Skicka inbjudan":**

| The address belongs to | Answer at the field |
|---|---|
| Nobody in Torgny | Sent. If it also has a Fulcrum account, nothing says so |
| An invited or active contributor | "[Namn] har redan adressen." |
| A removed contributor | When it was removed, and "Ge tillbaka tillgång" in place of the invitation |
| An editor | "Adressen tillhör en redaktör, som redan kan skriva i redaktionen." |

Connecting to an existing profile shows only profiles that nobody is connected to, and never Torgny's own.

## Responsive behaviour

| Width | Behaviour |
|---|---|
| Below 834 px | One column. On the page for writing, the text comes first, then the picture, then submitting. For editors, the decision comes after the text. List rows stack, with the state under the headline |
| 834 to 1279 px | One column with fields side by side where they fit |
| From 1280 px | The text to the left, and submitting or deciding to the right |
| 320 px | Nothing scrolls sideways. Buttons wrap |
