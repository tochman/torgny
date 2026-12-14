# Scope Definition — Questions

Basis: the approved intent statement. Design and build everything visible in the homepage mockup, including the content model it needs (formats, topics, contributors); no sign-in, subscription, search or ad-serving flows. Readers are the audience, and your sign-off on the canvas mockups is the measure of success.

## Q1. Which pages are in this version?

A. Homepage (as in the mockup), the article page restyled, and the site header and footer
B. A, plus a listing page for each navigation item (Politik, EU, Analys, Debatt, Idéer, Skribenter) and a contributor profile page (the mockup's "Bart Ketling · 42 artiklar" card links somewhere)
C. B, plus dedicated pages for the special formats (The Big Question, Opposing Views) showing both perspectives in full
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q2. What do the controls for excluded flows do (search, Prenumerera, account, "+ Följ")?

A. Shown but disabled, with a visible "Kommer snart" (coming soon) label, never looking like a working button
B. Hidden until their flow exists; the mockups show where they will go
C. Shown, each linking to a short "coming soon" page
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. What styling foundation should the build use?

The interaction and motion guide says the UI will use "a modified Tailwind CSS foundation". The app currently uses plain CSS with design tokens.

A. Tailwind CSS (v4), configured with Torgny's tokens (colours, type, spacing, motion); the existing CSS moves into it
B. Keep plain CSS with design tokens, no Tailwind
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. Typefaces: no font family is approved yet. How should we choose?

A. I show 2–3 open-licence pairings (a bold grotesk for headings with a serif or sans body), all supporting å/ä/ö, in the rough mockups. You pick one, and it's self-hosted
B. System fonts for now
C. I'll name the fonts (please specify under Other)
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. Imagery: the mockup uses monochrome photos with orange diagonal shapes, halftone dots and grain. How is that achieved?

A. Automatically: any uploaded image is shown monochrome, with the orange shape, dots and grain added by the design, so editors upload ordinary photos
B. Editors upload images already treated (like the reference images); the site shows them as they are
C. Both: images are shown as uploaded, with an option per image to apply the automatic treatment
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. Content for the new modules: production has one article. What should fill the homepage?

A. Sample content seeded into production that mirrors the mockup (the energy analysis, the Big Question, the opposing views, a notice, an EU monitor item, Bart Ketling as contributor, one labelled ad), using the reference images where they fit
B. Sample content in local development and tests only; production shows only real content, with empty modules hidden
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. The content-formats sheet shows an SV/EN switch. What does it do in this version?

A. Nothing yet: Swedish interface only, and the switch is left out
B. It switches the interface language (menus, labels, buttons) between Swedish and English
C. It switches the interface language and lists content in the chosen language first (US-0503), still showing the other language
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q8. Which motion effects from the interaction guide belong in this version?

A. Restrained basics only: hover and focus states on cards and links, a skeleton loader that fades into content, all respecting reduced motion
B. A plus a few signature effects (e.g. card hover lift, text reveal on the lead headline, "learn more" hover)
C. None yet
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Assumption Confirmation

1. The sample content is fictional but realistic, mirroring the mockup (including "Bart Ketling" and the sponsor "Nordic Energy Group"), and is public in production until real content replaces it.
2. Lead images for the sample articles come from openly licensed, credited photos (e.g. Wikimedia Commons) with the automatic treatment, since the reference images are composites apart from the two avatars.
3. Section pages list articles from the same catalogue in both languages and explain empty sections rather than looking broken.

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: A. Accept assumptions
