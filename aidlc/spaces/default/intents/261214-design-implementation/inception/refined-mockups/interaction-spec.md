# Interaction specification — Implement the Torgny design

Component specifications for the interactive parts of the mockups, in the shared component template. Static presentational parts (labels, bylines, figures) follow `design-system-mapping.md`. Breakpoints: mobile < 834, tablet 834–1099, desktop ≥ 1100.

## SiteHeader and SiteMenu

| Field | Value |
|---|---|
| Component | SiteHeader / SiteMenu |
| Description | Wordmark, sections, language switch and the coming-soon controls; full-height menu below desktop |
| Category | navigation |

### States

| State | Description | Trigger |
|---|---|---|
| default | Sections inline (desktop) or menu button (mobile, tablet) | page load |
| current | Current section underlined in orange, `aria-current="page"` | route matches a section |
| hover | Section text gets an orange underline | mouseover |
| focus | 3 px orange focus ring, 3 px offset (on ink) | Tab |
| menu-open | Full-height ink panel; page behind is inert and does not scroll | menu button |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| currentSection | string | no | — | Section slug to mark as current |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<834px) | 64 px bar: wordmark, SV/EN, menu button; everything else moves into the menu |
| tablet (834–1099px) | Adds the tagline and the disabled Prenumerera; menu button keeps the sections |
| desktop (≥1100px) | Full bar as on the desktop mockup; no menu button |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `header` landmark; `nav` "Sektioner"/"Sections"; menu is a `nav` "Huvudmeny"/"Main menu" inside a modal dialog |
| Keyboard interaction | Menu button: Enter/Space opens; Tab cycles inside the open menu; Esc closes |
| Label / aria-label | Menu button "Meny"/"Menu" with `aria-expanded`; close button "Stäng meny"/"Close menu" |
| Contrast ratio | White on ink 18.9:1; muted text 7.8:1 |
| Screen reader | Current section announced as current page |
| Focus management | Opening moves focus to the first section; closing returns focus to the menu button (FR4.3) |

### Usage Example

```
<SiteHeader currentSection="eu" />
```

## LanguageSwitch

| Field | Value |
|---|---|
| Component | LanguageSwitch |
| Description | Switches interface text between Swedish and English (FR5) |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| default | Current language filled (white on ink, ink on white) | page load |
| hover | Unselected option gets an orange underline | mouseover |
| focus | Focus ring | Tab |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| variant | `'short' \| 'long'` | no | `'short'` | SV/EN in the header, Svenska/English in the menu |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<834px) | SV/EN in the bar, Svenska/English in the menu |
| tablet (834–1099px) | Same as mobile |
| desktop (≥1100px) | SV/EN at the end of the header; "English"/"Svenska" link in the footer |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `group` labelled "Språk"/"Language" containing two buttons with `aria-pressed` |
| Keyboard interaction | Tab to each button, Enter/Space selects |
| Label / aria-label | Visible text; each button also has `lang` set to its own language |
| Contrast ratio | ≥ 4.5:1 in both states |
| Screen reader | "Svenska, nedtryckt" / "English, pressed"; a polite live region says "Interface in English" after switching |
| Focus management | Focus stays on the pressed button; no reload |

### Usage Example

```
<LanguageSwitch variant="short" />
```

## ComingSoonControl

| Field | Value |
|---|---|
| Component | ComingSoonControl |
| Description | A control for a flow that does not exist yet: search, Prenumerera, account, "+ Följ" (FR4.4) |
| Category | feedback |

### States

| State | Description | Trigger |
|---|---|---|
| disabled | The only state: muted colours, visible "Kommer snart"/"Coming soon" | always |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| label | string | yes | — | Visible or accessible name, e.g. "Prenumerera" |
| icon | `'search' \| 'account' \| null` | no | null | Icon-only variant |
| caption | `'own' \| 'shared'` | no | `'own'` | Its own caption, or one shared by a group |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<834px) | Shown in the menu as a row of disabled buttons with one caption |
| tablet (834–1099px) | Prenumerera in the bar; search and account in the menu |
| desktop (≥1100px) | Group of three in the header with one shared caption |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | Native `button` with `disabled` (so it is not activated), or `aria-disabled="true"` where it must stay focusable for the caption |
| Keyboard interaction | Not activatable |
| Label / aria-label | Icon-only: "Sök, kommer snart" / "Search, coming soon" |
| Contrast ratio | Disabled controls are exempt, but text still meets 4.5:1 (#A6A6A6 on ink 7.8:1, #6B6B6B on white 5.3:1) |
| Screen reader | Announced as unavailable, with "kommer snart" in its name |
| Focus management | None |

### Usage Example

```
<ComingSoonControl label="Prenumerera" />
```

## ArticleCard and homepage module cards

| Field | Value |
|---|---|
| Component | ArticleCard (and LeadStory, BigQuestionCard, OpposingViewsCard, NewsCard, ContributorCard, AdCard) |
| Description | A whole-card link with label, headline, metadata and treated image (FR6.5) |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | As drawn | page load |
| hover | Card lifts 6 px with a tinted shadow; headline underlined in orange (FR10.2) | mouseover |
| focus | 3 px ink focus ring around the whole card, 3 px offset; same lift | Tab |
| loading | Skeleton blocks the size of the card, fading into content in 300 ms | data loading |
| empty | Homepage slot left out; the grid closes up (FR6.3) | no published item of that format |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| article | ArticleSummary | yes | — | Headline, format, sections, author, date, language, image |
| size | `'lead' \| 'large' \| 'medium' \| 'row'` | no | `'medium'` | Layout variant |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<834px) | Lead and Big Question image-first; Notis and EU-monitor as text + 112 px thumbnail rows; lists one column |
| tablet (834–1099px) | Lead in two columns; other modules two-up; lists two columns |
| desktop (≥1100px) | As the desktop mockups; lists three columns |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | One `a` per card, containing the heading; Opposing Views is a `section` with two links |
| Keyboard interaction | Tab to the card, Enter follows |
| Label / aria-label | The headline is the link text; label and metadata follow it in reading order |
| Contrast ratio | Label 6.0:1; headline 18.9:1; metadata 11.4:1 |
| Screen reader | Ad cards announce "Annons" first and the sponsor name; cards carry `lang` of their article |
| Focus management | — |

### Usage Example

```
<ArticleCard article={summary} size="medium" />
```

## FormatFilter and LoadMore

| Field | Value |
|---|---|
| Component | FormatFilter / LoadMore |
| Description | Filter a section by format; add the next 9 items (FR8.2, FR8.3) |
| Category | input |

### States

| State | Description | Trigger |
|---|---|---|
| default | "Alla" pressed (ink fill); others outlined | page load |
| hover | Outlined chip gets an orange underline | mouseover |
| focus | Focus ring | Tab |
| loading | LoadMore shows "Hämtar…" and is busy | request in flight |
| empty | EmptyState with explanation and "Visa alla" | no items for the filter |
| error | Inline message with "Försök igen" | request failed |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| formats | Format[] | yes | — | Formats present in the section |
| selected | Format \| 'all' | no | 'all' | Current filter, kept in the address (`?format=notis`) |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| mobile (<834px) | Chips wrap onto several lines; LoadMore full width |
| tablet (834–1099px) | Chips wrap |
| desktop (≥1100px) | One row of chips |

### Accessibility

| Requirement | Implementation |
|---|---|
| ARIA role | `group` "Filtrera efter format" with buttons using `aria-pressed` |
| Keyboard interaction | Tab between chips, Enter/Space selects |
| Label / aria-label | Visible text |
| Contrast ratio | ≥ 4.5:1 both states |
| Screen reader | A polite live region announces "9 av 12 artiklar visas" after filtering or loading more |
| Focus management | After LoadMore, focus moves to the first newly added card |

### Usage Example

```
<FormatFilter formats={formats} selected="all" />
```

## Motion summary (FR10)

| Effect | Where | Duration | Reduced motion |
|---|---|---|---|
| Hover/focus underline | Links, chips, nav | 150 ms | Instant |
| Card lift + tinted shadow | All cards | 220 ms | Shadow only, no movement |
| Headline reveal (words rise and fade in, grouped) | Homepage lead headline | 600 ms once on load | Shown at once |
| "Läs mer →" arrow nudge | Text links with an arrow | 150 ms | None |
| Skeleton fade into content | Lists, homepage | 300 ms | Instant swap |

## Assumptions & Open Questions

- [assumption] The format filter is kept in the address (`?format=`), so a filtered section can be shared and the back button works.
- [assumption] The menu dialog makes the rest of the page inert while open; this is native `dialog` behaviour.
