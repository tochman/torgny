# Torgny content components

**Status: Working draft**

This document describes the visual component families needed to translate the Torgny identity into a reusable CSS theme and interface library.

## Editorial content

- **Lead story:** prominent headline, ingress, content label, image, author and publication metadata.
- **Article card:** reusable discovery card with category, title, summary, author, date and optional reading time.
- **Article header:** content type, headline, ingress, author identity, date, language, reading time and sharing or saving actions.
- **Long-form body:** readable text column with headings, quotations, lists, links, images, captions, footnotes and embedded data graphics.

## Analysis and political monitoring

- **Analysis label:** identifies analytical content without implying that all analysis is editorially commissioned.
- **Monitor update:** institution/source, timestamp, topic, summary and link to underlying source material.
- **Timeline:** chronological presentation of political events, decisions or procedural milestones.
- **Data visualization:** title, units, source notes and accessible text alternatives. Colour must not be the only way to distinguish data series.

## Contributors and identity

- **Contributor card:** portrait or avatar, name, short biography, subject areas and profile link.
- **Contributor profile:** profile header, biography, topics, follow action, aggregate publication information and published work.
- **Avatar:** uploaded portrait, generated avatar or default fallback. Support circular and square crops; do not bake names or labels into avatar images.

## Community and debate

- **Comment:** author identity, timestamp, body, reply action and reporting controls.
- **Thread:** nested replies with clear indentation and a usable mobile layout.
- **Opposing views:** balanced two-column desktop presentation that becomes a stacked sequence on narrow screens.
- **Debate prompt:** question, context, participation action and moderation or closing state.

## Discovery and navigation

Primary navigation, search field and results, topic chips, followed-topic controls, related-content lists, personalized feed modules and Swedish/English language switcher.

## Commercial components

- **Advertisement:** clearly labelled ANNONS; visually distinct from editorial content.
- **Sponsored feature:** clearly labelled SPONSRAT INNEHÅLL, with sponsor identity and appropriate disclosure.
- **Subscription promotion:** concise member value proposition and clear action. Paid status must not imply editorial influence.

## Account and forms

Sign-in and registration, profile editing, preference controls, newsletter signup, subscription management, validation and error states, confirmations and empty states.

## Responsive behaviour

Specify every component for desktop, tablet and mobile. Desktop grids may become single-column stacks. Two-sided debate layouts must stack without making one position appear secondary. Navigation must remain usable with keyboard, touch and assistive technologies.

## Component states

Define default, hover, focus-visible, active, disabled, loading, error and success states where relevant. Include empty states for feeds, searches, profiles and debates.

See the [visual identity](visual-identity.md), [colour palette](color-palette.md), [typography](typography.md) and SVG examples in [assets/design](../../assets/design/).
