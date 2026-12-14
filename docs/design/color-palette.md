# Torgny colour palette

**Status: Working draft**

## Core palette

| Token | Initial value | Intended use |
|---|---|---|
| Signal orange | `#FF8200` | Primary accent (Orange Revolution orange; lightened from `#FF5A00` on 2026-12-14), labels, selected states and key actions; matches the wordmark |
| Ink | `#111111` | Main text, dark surfaces and navigation |
| Paper | `#FFFFFF` | Main reading surface |
| Warm white | `#F4F2EF` | Subtle page and card backgrounds |
| Mid grey | `#777777` | Secondary text and metadata |
| Light grey | `#D8D8D8` | Dividers, borders and inactive controls |

Orange is an initial design choice, not a verified accessible pairing. Contrast must be measured for every foreground/background combination before implementation.

## Usage principles

- Black and white are the dominant colours.
- Orange is the recognizable Torgny accent; use it selectively.
- Use black text on orange for compact labels and buttons only after contrast testing.
- Use white text on orange only after contrast verification.
- Never communicate status through colour alone; pair colour with text, icons or shape.
- Sponsored content must carry an explicit label regardless of colour treatment.

## Suggested semantic tokens

| Semantic token | Role |
|---|---|
| `--color-accent` | Torgny signal orange |
| `--color-ink` | Main text and dark surfaces |
| `--color-paper` | Main page surface |
| `--color-surface-muted` | Secondary surface |
| `--color-text-muted` | Secondary text |
| `--color-border` | Dividers and outlines |
| `--color-focus` | Visible keyboard focus indicator |

## Initial CSS custom properties

```css
:root {
  --color-accent: #FF8200;
  --color-ink: #111111;
  --color-paper: #FFFFFF;
  --color-surface-muted: #F4F2EF;
  --color-text-muted: #777777;
  --color-border: #D8D8D8;
  --color-focus: #111111;
}
```

These values are a starting point. Add accessible variants for hover, active, disabled and subtle backgrounds after contrast testing.
