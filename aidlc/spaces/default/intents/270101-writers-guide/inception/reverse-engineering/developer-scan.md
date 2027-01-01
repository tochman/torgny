# Developer Code Scan: Writer's Guide (US-0214)

Focused scan of commit b16a12cc00a2eee6e6a8aae82a4ea2e237e8b950 on 2027-01-01. Reading only: nothing was built, run or tested, and no service was called. Swedish words in quotation marks are the exact labels; `{…}` is filled in by the page.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**: the fifty files of the snapshot, listed in `scope-draft-torgny.md` beside this file: the public pages for writers with the terms and the policy, the contributor's part of the tool and what the editor does with a submitted text, the e-mail texts, four of the migrations behind it, the Cypress stand-in with its sample site and three contributor specs, and the build, hosting and CI files.
- **Skimmed only**: `src/preview/edge.ts`, `src/editorial/session.tsx`, `src/editorial/ArticlePreview.tsx`, `src/editorial/AskForPassword.tsx` (by name), `cypress.config.ts`, `cypress/support/commands.ts`, `.env.example`, `scripts/articles-stub-server.ts`, `supabase/migrations/20261231120000_contributor_pictures.sql` and `20261231140000_leaving.sql` (searched), `supabase/functions/_shared/accessHandler.ts` and `picturesHandler.ts` (searched), the entry files of `pictures` and `mail`, `.github/workflows/monitor.yml` (searched), `docs/FEATURES.md`, EPIC-02.
- **Left out**: everything about received analyses, drafts with AI, translations, corrections and the reader's own features; `.claude/`, `aidlc/`, `.thadeus/`, build output and dependencies.

### Packages Found

One npm package at the root (`package.json`) with the site and the tool, eight Supabase edge functions with a `deno.json` each (`articles`, `feed`, `write-draft`, `commons-images`, `contact`, `access`, `pictures`, `mail`), and one Netlify edge function built from `src/preview/`.

### Build System

- **Type**: npm, TypeScript and Vite 8.
- **Config Files**: `package.json`, `vite.config.ts`, `vite.edge.config.ts`, `netlify.toml`, `lighthouserc.json`, `.github/workflows/ci.yml`.
- **Build Dependencies**: `npm run build` type checks, builds the site to `dist/` and then the link preview function. What is in `public/` is copied as it is, without a fingerprint in the name.

### The Writer's Path, Screen by Screen

#### 1. Getting in touch: `/skribenter`

`src/pages/ContributorsPage.tsx`, texts `invitation.*` in `src/i18n/dictionaries.ts:190-203`. In the header and menu as "Skribenter"; the About page links to it twice.

- Heading "Saknar du socialliberala röster i debatten?", then "Det gör vi också. Därför söker vi fler som vill skriva för Torgny, om politik, idéer och Europa." and "Skriv en debattartikel, en analys eller en kommentar till något som händer just nu, på svenska eller engelska. Du behöver inte ha skrivit för en tidning förut. Det viktiga är att du har något att säga och goda argument för det."
- "Så går det till": "Mejla oss din idé eller en färdig text. Redaktionen läser allt som kommer in och bestämmer vad som publiceras. Åsikterna i texten är dina egna." "Torgny kan i dag inte betala för texter."
- The link "Skriv till redaktionen" opens the writer's own e-mail program with the subject "Jag vill skriva för Torgny". The address is also written out. A link "Så hanterar vi dina uppgifter" leads to the policy.
- The page fetches nothing. Its wording is approved by the product owner, and a test compares every paragraph in both languages.
- The contact form on the About page has six reasons, and none is about wanting to write. Its limits: 5,000 characters in a message, 100 in a name.

Terms: `/skribentvillkor`, "Villkor för skribenter", version 2026-12-31, nine sections: an editor decides and may change anything without asking; real name, no pseudonym; own work and right to the pictures; the writer keeps the copyright and Torgny may publish, edit and translate; no payment; how long texts are kept; if the writer stops; changes to the terms; version and questions. Policy: `/integritetspolicy`, version 3 from 2026-12-31.

#### 2. An editor invites: `/redaktion/skribenter`

Section "Tillgång", button "Bjud in skribent", `InviteDialog.tsx`.

| Field | Rule |
|---|---|
| "Namn" | Up to 200 characters. Hint "Visas som byline." |
| "E-post" | Up to 254 characters, never shown to readers |
| "Språk i mejlen" | Swedish is chosen from the start |
| "Profil för läsarna" | "Skriv profilen senare", "Välj en profil som finns" or "Skriv en ny profil" |

"Skicka inbjudan" gives "Inbjudan är skickad till {name}." The list then shows "Inbjuden", later "Aktiv" or "Borttagen", with "Skicka igen" and "Ta bort inbjudan". A new invitation stops the earlier link. At most 20 invitation e-mails go out in 24 hours for all of Torgny ("Gränsen för mejl är nådd. Försök igen senare."). Two requests for the same person within 30 seconds give "Inbjudan skickas redan."

#### 3. The invitation e-mail

`supabase/functions/_shared/accessMail.ts`. Plain text, in the language that the editor chose. Subject "Du är inbjuden att skriva för Torgny".

- "Hej {name}!" "Du är inbjuden att skriva för magasinet Torgny. Välj ett lösenord här, så kan du skriva och skicka in texter till redaktionen:" and the link `https://torgnymagasin.se/redaktion/losenord#kod=<code>`.
- "Länken fungerar i 7 dagar och kan användas en gång. Fungerar den inte, svara på det här mejlet så skickar vi en ny."
- "Använder du samma adress i Fulcrum gäller lösenordet där också." The address of the terms. "Har du inte väntat dig mejlet kan du bortse från det."
- Another version goes to a person whose address already has an account or a chosen password: "Logga in här, så kan du skriva och skicka in texter till redaktionen:" with `/redaktion` and no code, "Använd lösenordet som du redan har för den här adressen, till exempel i Fulcrum."

#### 4. Choosing a password: `/redaktion/losenord`

`PasswordPage.tsx`. Heading "Välkommen till Torgny", "Du är inbjuden att skriva för Torgny. Välj ett lösenord så är du klar." The code is taken out of the address at once. Field "Lösenord" with the hint "Minst 12 tecken.", "Visa lösenordet" and "Dölj lösenordet", button "Spara och fortsätt". The writer is then signed in at `/redaktion`.

| Rule or state | What the writer sees |
|---|---|
| Under 12 characters | "Lösenordet är för kort. Det behöver minst 12 tecken." |
| Over 72 bytes | "Lösenordet är för långt. Det får ha högst 72 tecken, där å, ä och ö räknas som två." |
| A common password | "Lösenordet är för lätt att gissa. Välj ett annat." |
| Used, too old or replaced link | "Länken fungerar inte längre", "Den kan vara använd eller för gammal, eller så har du fått en nyare.", "Skicka en ny länk", and for somebody who has never been in: "Är du inbjuden men har inte varit inne? Skriv till Torgny så skickar vi en ny inbjudan:" |
| Somebody is signed in already | "Du är inloggad som {name}. Fortsätt och logga ut {name} här?", "Fortsätt", and "Text som inte är sparad i en annan flik försvinner. Spara den först." |
| The address has an account that Torgny did not make | "Adressen har redan ett konto. Logga in med det lösenord som du har." |
| The link is in use (held for 60 seconds) | "Vi arbetar redan med det. Försök igen om en minut." |
| No certain answer | "Lösenordet kan redan vara sparat. Försök logga in." |
| Saved, but not signed in | "Lösenordet är sparat. Logga in.", "Till inloggningen" |

#### 5. Forgotten password

"Glömt lösenordet?" on the sign-in form. "Välj ett nytt lösenord", "Skriv din e-postadress så skickar vi en länk. Den fungerar i en timme.", "Skicka länken". The answer is the same for every address: "Om adressen har tillgång till Torgny kommer ett mejl inom några minuter.", then "Kom inget mejl? Titta i skräpposten. …". The e-mail has the subject "Välj ett nytt lösenord"; its link works for one hour and once. All other sign-ins end within an hour. Limits: 3 links for one account and 10 password e-mails for everybody in 24 hours; over the limit the page still gives the same answer. Somebody who was invited but never chose a password gets no link here and needs a new invitation.

#### 6. Signing in: `/redaktion`

`SignInForm.tsx`. "Logga in", "För dig som skriver och redigerar på Torgny.", "E-post", "Lösenord".

- Errors: "E-postadressen eller lösenordet stämmer inte.", "För många försök. Vänta en stund och försök igen.", "Det gick inte att nå inloggningen. Kontrollera anslutningen och försök igen."
- If the sign-in ends while the writer works, the form covers the page: "Du har loggats ut", "Inloggningen gällde inte längre. Texten du arbetar med finns kvar. Logga in igen och spara den."
- Without access: "Kontot har inte tillgång till redaktionen", "Du är inloggad, men kontot är inte upplagt som redaktör. …"

#### 7. The terms

`TermsToAccept.tsx`. The first time a whole page: "Innan du skriver", "Det här gäller när du skriver för Torgny. Du godkänner det en gång, och igen om vi gör en viktig ändring.", the full terms, "Jag godkänner villkoren" or "Logga ut". Only then does the person become "Aktiv" for the editors. After an important change a dialog that cannot be closed covers the page: "Villkoren har ändrats", "Läs och godkänn dem för att fortsätta.", "Det du har skrivit finns kvar."

#### 8. The list of texts: `/redaktion`

`MyTextsPage.tsx`, in the frame of `ContributorPages.tsx` and `Frame.tsx`. The bar: "Redaktion", "Till webbplatsen", language switch, "Inloggad som {name}", "Logga ut". The menu: "Mina texter". The footer: "Villkor för skribenter", "Integritetspolicy", "Kontakt".

- Empty: "Du har inga texter än.", "Skriv din första text". Otherwise the button "Ny text" and the texts, the last saved first.
- States: "Utkast", "Väntar", "Returnerad", "Avböjd", "Schemalagd", "Publicerad".
- Lines such as "Sparad {time}", "Inskickad {time}", "Returnerad {time}", "Publiceras {time}", "Raderas {date}". Without a headline: "Utan rubrik"; without a language: "Inget språk valt".
- A box "Texter som är dina utkast igen" tells about texts that an editor has taken down or whose time was cancelled, until the writer opens them.
- A published text has "Öppna på torgnymagasin.se" and "Kopiera länk" ("Länken är kopierad.").

#### 9. Writing: `/redaktion/texter/ny` and `/redaktion/texter/:id`

`WriteTextPage.tsx`, `WritingParts.tsx`, `BodyField.tsx`. Heading "Ny text" or "Redigera text".

| Field | Choices and hints | Largest |
|---|---|---|
| "Språk" | "Välj språk", Swedish or English. Nothing is chosen from the start. | |
| "Föreslå format" | "Inget förslag", "Analys", "Krönika", "Förklaring", "Intervju" | |
| "Föreslå sektion" | "Inget förslag", "Politik", "EU", "Analys", "Debatt", "Idéer" | |
| "Rubrik" | | 300 characters |
| "Ingress" | | 2,000 characters |
| "Text" | "En tom rad mellan styckena. Knapparna sätter in tecken som visas formaterade i förhandsgranskningen." Buttons: "Mellanrubrik", "Citat", "Fet", "Kursiv", "Länk", "Punktlista", "Numrerad lista", "Bild" | 200,000 characters |
| "Huvudbild" | The file, then "Alternativtext" ("Beskriv vad bilden visar, för den som inte kan se den.") and "Fotobyline" ("Till exempel: Foto: Anna Ek") | Alt text 1,000, photo credit 300 |

Keys: Ctrl or Cmd with B, I and S. The link dialog asks for "Text" and "Adress" ("En webbadress, en sida på Torgny som /eu, eller en e-postadress.").

The panel "Klar?" has the state ("Inte sparad än", "Ej sparade ändringar", "Sparar…", "Sparad"), "Skicka in", "Spara", "Förhandsgranska" and, for a saved draft or returned text that was never public, "Radera". Below: "”Skicka in” sparar också dina ändringar.", "En redaktör läser texten och kan ändra i den innan den publiceras." and "Redaktionen får ett mejl när du skickar in en text, men högst tre per dygn om just dina texter. Skickar du in fler gånger kommer texten ändå fram och syns i redaktionens verktyg."

- Nothing is saved automatically. The browser warns before unsaved text is lost.
- A longer text than the limits gives "Texten i fältet är för lång.", without the number.
- If the text was saved in another tab or device: "Texten har ändrats någon annanstans", "Det finns en nyare version, sparad {time}. Det som står här är inte sparat.", with "Kopiera min text", "Ladda den nyare versionen" and "Behåll det som står här".
- Deleting: "Radera "{headline}"?", "Texten, bilderna och kommentarerna försvinner. Det går inte att ångra.", "Radera texten". A text waiting for a decision cannot be deleted before it is taken back.

#### 10. Pictures

`ImageUpload.tsx`, `imageFile.ts`, `PrivatePictures.tsx`. "Bild i texten": "Bildfil" ("JPEG, PNG eller WebP, högst 10 MB."), "Alternativtext" (required), "Bildtext", "Fotobyline", "Infoga bild".

- The browser scales the picture to at most 1,600 pixels on the longest side and draws it again, so position data in the file disappears. The stored file is at most 5 MB.
- A new text is saved first: "Texten är sparad som utkast, så att bilden kan läggas till."
- At most 50 files in one text ("Texten har redan 50 bilder. Ta bort någon som inte används, eller vänta till i morgon.") and 100 in 24 hours ("Du har laddat upp 100 bilder det senaste dygnet. Försök igen i morgon."). Files that are no longer used and older than 24 hours are removed at night.
- Before the text is public, only the writer, and the editors once it is submitted, can open the picture. Writers have no search of Wikimedia Commons.

#### 11. Preview

Dialog "Förhandsgranskning", "Så här ser texten ut för läsarna. Länkar öppnas i en ny flik.", "Tillbaka till texten". It shows what is in the form, saved or not. Without a headline: "(Rubrik saknas)".

#### 12. Submitting, waiting, taking back

To submit, the text needs a language, headline, standfirst and body, links that work, and alt text for the lead image and every picture. The photo credit is not required. What is missing is listed: "Välj språk.", "Skriv en rubrik.", "Skriv en ingress.", "Skriv en text.", "Beskriv huvudbilden.", "En bild i texten saknar beskrivning." The text is then saved but not sent: "Texten är sparad som utkast, men inte inskickad."

After submitting: "Texten är inskickad.", state "Väntar", the page is read-only. "Du kan ta tillbaka texten tills en redaktör har bestämt sig. Då kan du ändra den och skicka in den igen.", "Ta tillbaka", then "Texten är ett utkast igen." Too late: "En redaktör hann före: texten är returnerad." (or "avböjd", "schemalagd", "publicerad").

The writer gets no e-mail that confirms the submission. Torgny's mailbox gets "En text väntar på beslut" with headline and name: at most 3 for one writer in 24 hours (more are dropped), 10 of this kind and 20 about texts in all (more wait). An e-mail that fails is tried every hour and given up after 71 hours.

#### 13. What the editor does: `/redaktion/inkommet`

"Inkommet" lists waiting texts, the oldest first, with "Inskickad igen" and "Profil saknas", and below "Inte längre här", 20 at a time from the last 12 months. On a text (`SubmissionPanel.tsx`, `DecisionDialog.tsx`) the editor sees who sent it and what the writer suggests, may change and save the text, and chooses:

| Choice | Needs | What the writer meets |
|---|---|---|
| Publish now or at a time | A profile, a section and the usual checks. Without a suggestion the format is "Krönika". | 14 and 17 below |
| "Returnera" | "Kommentar till {name}", at most 2,000 characters | The comment, but not who wrote it ("{name} läser kommentaren, men ser inte vem som skrev den.") |
| "Avböj" | The same. Cannot be undone. | The text as it is now, and the comment |

The editor's saved changes follow with the text. The label "contributor" and the byline cannot be changed. The writer is not told about changes while the text waits. The profile is hidden until the first text is public.

#### 14. E-mails about a decision

`supabase/functions/_shared/textMail.ts`. Plain text in the writer's language, with the headline, "Öppna texten här. Du behöver logga in:" with a link, and "Har du frågor? Svara på det här mejlet eller skriv till Torgny på …".

| Event | Subject | Says |
|---|---|---|
| Returned | "Din text har fått en kommentar" | "Redaktionen har returnerat din text med en kommentar. Kommentaren finns i Torgnys verktyg. Där kan du ändra texten och skicka in den igen." |
| Declined | "Beslut om din text" | "Redaktionen har beslutat att inte publicera din text. Det finns en kommentar till beslutet i Torgnys verktyg." |
| Published | "Din text är publicerad" | "Din text är publicerad i Torgny. Här kan alla läsa den:" and the article's address |
| Time set | "Din text publiceras {day}" | "Din text är antagen. Den publiceras i Torgny den {time}, svensk tid." |
| Time changed | "Din text publiceras {day}" | "Din text har fått en ny tid. …" |
| Taken down or time cancelled | "Din text är inte publicerad" | "Din text är inte publicerad i Torgny. Den är ditt utkast igen. Du kan ändra den och skicka in den igen." |

The comment itself is never in the e-mail. A new event replaces an older e-mail that is not sent yet. No e-mail goes out when an editor updates a published text, or when access is removed or given back.

#### 15. A returned text

State "Returnerad", "Kommentar från redaktionen", and when it applies "En redaktör har ändrat i texten." The writer changes the text and submits again with "Skicka in", or deletes it. It stays "Returnerad" until then.

#### 16. A declined text

State "Avböjd", read-only with the comment, "Raderas {date}": 12 months after the decision. A text that has been public is kept instead. It cannot be submitted again.

#### 17. Scheduled, published and taken down

- Read-only, with "Vill du ändra något? Skriv till {address}". "Texten har varit publicerad. Skriv till Torgny om du vill att den tas bort."
- Taken down: "Texten avpublicerades {time}. Du kan ändra den och skicka in den igen."; cancelled: "Tiden för texten togs bort {time}. …". The text is a draft for the writer, but until the writer saves a change an editor can still change and publish it. If that happens: "Texten är publicerad igen och kan inte ändras här."
- Only an administrator deletes a text that has been public.

#### 18. When the writer stops

Nothing in the tool lets a writer leave; an editor removes the access ("Ta bort tillgång"), which applies at once and sends no e-mail. Waiting texts are taken back. Unpublished texts are deleted after 30 days, except those once accepted or public, which go back to the editors. Access can be given back; until the person is deleted after 12 months. Name, e-mail address, decisions and the account then go; published texts stay with name and profile. An unused invitation goes 12 months after it was last sent. The nightly jobs run between 02:29 and 03:41 UTC.

### Showing the Screens Without Live Data

| Way | What it gives | Limits |
|---|---|---|
| Cypress with `cy.stubEditorial()` (`cypress/support/editorialStub.ts`) | The whole tool with made-up people: `EDITOR` is Anna Ek, `CONTRIBUTOR` is Nils Prov at example.org. `cy.signInAsContributor()` and `cy.signInAsEditor()`. It remembers what is saved, so one test can write, submit, return, change and publish by signing out and in. | Works only inside Cypress. Time stands at 2026-12-15 (`NOW`). Every uploaded picture is shown as `public/images/sample/turbines.webp`. |
| `#kod=` with `LINK_CODE`, or `#kod=fel` | The password page, and the invalid link | |
| `stub.terms = { version, first: true }` | The page with the terms | |
| `cy.stubArticlesApi()` with `cypress/fixtures/site.ts` | The public site with made-up writers and credited sample pictures | |
| `npm run stub:articles` with `npm run preview` | The public pages in an ordinary browser, on port 4173, with a build that has `http://localhost:54321` and a placeholder key | Has nothing for `/redaktion` |

`cypress.config.ts` has `video: false` and a view of 1280 by 800; specs also use narrower ones. E-mails are neither sent nor drawn anywhere; their text can be taken from the two functions above, which are pure. An ordinary browser outside Cypress can show the tool only against a real Supabase, or with a stand-in that does not exist today.

### Where Links and Files Could Go

| Place | What holds there |
|---|---|
| `/skribenter` | Approved wording in both languages, `ContributorsPage.test.tsx`, `contributor.cy.ts` and the exact links in them |
| Invitation e-mail | `accessMail.ts`: two versions in two languages, `accessMail.test.ts`, and a deploy of the function `access` |
| Tool | Footer in `ContributorPages.tsx`, the empty list in `MyTextsPage.tsx`, the panel in `WriteTextPage.tsx`; texts in `texts.ts` in both languages |
| `/skribentvillkor` | An agreement; a change there needs a new version |

Static files:

- `public/` holds only the wordmark and `images/`. A file there is served at its path. A name that does not exist gives `index.html` with status 200, not a 404.
- `netlify.toml` sets no `Cache-Control`, and for every address `X-Frame-Options: DENY` and `frame-ancestors 'none'`. A PDF of Torgny's own can therefore be opened or downloaded, but not framed in a page, not even Torgny's. No other content policy exists, so neither `<video>` nor an outside player is stopped.
- The Netlify function in front of every page (`src/preview/edge.ts`) removes the request header `Range`, except for `/redaktion`, `/assets/*`, `/images/*`, `/bilder/*`, `/.netlify/*` and the wordmark. A video under another path would be sent whole at every request: no seeking, and Safari may not play it. Under `/images/`, or with its folder added to `excludedPath`, it is not touched.
- The buckets at Supabase take only pictures of at most 5 MB.
- A change in `public/` runs all checks and a full deploy; one in `docs/` does not.
- Lighthouse in CI tests `/`, one article and `/eu` (largest paint 2.5 s, layout shift 0.1), not `/skribenter`.

### What the Policy and the Terms Say About a Video Host

Policy version 3 (`src/domain/privacyPolicy.ts`): no visitor statistics, tracking or advertising networks, no cookies of Torgny's own, no consent asked for, and a closed list of recipients: Netlify, Supabase, Resend, one.com and Anthropic. An embedded player from another company would receive the visitor's address and perhaps set cookies, and makes those statements untrue: a new version in both languages, `PrivacyPage.test.tsx` and the product owner's approval. A plain link to another site, or a file served by Netlify, adds no recipient. The terms say nothing about guides or video. A narration made in advance sends nothing about visitors to ElevenLabs.

### APIs Discovered

`access` (`invite`, `resend`, `open`, `use`, `forgot`, `status`, `clean`), `mail` and `pictures`, and the database functions `tool_me`, `contributor_*`, `access_*` and `mail_*`. They are in `api-documentation.md`. The guide needs no new one.

### Frameworks & Libraries

React 19, react-router 7, Tailwind 4, `supabase-js` 2 in the tool. `package.json` has no library for PDF, screen recording, video or speech. Cypress 15 (screenshots, and video if turned on) and Lighthouse CI are the only tools that drive a browser. In CI the runner's own `google-chrome` is used headless, and Chrome can print a page to PDF; that is platform knowledge and not used in the project today.

### Test Coverage

- **Directories**: beside the code in `src/` and `supabase/functions/_shared/`; `supabase/tests/`; `cypress/e2e/` with six specs for contributors (`-entry`, `-writing`, `-pictures`, `-decisions`, `-after`, `-leaving`).
- **Frameworks**: Vitest, Cypress with axe, pgTAP.
- **Coverage Config**: 80% of the lines in `src/`.

### Code Quality Indicators

- **Linting**: ESLint and strict TypeScript in CI; Prettier is not checked.
- **CI/CD**: a merge to `main` runs all checks and deploys database, eight functions and site. The deploy also requires `TERMS_APPROVED` and `PRIVACY_APPROVED` to be true.
- **Documentation**: the files for contributors open with comments that name the rules they follow.

### Technical Debt Signals

None that stops the guide. Text that the guide would repeat stands in five places (site, tool, e-mails, terms, policy), with different words for the same thing; see below.

## Handoff Summary

**Intent-relevant finding**: The whole path from invitation to publication is built and live, and every screen of it can be shown with made-up people inside Cypress, which can also take the pictures and the film. Only the e-mails have no picture of their own. A PDF or video can be served from the site itself without changing the policy, if it is kept away from the function that removes `Range`.

**Risks / follow-up**: what a guide would run into.

1. `/skribenter` tells only about e-mail. Nothing there mentions the invitation, the account, the tool or the terms.
2. It asks for "en debattartikel, en analys eller en kommentar", but the formats to suggest are Analys, Krönika, Förklaring and Intervju. "Debatt" is a section.
3. The same decision has different words: "Avböjd" in the tool, "tackar nej" in terms and policy, "beslutat att inte publicera" in the e-mail. "Returnerad" is "fått tillbaka" in the policy. "Schemalagd" is "antagen" in the e-mail and "godkänd" in terms and policy.
4. The terms say that a declined text is deleted after 12 months. In the code one that has been public is kept, and one that was never accepted goes after 30 days if the access ends first. The policy has these cases, the terms do not.
5. The page says that the editors read everything; the policy says that one person at the company reads the mailbox.
6. Somebody without access, also a former writer, reads that the account "inte är upplagt som redaktör".
7. Limits shown only when they are passed: 50 and 100 pictures, 72 characters in a password, and the lengths of texts, where the message does not even give the number. The project's rule is that a limit is explained in the interface.
8. No e-mail confirms a submission, and none tells that access was removed or given back.
9. The policy says that editors do not see a draft before it is submitted. A text that was taken down is a draft, and editors can still open and publish it until the writer saves a change.
10. `Range` is removed for files outside the listed paths, see above.
11. The guide will show labels, limits and times that stand in code. A later change makes it out of date, and no test ties them together.
