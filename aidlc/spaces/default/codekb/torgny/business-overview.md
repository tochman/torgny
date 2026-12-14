# Business Overview: torgny

## Business Domain

Torgny is a two-language (Swedish/English) online political magazine with a social-liberal outlook, focused on Sweden and Europe. Product direction (`README.md`, `docs/epics/README.md`) covers four areas: Torgny editorial, external political analysis (Riksdagsmonitor / EU Parliament Monitor), contributor publishing, and community debate. Commercial plans include memberships, advertising and sponsorship. The epics and stories under `docs/` are working drafts, not approved scope.

## Purpose of the Current Code

The code implements one delivered slice, US-0101 "Read editorial articles" (EPIC-01): readers can list published articles and read one at a stable URL `/articles/<slug>`, with an origin label, language-correct metadata and a not-found page. Drafts are never visible.

## Key Functionality (as built)

| Capability | Where | Requirement IDs cited in code |
|---|---|---|
| Home page listing published articles, newest first | `src/pages/HomePage.tsx`, `list` action | FR1.1 |
| Article page with headline, standfirst, byline, date, topic, lead image, body | `src/pages/ArticlePage.tsx`, `src/components/ArticleView.tsx` | FR1.2, FR1.5 |
| Visible content-origin label (Ledare/Editorial, ...) | `src/components/OriginLabel.tsx` | FR1.3 |
| Per-article language (`lang`, title, canonical, Open Graph locale) | `src/hooks/useDocumentMeta.ts` | FR1.4 |
| Not-found page (noindex) for unknown/unpublished slugs | `src/pages/NotFoundPage.tsx` | FR1.6 |
| Published-only reads enforced by RLS and handler | `supabase/migrations/…_create_articles.sql`, `supabase/functions/_shared/articleHandler.ts` | FR2.1, FR2.3 |
| Accessibility (skip link, landmarks, axe), no horizontal scroll at 360/1280 px | `src/app/Layout.tsx`, `cypress/e2e/article.cy.ts` | NFR3, NFR4 |

## Business Concepts in the Data

- **Article**: slug, language (`sv`|`en`), origin (`editorial`|`contributor`|`external_analysis`|`sponsored`), status (`draft`|`published`), headline, standfirst, body, author name (free text), topic (free text), lead image URL, published/updated timestamps.
- Not yet modelled (relevant to the active intent): formats, sections/topics as entities, coverage area, contributors/profiles, opposing-view pairs, labelled advertisements, interface language preference.

## Design Direction

Black/white editorial base with signal orange `#FF5A00`, bold sans headings, uppercase labels, monochrome imagery (`docs/design/`). `docs/design/typography.md` still states no typeface is approved; the active intent chooses Archivo + Source Serif 4 and Tailwind v4. Design references: `assets/design/homepage-mockup.png`, `content-formats.jpg`, avatar images, `torgny-wordmark.svg` (for dark backgrounds).
