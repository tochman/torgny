# Refined mockups — Implement the Torgny design

**Visual mockups:** canvas "Torgny — refined mockups", https://claude.ai/artifact/AjqCVXR6HNmSbqiCW83LiK. The source is in `canvas/project/` beside this file; the image crops used are in `canvas/img/`.

They build on the approved wireframes (https://claude.ai/artifact/MWyeSAUejU3C6P9kNr7Hnf), the user flows and `requirements.md`.

## Decisions taken in this stage

| Decision | Choice | Source |
|---|---|---|
| Orange use | Only where contrast holds: content labels (black text on #FF5A00, 6.0:1), image shapes, active-section underline, the focus ring on dark surfaces and hover underlines. Links and small text stay black. | Q1 |
| Surfaces | White page; warm white (#F4F2EF) only for set-apart blocks: the article hero text panel, the Big Question card, the profile header, "Om skribenten" and empty states | Q2 |
| Typefaces | Archivo 500–900 for headings, labels, UI and metadata; Source Serif 4 400/600 for article body text | rough mockups Q5 |

## Screens

| Artboard | Requirements shown | Notes |
|---|---|---|
| Startsida · desktop 1440 | FR4.1, FR4.4, FR5.1, FR6.1–FR6.5, FR3.1, FR1.3 | 8:5 grid: lead analysis (headline 50 px / 900) beside its treated photo; Big Question on warm white; Opposing Views as two linked halves split by an orange diagonal; a four-up row of Notis, EU-monitor, contributor card and the dark, always-labelled ad. The disabled search, Prenumerera and account controls share one "Kommer snart" caption. |
| Startsida · mobil 390 | FR6.4, FR4.2 | Mockup order. The lead and Big Question are image-first; Opposing Views stacks its two sides; Notis and EU-monitor become text-plus-thumbnail rows; the contributor and ad keep their labels. |
| Artikel · desktop 1440 | FR7.1–FR7.6, FR3.2 | Warm-white hero text panel (label, coverage area and topic, headline 58 px, ingress) beside the full-height photo with its credit; byline row with portrait, linked name, date, reading time and language badge; 720 px reading column in Source Serif 4 21/1.65; Archivo subheading; pull quote with the orange quotation mark hanging outside the column; figure with caption and credit; "Om skribenten" box. |
| Sektionssida (EU) | FR8.1–FR8.5, FR10.2 | Section name 88 px with the orange slash from the wordmark; description; format chips (Alla pressed); a lead item; three cards (the first drawn in its hover state: lifted, with a tinted shadow and underlined headline); "Visa fler artiklar"; empty state and skeleton loading state. |
| Skribentprofil | FR9.1 | Square treated portrait beside the warm-white header with SKRIBENT label, name, role, bio, topics, disabled "+ Följ" with "Kommer snart", and article count; their articles in both languages, each with its language shown. |
| Meny öppen · engelskt gränssnitt | FR4.2, FR4.3, FR4.4, FR5.1 | The menu in English for review of the English labels: Politics, EU, Analysis, Debate, Ideas, Contributors; Svenska/English switch; disabled Subscribe, Search and Sign in with "Coming soon"; About Torgny. The close button is drawn with its focus ring. |

The tablet layout (834) follows the wireframe: the compact header and menu from mobile, the lead story in two columns and the other modules in a two-up grid. It is not drawn again here.

## Imagery in the mockups

The photos in the mockups are crops of the reference images in `assets/design/`, which already carry Torgny's treatment. They show the intended result. In the build, sample photos are openly licensed originals and the treatment is applied automatically (FR3.1, FR11.2); see `design-system-mapping.md`.

## Sample copy

The headlines and names (Bart Ketling, Erik Lund, Sofia Nilsson, Nordic Energy Group) are the fictional sample content from the homepage reference, as agreed in scope. The article body and bio text are sample copy written for the mockups and become the seeded sample content.

## Assumptions & Open Questions

- [assumption] The disabled header controls on desktop share one "Kommer snart" caption under the group, and the "+ Följ" control has its own caption, so each unavailable control has visible text without crowding the header.
- [assumption] Photo credits show as a small black tag on the image corner on the article hero, and under the image in figures; cards do not show credits, the article does.
