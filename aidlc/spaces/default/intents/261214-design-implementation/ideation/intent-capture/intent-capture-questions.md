# Intent Capture & Framing — Questions

## Sources

- [desc] Initial description: "okay, now we want to implement the defined designs. we have a lot of pointers and visual examplkes and user stories. check all of that first and use express plan with addition of mockups. use real visual mockups in a canvas"
- [scope] Workflow-selected scope: `express`.

What I reviewed before writing these questions:

- `docs/design/`: visual identity, colour palette, typography, interface guidelines (17 rules), content components, interaction and motion (20 effects, Tailwind foundation).
- `assets/design/`: homepage mockup, content-formats sheet, two contributor avatars, the wordmark.
- `docs/epics/`: all 95 story titles, plus the stories closest to the designs: US-0101 (live), US-0105 recurring formats, US-0501 browse by topic, US-0503 both languages, US-0901 labelled advertising, and the open questions.

The live site today has the wordmark on a plain black bar, system fonts, and an unstyled article page and list.

## Q1. What problem should this design work solve first?

A. The live site still looks like a placeholder. Make it look and feel like Torgny's defined identity, so it's credible to show readers, contributors and partners.
B. Build the shared design system first (tokens, type, components), so later epics are built on it consistently.
C. Both: a design system, and the reader-facing pages rebuilt on it.
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. Who is this first design version mainly for?

A. Readers visiting the public site
B. Prospective contributors and writers we want to attract
C. Internal stakeholders and partners (a credible demo)
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. What does success look like?

A. Desktop and mobile pages match the homepage mockup's look, and pass the accessibility checks the guidelines name (WCAG AA contrast, visible focus, nothing scrolls sideways, reduced motion respected)
B. You sign off on the canvas mockups, and the built pages match them
C. Both A and B
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q4. Why now?

A. The app skeleton is live, and the next stories should be built on the real design rather than restyled later
B. A launch, demo or pitch date is coming (please name it under Other)
C. Not identified
X. Other (please specify)

[Answer]: A

## Q5. Who decides on the designs, and who should be kept informed?

A. You decide alone as product owner; the approval steps here are enough
B. You decide, with editorial colleagues giving input on the mockups before approval
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. What should this first version leave out?

The homepage mockup shows modules that need data or features that don't exist yet (formats, topics, contributors, search, subscribing, sign-in, following, ads, opposing views).

A. Design everything in the mockups, but build only what today's data supports. Anything else appears as clearly marked sample content or is hidden, never as a fake working button
B. Leave out everything not backed by real data, in both the mockups and the build
C. Design and build everything visible in the homepage mockup, including the content model it needs (formats, topics, contributors), but no sign-in, subscription, search or ad-serving flows
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Assumption Confirmation

1. The homepage mockup also shows controls whose flows are excluded (search, Prenumerera, account, "+ Följ"). They are designed and visible; what they do in this version is decided in Scope Definition.
2. The ANNONS module is built as a placement showing a clearly labelled advertisement entered as content, with no ad-serving, targeting or campaign handling.

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: A. Accept assumptions
