# Mockups: contributors write for Torgny (US-0201)

**The pictures:** https://claude.ai/artifact/JdRQqn848Tu7ad2DtmKyTG (only you can open it). The source is in `canvas/project/`, drawn by `canvas/build.py`. Names, addresses and texts in the pictures are made up.

There were no earlier sketches for this work, because the plan skips them. The mockups build directly on `stories.md`, `requirements.md` and `team-practices.md`, on your answers in `refined-mockups-questions.md`, and on how the editor tool looks today.

## Sources

- Q1: contributors write inside the editor tool, with a shorter menu
- Q2: editors find submitted texts under "Inkommet", with the number that waits
- Q3: an e-mail when a published text is taken down, or a set time is changed or cancelled
- Q4: an editor can publish a taken-down text again until the contributor has saved a change

Q3 and Q4 changed FR8.4 and FR9.1 and added AC5.3.5 and AC5.4.6. Your request for changes at the gate added FR11.7, AC6.2.6 and AC6.2.7, about texts that have once been public, and AC6.1.7 and AC6.1.8, about stopping an invitation. FR1.8, FR11.3 and AC5.4.4 are more exact.

## How it fits together

Everybody signs in at `/redaktion`. Who you are decides what you get there.

| Address | Contributor | Editor |
|---|---|---|
| `/redaktion` | Mina texter | Artiklar, as today |
| `/redaktion/texter/ny`, `/redaktion/texter/:id` | Write or read one text of their own | "Sidan finns inte i redaktionen" |
| `/redaktion/inkommet`, `/redaktion/inkommet/:id` | "Sidan finns inte i redaktionen" | The texts that wait, and one of them |
| `/redaktion/skribenter` | "Sidan finns inte i redaktionen" | Contributors, now with access |
| All other pages in the tool | "Sidan finns inte i redaktionen", with the link "Till mina texter" | As today |
| `/redaktion/losenord` | Choose a password, or ask for a link. Open without signing in | The same |
| `/skribentvillkor` | The terms. A public page for everybody | The same |

"Inside the editor tool" means the same address, look and sign-in. A contributor still never sees the editors' pages (FR2.1, AC1.4.1), and the database refuses them if they try (NFR1). The name before the menu is "Redaktion" for both.

**Contributor's way:** invitation by e-mail → choose password → accept terms → Mina texter → write → submit → waiting → returned, declined, scheduled or published.

**Editor's way:** Skribenter → invite → Inkommet → read and change → publish, set a time, return or decline.

## Screens

| Picture | Shows | Stories |
|---|---|---|
| Mina texter | The list in every state, and the message about a text that was taken down | US2.2, US5.4 |
| Skriv: en returnerad text | The comment first, the fields, the main picture, and submitting | US2.1, US2.3, US2.5, US3.1, US4.3 |
| Mobil: texten väntar | Received, read only, and take back | US3.1, US3.2 |
| Mobil: något saknas | What is missing, in a list and at the field | US3.1 |
| Mobil: välj lösenord | The page behind the link in the invitation | US1.2 |
| Mobil: länken fungerar inte | Used, expired or wrong link, and what to do | US1.2, US1.5 |
| Mobil: glömt lösenordet | The same answer for every address | US1.5 |
| Villkoren vid första inloggningen | In English, before anything can be written | US1.6 |
| Redaktör: Inkommet | What waits, and what has left the list | US4.1 |
| Redaktör: läs, ändra och bestäm | The four decisions, the contributor and earlier decisions | US4.1, US4.2, US5.2 |
| Dialog: returnera | A comment is required, and saved changes go along | US4.3 |
| Dialog: avböj | It is final, and which version the contributor sees | US4.4 |
| Någon hann före | Two people acted at the same time | US3.2, US4.2 |
| Redaktör: Skribenter | Access as active, invited, removed or without account | US1.1, US5.2, US6.1 |
| Dialog: bjud in | Name, address, language and profile | US1.1, US5.2 |
| Dialog: adressen är känd | A removed contributor gets the access back instead of an invitation | US1.1, US6.1 |
| Dialog: ta bort tillgång | What happens to the person's texts, in numbers | US6.1 |
| Dialog: profil som inte syns än | The profile before and after it is public | US5.2 |
| Redaktör: avpublicerad text | Before and after the contributor has saved a change | US5.4 |
| Dialog: ta bort tiden | Cancelling a set time asks first | US5.4 |

**Not drawn, because they look as they do today:** sign-in (US1.3, US1.4) with a link "Glömt lösenordet?" in place of today's help text; the preview (US2.4); the published article, lists and profile (US5.1); the privacy policy (US6.3), and the public page with the terms, which uses the same layout as the policy.

**No page:** the automatic deletion (US6.2), the written steps (US6.4) and the e-mail to Torgny's mailbox (US4.5).

## E-mails

All are plain text, in the contributor's language. None contains the text or a comment (FR9.3). Every e-mail about a text has a link to it in the tool.

| When | Subject in Swedish | Says |
|---|---|---|
| Invited | Du är inbjuden att skriva för Torgny | What it is, the link, how long it is valid, where the terms are, ignore it if unexpected |
| Invited, has an account | Du är inbjuden att skriva för Torgny | The same, but sign in with your present password |
| New password | Välj ett nytt lösenord | The link, and that the password also applies in Fulcrum |
| Returned | Din text har fått en kommentar | The headline, that there is a comment to read, and the link to the tool |
| Declined | Beslut om din text | The headline, that there is a decision and a comment to read, and the link to the tool |
| Published | Din text är publicerad | The headline, the link to the article and the link to the tool |
| Time set or changed | Din text publiceras [datum] | The headline, the time and the link to the tool |
| Time cancelled or taken down | Din text är inte publicerad | The headline, that it is a draft again, and the link to the tool |

"The same address in Fulcrum" is said on the pages and in the e-mails to everybody, so it reveals nothing about anybody.

## Decisions I made

You can change any of these.

- **Archiving is the same as taking down.** The approved AC5.4.1 says that an archived text becomes the contributor's draft. An editor can restore it until the contributor has saved a change.
- **A text that has once been public is deleted only by an administrator** (FR11.7). You asked for this at the gate. It has no "Radera" for the contributor in any state, and is never deleted automatically. The administrator can delete it in every state without archiving it first.
- **When access is removed, editors get a text that has been public back after 30 days,** as it was last public or accepted. Until then the contributor's changes are kept, in case the access is given back.
- **An invitation can be stopped** with "Ta bort tillgång". The person gets no e-mail about it.
- **A declined text is shown as the editor last saved it,** and the editor is told before declining.
- **A removed contributor is not invited again.** The dialog offers to give the access back.
- **"Lägg till skribent" stays** for people who have a profile but no account, such as those who write by e-mail.
- **Submitting also saves.** Nobody has to press two buttons in the right order.
- **A decision asks first** when it takes something away or sends something: return, decline, take down, cancel a time. Publishing works as for other articles today.

## Assumptions & Open Questions

- [assumption] "Minst 12 tecken" is an example. The real rule is a shared setting in Supabase that nobody has looked up yet.
- [assumption] The address to Torgny in the pictures is made up. The one used today on the contact page is used in the tool.
- How Torgny may use a text is left blank in the terms until the lawyer has answered.
- Who looks up the live Supabase settings must be known before Contract Design.
