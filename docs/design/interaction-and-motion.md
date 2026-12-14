# Torgny interaction and motion principles

**Status: Early design direction — reference for future UI work, not an implementation specification**

## Intent

Torgny should use considered interface motion and micro-interactions to make the product feel responsive, polished and alive. The visual reference shared during product planning illustrates a collection of interaction effects that should inform the future UI design system.

These effects are a design preference to retain at this stage. They are not a requirement to use every effect, nor should they take priority over clarity, reading comfort, accessibility or performance.

## Styling foundation

The future interface will use a modified Tailwind CSS foundation. The design system should extend that foundation with a consistent vocabulary of reusable motion utilities, transitions, keyframes and component states.

The intention is to adapt and curate Tailwind rather than introduce unrelated one-off animation implementations throughout the application. The exact approach, utility names, configuration and implementation details remain open until the UI phase.

## Interaction references

The supplied reference contains the following effects. Keep these as a catalogue of ideas for later evaluation:

### Transform and spatial effects

1. **3D tilt** — subtle perspective movement in response to pointer interaction.
2. **Card stack hover** — layered cards shift or separate on hover.
3. **Dropdown menu morph** — a menu changes shape or layout as it opens and closes.

### Content and text transitions

4. **Text state swaps** — one label or text state transitions into another.
5. **Text reveal** — text appears progressively or through a reveal mask.
6. **Shimmer text** — a moving highlight passes across text.
7. **Organic shimmer** — a softer, less mechanical shimmer treatment.
8. **Skeleton loader and reveal** — placeholder content transitions into loaded content.
9. **Input clear with dissolve** — clearing an input uses a restrained dissolve transition.

### Feedback and status

10. **Number pop-in** — numerical values animate into view when updated or revealed.
11. **Confetti burst** — celebratory feedback for selected meaningful success events.
12. **Success check** — a confirmation icon animates into its completed state.
13. **Error state shake** — a restrained shake draws attention to an invalid or failed state.
14. **Toast open/close** — notifications enter and leave with a clear transition.
15. **Checkbox check** — the checkmark animates when a checkbox is selected.

### Controls and navigation

16. **Icon swap** — an icon transitions between states, such as play/pause or follow/following.
17. **Like button** — a small animated response to a like or reaction.
18. **Learn more hover** — a link or action reveals additional visual emphasis on hover.
19. **Avatar group hover** — grouped avatars respond to pointer interaction.
20. **Gooey plus reveal** — a fluid, connected reveal treatment for a plus/action control.

The labels above preserve the terminology in the supplied visual reference. Their precise behaviour and suitability for Torgny remain to be evaluated.

## Design principles

- **Purpose before decoration:** motion should communicate state, hierarchy, causality or feedback. Avoid animation that exists only to attract attention.
- **Editorial restraint:** Torgny is a reading- and discussion-oriented publication. Motion must not compete with headlines, article text, sources or debate.
- **Consistency:** similar actions and states should use consistent timing, easing and visual behaviour across the product.
- **Subtle by default:** hover and focus effects should be restrained. More expressive effects, such as confetti, should be reserved for rare and meaningful moments.
- **Responsive interaction:** do not assume hover exists. Provide equivalent behaviour for touch, keyboard and other input methods.
- **Accessibility:** respect reduced-motion preferences. No essential information or status may be communicated only through animation, colour or movement.
- **Usability:** transitions must not delay actions, obstruct controls, cause layout instability or make repeated interactions frustrating.
- **Performance:** prefer efficient transforms and opacity transitions where appropriate. Avoid effects that cause unnecessary layout work or degrade scrolling and reading.

## Future design-system work

When UI design and implementation begin:

- Review the reference effects and select those that support actual Torgny workflows.
- Define motion tokens for duration, easing, distance and intensity.
- Establish reusable interaction states for buttons, links, cards, menus, forms, loading, success and error feedback.
- Define reduced-motion alternatives and keyboard/touch behaviour.
- Implement the selected effects as reusable extensions to the modified Tailwind foundation.
- Test on mobile and desktop, including lower-powered devices.

This document records design intent only. It does not prescribe a component architecture, a specific animation library or a final Tailwind configuration.
