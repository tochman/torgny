# Wireframes — Implement the Torgny design

**Visual wireframes:** canvas "Torgny — rough mockups", https://claude.ai/artifact/MWyeSAUejU3C6P9kNr7Hnf. The source is in `canvas/project/` beside this file.

Fidelity: grey boxes for images, black blocks for content labels (these become signal orange), real copy from the homepage mockup. The typeface choice is shown in real type on the "Typsnittspar" board.

## Decisions taken in this stage

| Decision | Choice | Source |
|---|---|---|
| Screen sizes | Mobile (390), tablet (834) and desktop (1440); mobile-first | Q1 |
| Menu icon (☰) | Mobile and tablet only; desktop shows inline navigation | Q2 |
| Article layout | Editorial hero: treated lead image full width, label, headline and ingress beside it (desktop) or below it (mobile), then a narrow reading column | Q3 |
| Mobile homepage order | Mockup order: lead analysis → The Big Question → Opposing Views → Notis → EU-monitor → contributor → ad | Q4 |
| Typefaces | Archivo (headings, labels, UI, metadata) + Source Serif 4 (article body); self-hosted, SIL OFL | Q5 |

## Screens on the canvas

| Board | What it shows |
|---|---|
| Startsida · desktop 1440 | Header (wordmark, tagline, six sections, disabled search / Prenumerera / account with "KOMMER SNART", SV/EN switch); 7:5 grid: lead ANALYS story / THE BIG QUESTION + MOTSTRIDIGA PERSPEKTIV; four-up row: NOTIS, EU-MONITOR, SKRIBENT card (disabled "+ Följ", article count), ANNONS (dark, always labelled); footer |
| Startsida · surfplatta 834 | Compact header (wordmark, tagline, disabled Prenumerera, SV/EN, menu); lead story as two columns; 2-up grid for the other six modules |
| Startsida · mobil 390 | Header with wordmark, SV/EN, menu; modules stacked in mockup order; small modules as text + square image rows |
| Artikel · desktop 1440 | Editorial hero (label + topic, headline, ingress beside full-width treated image); byline row (avatar, name, role, date, reading time, language badge); 720px reading column with subheading, pull quote with hanging quotation mark, inline figure with credit; "Om skribenten" box linking to the profile |
| Artikel · mobil 390 | Image first, then label, headline, ingress on warm white; byline; reading column; pull quote mark hangs inside the margin |
| Mobilmeny · öppen | Full-height dark menu: six sections, Svenska/English switch, disabled Prenumerera, Sök, Logga in ("KOMMER SNART"), Om Torgny |
| Sektionssida (EU) | Section title and description; format filter chips (Alla, Analys, Notis, EU-monitor, The Big Question, Motstridiga perspektiv); lead item; three-up cards; "Visa fler artiklar"; empty state and skeleton loading state |
| Skribentprofil | Portrait, SKRIBENT label, name, role, bio, topics, disabled "+ Följ", article count; their published articles (both languages), "Visa fler" |
| Typsnittspar | The three pairings in real type; A chosen |

## Screen states

| State | Where shown | Behaviour |
|---|---|---|
| Loading | Section page | Skeleton blocks that fade into content (reduced motion: no fade) |
| Empty | Section page | Says what is missing and offers "Visa alla"; never a blank list |
| Error | All data views | Plain-language message and "Försök igen" (unchanged from the current app's error view) |
| Disabled controls | Header, menu, contributor card, profile | Visibly disabled, with the "KOMMER SNART" text label (not colour alone) |
| Very long headline | Cards | Wraps; cards grow in height rather than clipping |

## Accessibility notes per screen

| Screen | Headings | Landmarks | Keyboard entry |
|---|---|---|---|
| Startsida | h1 = lead story headline; h2 = Big Question; h3 = other modules | header, nav, main, aside (ad), footer | Skip link → main; Tab order follows the visual order |
| Artikel | h1 = headline; h2 = body subheadings | header, nav, main > article, aside (about the author), footer | Skip link → article headline |
| Mobilmeny | none (nav list) | nav "Huvudmeny" | Menu button; focus is trapped in the open menu; Esc closes and returns focus |
| Sektionssida | h1 = section name; h2 = lead item; h3 = cards | header, nav (with aria-current), main, footer | Skip link → filter chips (toggle buttons with aria-pressed) |
| Skribentprofil | h1 = contributor name; h2 = "Publicerat av …"; h3 = cards | header, nav, main, footer | Skip link → name |

## Information architecture

```
Startsida
├── Politik ─┐
├── EU       │  section pages (format filter)
├── Analys   │
├── Debatt   │
├── Idéer    │
├── Skribenter ── list of contributors → Skribentprofil
├── Artikel (from any card) → Om skribenten → Skribentprofil
└── Footer: Om Torgny · Kontakt · Svenska / English
```

## Assumptions & Open Questions

- [assumption] "Skribenter" in the navigation opens a listing of contributors (cards linking to profiles), not of articles.
- [assumption] Desktop shows the SV/EN switch in the header next to the disabled controls; there is no desktop menu.
- [assumption] The ad module is placed only where the mockup has it (homepage, last in the four-up row); there are no ads on article, section or profile pages in this version.
