# Smoke test results: an invitation to write for Torgny (US-0213)

## The flow's final check (CI run 52491923432)

**Passed.** It does not look at the text of the invitation; that was checked by hand below.

## Checks after the deployment (2026-12-29, in Chrome)

| Check | Result |
|---|---|
| `/skribenter` in Swedish | the approved text is shown, and no contributor is listed |
| the same page in English | the approved English text, and the title "Write for Torgny" |
| "Skriv till redaktionen" | opens an e-mail to the editors with the subject "Jag vill skriva för Torgny" (the link's address was read, no e-mail was sent) |
| the address as text | shown in both languages |
| the link on `/om-torgny` | "Skriv för Torgny" |
| the menu item | still "Skribenter" |
| `/skribenter/bart-ketling` | the profile and its article are shown |
| the share preview | "Skriv för Torgny" with the new description |

## Not checked on the site

- Safari, Firefox, a phone and a real screen reader.
