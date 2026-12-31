# Pages and Parts: Getting In (U2)

What this part adds to the pages. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`, and on `mockups.md` and `interaction-spec.md` from Refined Mockups. The steps are in `functional-spec.md` and the rules in `rules.md`.

## Structure

```
Public site
└─ Terms for contributors                            /skribentvillkor
Tool at /redaktion
├─ Password page, open without signing in            /redaktion/losenord
│  ├─ Without a code: ask for a link
│  └─ With a code: choose a password, for an invitation or a forgotten one
└─ Session
   ├─ Signed out: sign-in, with "Glömt lösenordet?"
   ├─ Contributor who has not accepted: only the terms
   └─ Contributor: today's pages, covered by the terms when a new version comes
```

## Parts

| Part | Is given | Remembers | Calls |
|---|---|---|---|
| Terms page, public | The text in both languages | | Nothing |
| Terms to accept | The person, whether it is the first time, and whether it covers a page | Working, failed, newer version | Accept |
| Session, changed | | Also whether the terms are missing | Who is this |
| Password page, changed | The code, or none | Also: asking, asked | Ask for a link |
| Sign-in form, changed | | | |
| Write a text, changed | | What a save without an answer sent | Read |
| Foot of the contributor's pages, changed | | | |

The terms page uses the same layout as the privacy policy. The terms to accept show the same text, so there is only one text for each language.

## Words

| Place | Swedish | When |
|---|---|---|
| Sign-in | Glömt lösenordet? | In place of today's help text, also in the covering sign-in, where it opens in a new tab so that the text stays |
| Ask for a link, title | Välj ett nytt lösenord | |
| | Skriv din e-postadress så skickar vi en länk. Den fungerar i en timme. | |
| | Skicka länken | Button |
| After asking | Om adressen har tillgång till Torgny kommer ett mejl inom några minuter. | The same for every address |
| | Kom inget mejl? Titta i skräpposten. Är du inbjuden men har inte valt lösenord, eller fungerar det ändå inte, skriv till [adress]. | |
| Choose, from a forgotten password | Lösenordet gäller också i Fulcrum om du använder samma adress där. Du loggas ut på alla andra enheter. | |
| Link that does not work | As today, and "Skicka en ny länk" which opens the form on the same page | |
| Somebody is signed in | Text som inte är sparad i en annan flik försvinner. Spara den först. | Added to today's question |
| Terms, first time | Innan du skriver | Title |
| | Det här gäller när du skriver för Torgny. Du godkänner det en gång, och igen om vi gör en viktig ändring. | |
| Terms, new version | Villkoren har ändrats | Title |
| | Läs och godkänn dem för att fortsätta. Det du har skrivit finns kvar. | The last sentence only when the terms cover a page |
| Terms, buttons | Jag godkänner villkoren. Logga ut | |
| Version that is too old | Villkoren har ändrats igen. Ladda sidan igen. | When the terms cover a text, the page first says to copy it |
| After accepting over a text | Texten är inte sparad än. Spara igen. | |
| Foot of the pages | Villkor för skribenter | Before the privacy policy |

Every word gets an English version.

## What Each Page Shows

| Page | Working | Failed | Special |
|---|---|---|---|
| Terms to accept | "Sparar…" | "Det gick inte just nu", and the person can try again | A newer version |
| Ask for a link | "Skickar…" | "Det gick inte just nu". What was written stays | An address in the wrong form is said at the field |
| Choose a password | As in the first slice | As in the first slice | |

## Fields

| Page | Field | Checked on the page | Checked by the server |
|---|---|---|---|
| Ask for a link | E-post | Required, looks like an address | Its form only (BR3.1) |
| Choose a password | Lösenord | As in the first slice | As in the first slice |

## Calls

| Call | Contract |
|---|---|
| Who is this, accept the terms | C1 |
| Ask for a link | C2, `forgot` |
| Save, submit | C3, with `terms_required` |

All calls go through `src/resources/`, with 15 seconds each.

## E-mails

| E-mail | Says |
|---|---|
| Invited, has an account | What the person is invited to. Sign in at the tool's address with the password you already have for this address, for example in Fulcrum. Forgotten it? Write to Torgny. Where the terms are. Ignore it if unexpected |
| New password | The link, that it works for one hour and once, that the password also applies in Fulcrum, that other devices are signed out, and to ignore it if somebody else asked: nothing is changed until the link is used |

The same e-mail about signing in is sent to somebody who has chosen a password but not accepted the terms.

## Accessibility and Language

- The terms are read from the top. Focus starts at the title, also in the covering dialog, and stays in the dialog until it is accepted or the person signs out.
- "Jag godkänner villkoren" comes after the whole text, and can be used at once. Nobody is forced to scroll.
- The answer after asking for a link is announced.
- The terms page can be found by search engines (C10). The pages in the tool cannot.
- Nothing scrolls sideways from 320 px, and everything works with the keyboard alone.
