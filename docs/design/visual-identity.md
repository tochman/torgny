# Torgny visual identity

**Status: Initial design direction — working draft**

## Design concept

Torgny is a modern political magazine and community focused on Sweden and Europe. The visual identity should feel like an independent, confident editorial publication: contemporary, intellectually curious, open to disagreement and comfortable with strong points of view.

The selected direction combines a restrained black-and-white foundation with signal orange (`#FF5A00`), bold editorial typography, documentary monochrome photography, halftone grain, dot fields, angular shapes and disciplined editorial grids.

The direction takes inspiration from the graphic confidence of modern technology and culture magazines while retaining the reading comfort expected of a serious publication.

## Wordmark

The primary wordmark is [torgny-wordmark.svg](../../assets/design/torgny-wordmark.svg). It has a transparent background, white lettering and an orange diagonal mark. Use it on dark backgrounds; do not place it on white or pale surfaces without creating a separate dark-ink variant.

## Colour

Black and white carry most of the interface. Orange is the recognizable Torgny accent and should be used selectively for meaningful emphasis: content labels, links, selected states, calls to action, small rules, icons and graphic accents.

Do not use orange as a large background on every component. Its impact depends on contrast and restraint. The proposed orange is a starting point and must be contrast-tested before implementation.

### Orange graphic motif

The orange slash is a recognizable graphic device, not a fixed layout template. Vary its direction, angle, width, length, placement and crop between editorial images and compositions. It may appear as a diagonal slash, horizontal or vertical band, corner wedge, framing element, underline or another restrained geometric accent. It does not need to appear in every image. Avoid repeating the same diagonal stripe behind every subject; choose a treatment that supports the specific photograph, crop and editorial message. Keep the orange hue consistent with the Torgny palette while allowing the shape and composition to change.

See [colour palette](color-palette.md).

## Typography

Use a strong contemporary sans-serif for navigation, headings, labels, metadata and interface controls. Long-form article text should prioritize reading comfort. A serif body face may be tested for editorial character, but it must remain highly legible on mobile.

Establish hierarchy through scale, weight, line length and spacing rather than excessive decoration. See [typography](typography.md).

## Photography and illustration

- Prefer documentary and editorial imagery over generic stock photography.
- Monochrome treatment is the default for editorial imagery.
- Use orange graphic shapes as framing or emphasis, not as filters over faces.
- Portraits should retain recognizable facial features and natural proportions.
- Halftone and grain may add texture but must not reduce legibility.
- Data graphics must remain accurate and understandable without relying on colour alone.

## Layout principles

- Use editorial grids with clear primary, secondary and tertiary content.
- Give lead stories room to breathe.
- Keep article reading columns narrower than discovery layouts.
- Distinguish editorial, contributor, external analysis and sponsored content.
- Design responsive behaviour deliberately; do not simply shrink desktop layouts.
- Maintain consistent spacing and behaviour across Swedish and English.

## Content provenance

The design must clearly distinguish editorial content, contributor content, externally generated political analysis, community debate and sponsored material. Authorship, provenance and commercial relationships must be clear. Sponsored material must never be mistaken for independent editorial content.

## Design references

The current reference assets are:

- [Homepage mockup](../../assets/design/homepage-mockup.png)
- [Content formats](../../assets/design/content-formats.jpg)
- [Contributor avatar — flat cap](../../assets/design/avatar-flat-cap.jpg)
- [Contributor avatar — straw hat](../../assets/design/avatar-straw-hat.jpg)
- [Transparent wordmark SVG](../../assets/design/torgny-wordmark.svg)

These are visual references for the design system and CSS theme, not production-ready UI.

## Interaction and motion

Torgny should use considered interface motion and micro-interactions as part of its future UI design system. The current direction and reference catalogue are documented in [interaction and motion](interaction-and-motion.md). These are design preferences for later evaluation, not an implementation specification.

## Interface design guidelines

Additional visual and interface principles are documented in [interface design guidelines](interface-design-guidelines.md). These include layout, typography, focus visibility, responsive behaviour, social previews and editorial treatments.

## Open decisions

Final font families and licensing, exact accessible colour pairings, responsive breakpoints, dark-mode support, image ratios, motion principles and final component dimensions remain open. Decide these during implementation and accessibility testing.
