# Design system mapping — Implement the Torgny design

How the mockups map onto Tailwind CSS v4 tokens and shared components (FR1.1). The current CSS custom properties in `src/styles/tokens.css` move into the Tailwind `@theme`; components use tokens only, never raw values.

## Colour tokens

| Token | Value | Use | Contrast checked |
|---|---|---|---|
| `--color-ink` | #111111 | Text, dark surfaces (header, footer, ad, menu) | 18.9:1 with white |
| `--color-paper` | #FFFFFF | Page surface | — |
| `--color-surface-muted` | #F4F2EF | Set-apart blocks (hero text panel, Big Question, profile header, "Om skribenten", empty state) | ink on it 16.9:1 |
| `--color-accent` | #FF5A00 | Label background, image shapes, active-section underline, hover underline, focus ring on dark | ink on accent 6.0:1; never text on white (3.1:1) |
| `--color-text-meta` | #3A3A3A | Card metadata (time, author line) | 11.3:1 on white |
| `--color-text-muted` | #595959 | Roles, captions under ≥ 14 px | 7.0:1 on white, 6.3:1 on warm white |
| `--color-on-dark-muted` | #A6A6A6 | Disabled control text and "Kommer snart" on ink | 7.8:1 on #111 |
| `--color-disabled-surface` | #2B2B2B | Disabled Prenumerera on ink | text #A6A6A6 on it 5.8:1 |
| `--color-border` | #D8D8D8 / #EDEAE6 | Dividers, card outlines, skeleton blocks | decorative only |
| `--color-focus` | #111111 on light, #FF5A00 on dark | Focus ring, 3 px, 3 px offset | ≥ 3:1 against each surface |
| `--color-status-note` | #8A3A00 | Small state notes (empty-state kicker) | 7.0:1 on warm white |

## Type tokens

| Token | Family / weight | Size / line height | Use |
|---|---|---|---|
| `display` | Archivo 900, −0.03em | 72–88 px / 0.95 | Section name, profile name |
| `h1-lead` | Archivo 900, −0.025em | 50–58 px desktop, 36 px mobile / 1.0 | Lead and article headline |
| `h2-card` | Archivo 900, −0.02em | 34 px desktop, 28 px mobile / 1.02 | Big Question |
| `h3-card` | Archivo 900 | 22–26 px / 1.05 | Cards |
| `ingress` | Archivo 500 | 21–23 px desktop, 18 px mobile / 1.3 | Standfirst |
| `body-article` | Source Serif 4 400 | 21 px desktop, 18 px mobile / 1.65; measure ≤ 70 ch | Article body |
| `quote` | Archivo 800 | 32 px desktop, 24 px mobile / 1.2 | Pull quote |
| `label` | Archivo 800, uppercase, +0.04em | 14–15 px | Content labels |
| `meta` | Archivo 600 | 14–15 px | Time, author, captions |
| `nav` | Archivo 700, uppercase | 18 px | Header sections |

No interface text below 14 px or below weight 500 (NFR5). Fonts are self-hosted `woff2` subsets (Latin + Latin-1 supplement for å, ä, ö), preloaded for Archivo 900 and Source Serif 4 400, with `font-display: swap` and metric-matched fallbacks to keep layout shift under 0.1 (NFR3).

## Spacing, layout and motion tokens

| Token | Value |
|---|---|
| Spacing scale | 4, 8, 10, 12, 14, 16, 18, 22, 24, 28, 32, 40, 48, 56, 64, 72 px |
| Grid gap | 16 px homepage modules, 32 px card grids |
| Page gutter | 16 px mobile, 24 px tablet, 24–72 px desktop |
| Breakpoints | `sm` 640, `md` 834 (tablet layout), `lg` 1100 (desktop grid), `xl` 1440 |
| Reading column | 720 px |
| Radius | 0 everywhere except the round byline portrait |
| Motion | `--ease-out: cubic-bezier(0.2, 0.7, 0.2, 1)`; 150 ms hover, 220 ms card lift (−6 px, tinted shadow `0 14px 28px -18px rgb(120 40 0 / 45%)`), 600 ms headline reveal, 300 ms skeleton fade; all removed under `prefers-reduced-motion` |

## Image treatment (FR3.1)

Applied by one `TreatedImage` component, so editors upload ordinary photos:

1. The photo is rendered monochrome with raised contrast (`filter: grayscale(1) contrast(1.15)`).
2. An orange diagonal band, a `clip-path` polygon in `--color-accent`, sits behind or across the image edge. Its position comes from a stable hash of the image id, so it is the same on every visit, and it never covers the centre of a portrait (visual identity: no orange filters over faces).
3. A halftone dot field (a `radial-gradient` pattern) is laid over one corner at 35% opacity.
4. A fine grain (a small tiled noise image) is laid over the whole at 8% opacity with `mix-blend-mode: multiply`.
5. Width and height or `aspect-ratio` are always set, so the space is reserved (FR3.3).

## Components

| Component | Used on | Notes |
|---|---|---|
| `SiteHeader`, `SiteMenu`, `SiteFooter` | All pages | Desktop inline nav; menu button at < 1100 px |
| `LanguageSwitch` | Header, menu, footer | Two toggle buttons, `aria-pressed` |
| `ComingSoonControl` | Search, Prenumerera, account, "+ Följ" | Disabled button plus visible "Kommer snart" / "Coming soon" |
| `ContentLabel` | Every card and hero | Orange block, black text; ANNONS uses an outlined white variant on ink |
| `TreatedImage` | Cards, heroes, portraits | See above |
| `LeadStory`, `BigQuestionCard`, `OpposingViewsCard`, `NewsCard`, `ContributorCard`, `AdCard` | Homepage | One per slot |
| `ArticleCard` | Section and profile lists | Whole card is one link |
| `ArticleHero`, `Byline`, `PullQuote`, `Figure`, `AuthorBox` | Article page | |
| `FormatFilter` | Section page | Toggle buttons, one pressed |
| `LoadMore`, `EmptyState`, `Skeleton` | Lists | |

The full per-component states, inputs, responsive behaviour and accessibility are in `interaction-spec.md`.
