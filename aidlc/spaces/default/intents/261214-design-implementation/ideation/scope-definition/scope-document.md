# Scope Document — Implement the Torgny design

Builds on the approved intent: make the live site look and feel like Torgny's defined identity for readers. Design and build everything visible in the homepage mockup, including its content model. Success is your sign-off on the canvas mockups and built pages that match them.

## In scope

| Area | What is included | Source |
|---|---|---|
| Pages | Homepage as in the mockup; article page restyled; site header and footer | Q1 |
| Pages | A listing page for each navigation item: Politik, EU, Analys, Debatt, Idéer, Skribenter | Q1 |
| Pages | Contributor profile page (portrait, name, role, bio, article count, published articles) | Q1 |
| Homepage modules | Lead story (ANALYS); The Big Question; Opposing Views (two sides, two authors); NOTIS; EU-MONITOR; contributor card (SKRIBENT); ANNONS placement | intent Q6 |
| Content model | Format, topic/section, coverage area and contributor become structured data; articles can carry several topics; opposing-views pairs link two pieces; ads are content with a sponsor name and an explicit ANNONS label | intent Q6, US-0105, US-0501, US-0901 |
| Excluded-flow controls | Search, Prenumerera, account and "+ Följ" shown but disabled, with a visible "Kommer snart" label, never looking like a working button | Q2 |
| Styling foundation | Tailwind CSS v4 configured with Torgny tokens (colour, type, spacing, motion); existing CSS moved into it | Q3 |
| Typography | 2–3 open-licence font pairings with å/ä/ö support shown in the rough mockups; you choose; self-hosted | Q4 |
| Imagery | Automatic treatment: uploaded photos are shown monochrome, with an orange diagonal shape, halftone dots and grain added by the design | Q5 |
| Content | Sample content mirroring the mockup seeded into production, using the reference images where they fit | Q6 |
| Language | SV/EN switch changes the interface language (menus, labels, buttons) | Q7 |
| Motion | Hover/focus states, skeleton loader fading into content, card hover lift, text reveal on the lead headline, "learn more" hover; reduced motion respected | Q8 |
| Mockups | Rough mockups (wireframes, flow) then real visual mockups in a canvas, desktop and mobile | intent |
| Quality bar | Existing guidelines: WCAG AA contrast, visible focus, nothing scrolls sideways, no thin small text, status never by colour alone | docs/design |

## Out of scope

| Item | Why | Source |
|---|---|---|
| Sign-in, accounts, subscription and payment | Excluded flows; controls shown disabled only | intent Q6, Q2 |
| Search | Excluded flow | intent Q6 |
| Following contributors or topics | "+ Följ" shown disabled | Q2 |
| Ad serving, targeting, campaigns | Ads are entered as content only | intent assumption 2 |
| Dedicated full pages for The Big Question and Opposing Views | Not chosen; they appear as homepage modules and article pages | Q1 |
| Content in the reader's preferred language first | Only the interface language switches | Q7 |
| Editor tools for entering content | Content is seeded; editorial tools belong to EPIC-06 | — |
| Comments and debate participation | EPIC-03 | — |

## Dependencies

1. Tokens, fonts and Tailwind come before every page.
2. The content model and seed data come before the homepage, section and profile pages.
3. The image treatment and card components are shared by the homepage, section pages and profile page.
4. The interface language switch touches every piece of interface text, so it is set up with the layout.
5. Mockup approval (refined mockups) comes before building pages.

## Sequencing

Dependency-first: foundation → content model → shared components → pages → motion polish. No hard deadlines have been named.

## Assumptions & Open Questions

- [assumption] The sample content is fictional but realistic, mirroring the mockup (including the contributor "Bart Ketling" and the sponsor "Nordic Energy Group"). It is public in production until real content replaces it.
- [assumption] The reference images in `assets/design/` are composites, except the two avatars. Lead images for the sample articles therefore come from openly licensed photos (for example Wikimedia Commons), credited, with the automatic treatment applied.
- [assumption] The section pages list articles by format or topic from the same catalogue in both languages, and explain empty sections rather than looking broken (US-0501).
