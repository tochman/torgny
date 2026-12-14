# Torgny visual and interface design guidelines

**Status: Early design direction — working reference, not an implementation specification**

## Intent

This document records additional visual and interface guidelines from a reference shared during product planning. They should inform the future Torgny design system and be evaluated when the interface is designed.

The guidelines are preferences and review criteria, not a demand to apply every treatment mechanically. Clarity, accessibility, editorial credibility, responsive behaviour and consistency take precedence.

## Visual and layout guidelines

1. **Fewer alignment lines** — avoid unnecessary visible rules, guides and dividers. Use spacing, grouping and typography to establish structure; retain lines where they genuinely improve scanning or separation.
2. **Meta tags + preview image** — provide appropriate page metadata and a deliberate preview image for shared content. Article pages should have useful titles, descriptions and social preview metadata, with a relevant image where available.
3. **24 fps or more** — motion and video should feel fluid, with 24 frames per second as a reference floor for moving imagery. This is not a requirement to animate every interface transition or a substitute for performance testing.
4. **All shades the same hue** — keep tonal variations within a coherent hue family where a monochromatic treatment is intended. Torgny's wider palette and semantic status colours still need to remain clear and accessible.
5. **Buttons on one line** — keep button labels and their icons together on one line where practical. On narrow screens, preserve readable labels and avoid overflow rather than forcing a fixed width.
6. **Eased gradients** — use smooth, controlled gradient transitions rather than abrupt or banded changes. Gradients should support the visual hierarchy and not reduce text contrast.
7. **Slashed zeros in code** — use a code-appropriate typeface with a clearly distinguishable zero (preferably slashed or otherwise unambiguous) in code snippets, technical identifiers and tabular data where confusion with the letter O is possible.
8. **Fade overlaps as a group** — when several overlapping or closely related elements transition together, treat them as a coordinated group so they do not appear or disappear in a visibly disconnected sequence.
9. **Highlights stick out** — make important highlights and selected emphasis easy to notice through clear contrast, placement or shape. Do not rely on colour alone, and use emphasis selectively.
10. **Use my design system** — build on Torgny's shared design tokens, typography, colour palette, spacing, components and interaction conventions. Avoid isolated visual styles that undermine consistency.
11. **Keep the focus ring** — retain a clearly visible keyboard focus indicator. Do not remove browser or system focus styling without providing an equally visible, accessible replacement.
12. **Nothing scrolls sideways** — prevent unintended horizontal page scrolling at supported viewport sizes. Wide tables, code samples and other inherently wide content need deliberate containment or their own accessible scrolling treatment.
13. **No thin small text** — avoid small, light-weight typography, especially for metadata, captions, controls and secondary information. Text must remain legible across screen sizes and contrast conditions.
14. **Urgency in words** — communicate genuine urgency through clear, precise wording and meaningful labels rather than relying only on colour, animation or alarm-like decoration. Do not manufacture urgency to pressure readers into actions.
15. **Full screens in svh** — when a layout genuinely needs to match the visible screen height, consider the small viewport height unit (svh) rather than assuming legacy vh always represents the visible area on mobile browsers. Choose viewport units according to the actual layout behaviour and test on mobile.
16. **Tint shadows on color** — where shadows are used on coloured surfaces, consider a subtle hue-aware shadow instead of an unrelated neutral black shadow. Keep elevation restrained and ensure the result remains legible in all themes.
17. **Hang the quote marks** — consider hanging opening quotation marks outside the text column for prominent pull quotes or editorial quotations, where the layout allows it. Preserve readable alignment and avoid clipping on narrow screens.

The descriptions above interpret the short labels in the supplied reference for Torgny's context. The exact visual treatment remains open for later design work.

## Application to Torgny

- Editorial pages should prioritize reading comfort, clear hierarchy, source visibility and typographic quality.
- Discovery pages may use stronger visual grouping and highlights, but should remain consistent with the same design system.
- Community and debate interfaces must make focus, controls, status and authorship clear without relying on colour or motion alone.
- Shared articles should produce useful and accurate previews when posted outside Torgny.
- Mobile layouts must be treated as first-class layouts, not reduced desktop compositions.

## Future design-system work

When UI design begins:

- Translate the applicable guidelines into design tokens, component rules and responsive patterns.
- Test typography, focus indicators, contrast, viewport sizing and horizontal overflow on real devices and assistive technologies.
- Define where editorial typography treatments such as hanging quotation marks are appropriate.
- Review social metadata and preview images as part of the publishing experience.
- Keep this document aligned with the visual identity, interaction and motion principles, and component documentation.

This document records design intent only. It does not prescribe a frontend architecture, a specific CSS implementation or final component dimensions.
