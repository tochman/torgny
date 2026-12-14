# Intent Backlog — Implement the Torgny design

Prioritised with MoSCoW and ordered dependency-first. Proto-units are later broken into build steps.

| # | Proto-unit | What it delivers | MoSCoW | Depends on | Source |
|---|---|---|---|---|---|
| P1 | Design foundation | Tailwind v4 with Torgny tokens (colour, type, spacing, motion), chosen self-hosted fonts, focus ring, base reading styles | Must | Mockup approval | Q3, Q4 |
| P2 | Content model | Formats, topics/sections, coverage area, contributors, multiple topics per article, opposing-views pairs, ad content with sponsor and label; migrations and RLS | Must | — | intent Q6 |
| P3 | Sample content | Production and local seed mirroring the mockup, with openly licensed lead images and the two avatars | Must | P2 | Q6 |
| P4 | Image treatment | Monochrome, orange diagonal shape, halftone dots and grain applied automatically | Must | P1 | Q5 |
| P5 | Site shell | Header (wordmark, tagline, navigation, disabled search/Prenumerera/account with "Kommer snart"), mobile menu, footer, SV/EN interface switch | Must | P1 | Q1, Q2, Q7 |
| P6 | Shared components | Content label, lead story, article card, Big Question, Opposing Views, notice, monitor item, contributor card, ad placement, reading time, empty and loading states | Must | P1, P4 | intent Q6 |
| P7 | Homepage | The mockup's grid, desktop and mobile | Must | P3, P5, P6 | Q1 |
| P8 | Article page | Restyled header, ingress, byline with avatar, reading time, body, format label | Must | P5, P6 | Q1 |
| P9 | Section pages | Politik, EU, Analys, Debatt, Idéer, Skribenter listings with empty-state explanations | Should | P6 | Q1 |
| P10 | Contributor profile | Portrait, name, role, bio, article count, published work; "+ Följ" disabled | Should | P6 | Q1 |
| P11 | Motion | Hover/focus, skeleton → content fade, card hover lift, lead headline text reveal, "learn more" hover; reduced motion | Should | P6 | Q8 |

## Won't have (this time)

Sign-in, subscriptions, search, following, ad serving, dedicated Big Question and Opposing Views pages, preferred-language content ordering, editor tools, comments.

## Assumptions & Open Questions

None.
