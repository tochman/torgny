# Accessibility checklist — Implement the Torgny design

Target: WCAG 2.2 AA on every page type (NFR1). "Design" means it is satisfied in the mockups and design tokens; "Build" means it is checked in code by tests.

| # | Check | WCAG | Where it is met | Design | Build check |
|---|---|---|---|---|---|
| 1 | Text contrast ≥ 4.5:1 (≥ 3:1 at 24 px+) | 1.4.3 | All text tokens measured in `design-system-mapping.md`; orange never used as text on light surfaces | ✅ | axe colour-contrast on every page type, mobile and desktop |
| 2 | UI component and focus contrast ≥ 3:1 | 1.4.11 | Chip borders ink on white; focus ring ink on light, orange on ink (6.0:1) | ✅ | axe + visual check in Cypress |
| 3 | Information not by colour alone | 1.4.1 | Current section: underline plus `aria-current`; pressed chip: fill plus `aria-pressed`; ad: ANNONS text; disabled: "Kommer snart" text | ✅ | Unit tests on attributes |
| 4 | Visible focus on every control | 2.4.7, 2.4.11 | 3 px ring, 3 px offset, never removed | ✅ | Cypress tabs through header, menu, cards and chips |
| 5 | Keyboard operable, no traps | 2.1.1, 2.1.2 | Menu traps focus only while open; Esc closes | ✅ | Cypress keyboard test for the menu (FR4.3) |
| 6 | Skip link first | 2.4.1 | "Hoppa till innehållet" / "Skip to content" before the header | ✅ | Existing Cypress test kept |
| 7 | One `h1` per page, ordered headings | 1.3.1 | Homepage h1 = lead headline; article h1 = headline; section h1 = name; profile h1 = name | ✅ | Unit tests per page |
| 8 | Landmarks | 1.3.1 | header, nav (labelled), main, aside (ad, author box), footer | ✅ | axe landmark rules |
| 9 | Page language and per-article language | 3.1.1, 3.1.2 | `<html lang>` follows interface language; each card and article has its own `lang` | ✅ | Unit tests (FR5.2, FR5.3) |
| 10 | Images have text alternatives | 1.1.1 | Lead images described; byline portraits decorative (name is beside them); treatment layers `aria-hidden` | ✅ | axe image-alt; seed data check that every lead image has alt text |
| 11 | Target size ≥ 24 px, aim 44 px | 2.5.8 | All buttons and chips 44 px tall; menu items 58 px | ✅ | Spot check in Cypress |
| 12 | Reflow at 320 px, no sideways scrolling | 1.4.10 | Mobile layouts stack; chips wrap | ✅ | Cypress at 320, 390, 834, 1440, 1920 (NFR2) |
| 13 | Text spacing and zoom to 200% | 1.4.4, 1.4.12 | No fixed heights on text containers in the build (the mockups' fixed heights are canvas frames only) | ✅ | Cypress at 200% zoom on article and homepage |
| 14 | Motion can be avoided | 2.3.3 | All movement removed under `prefers-reduced-motion` | ✅ | Unit test on the motion utility; Cypress with reduced motion emulated |
| 15 | Status messages announced | 4.1.3 | Live regions for language switch, filter result count and load more | ✅ | Unit tests |
| 16 | Disabled controls understandable | 1.3.1, 4.1.2 | Disabled state plus "Kommer snart" in visible text and accessible name | ✅ | Unit test on `ComingSoonControl` |
| 17 | Sponsored content identifiable | (editorial rule) | ANNONS label and sponsor name on every ad | ✅ | Unit test on `AdCard` |
| 18 | No small or thin text | NFR5 | Minimum 14 px, weight ≥ 500 | ✅ | Lint rule on Tailwind classes (no `text-xs`, no `font-light`) |

## Assumptions & Open Questions

- [assumption] Screen reader checks with VoiceOver (iOS) and NVDA (Windows) are done by hand once before release; automated checks run in CI on every change.
