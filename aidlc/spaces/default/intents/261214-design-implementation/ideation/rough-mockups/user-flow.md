# User Flows — Implement the Torgny design

Persona: a reader of the public site (intent Q2). No sign-in.

## Flow 1: From the homepage to an article and its author

```
Startsida ──click a card──▶ Artikel ──"Alla 42 artiklar →"──▶ Skribentprofil ──click a card──▶ Artikel
    │                          │
    │                          └─ byline name ─▶ Skribentprofil
    └─ SKRIBENT card ─────────────────────────▶ Skribentprofil
```

1. Startsida → reader picks a card (whole card is the link) → the article opens at the top, with the hero.
2. Artikel → reader reads; "Om skribenten" or the byline → the contributor profile.
3. Skribentprofil → the contributor's other articles → another article.

**Success:** the reader can always see who wrote what, and in which format and language.

**Error paths:**
- Unknown article address → the "not found" page with a link to the homepage.
- The service is unavailable → error message with "Försök igen".

## Flow 2: Browsing a section

```
Header nav ──"EU"──▶ Sektionssida ──chip "Notis"──▶ filtered list ──(none)──▶ empty state ──"Visa alla"──▶ full list
                          └─ "Visa fler artiklar" ─▶ next page appended
```

1. The reader picks a section in the header (desktop) or the menu (mobile/tablet).
2. The section page lists all formats; the reader narrows it with one format chip at a time.
3. No match → an empty state that explains and offers "Visa alla".
4. "Visa fler artiklar" loads the next page in place.

## Flow 3: Switching the interface language

```
Any page ──SV|EN──▶ same page, interface text in English (menus, labels, buttons, dates)
```

- Article text stays in its own language; the article's language badge says which.
- The choice is remembered on this device.
- `<html lang>` follows the interface language; each article carries its own `lang`.

## Flow 4: Mobile navigation

```
☰ ──▶ menu opens (focus trapped) ──section──▶ section page (menu closes)
                                  └─ Esc / ✕ ──▶ menu closes, focus back on ☰
```

## Flow 5: A control that isn't available yet

Prenumerera, Sök, the account icon and "+ Följ" are disabled buttons with the visible text "KOMMER SNART". They can't be activated, and screen readers announce them as unavailable. Nothing pretends to work.

## Assumptions & Open Questions

- [assumption] The interface language choice is stored in the browser (no account exists); the default is Swedish.
- [assumption] Section and profile lists show 9 items per page, with "Visa fler artiklar" adding the next 9.
