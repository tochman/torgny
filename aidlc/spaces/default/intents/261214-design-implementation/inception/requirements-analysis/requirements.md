# Requirements — Implement the Torgny design

## Intent analysis

| Aspect | Assessment |
|---|---|
| Goal | Make the live site look and feel like Torgny's defined identity, so it is credible to show readers [desc] [scope] |
| Type | Enhancement of an existing app (brownfield): new visual system, new pages, extended content model |
| Scope | System-wide: styling foundation, every page, the database, the `articles` function and the seed data |
| Complexity | Complex: touches every layer, plus content model changes that ripple through four places (migration, function, handler types, frontend mappers) |
| Success | You sign off on the refined canvas mockups, and the built pages match them [intent Q3] |

Requirement IDs here belong to this piece of work. Code comments from the US-0101 work cite that work's own `FR`/`NFR` IDs; new code cites these.

## Functional requirements

### FR1 Design foundation

- **FR1.1** The system shall style every page with Tailwind CSS v4, configured with Torgny tokens for colour (black, white, signal orange `#FF5A00`, warm neutrals, the semantic colours), type scale, spacing and motion; the existing CSS custom properties are moved into it, and components use tokens, not raw values. [scope Q3]
- **FR1.2** The system shall use Archivo for headings, labels, interface text and metadata, and Source Serif 4 for article body text, both self-hosted (no third-party font requests) with Swedish characters å, ä and ö. [rough-mockups Q5]
- **FR1.3** Content labels (ANALYS, NOTIS, EU-MONITOR, THE BIG QUESTION, MOTSTRIDIGA PERSPEKTIV, SKRIBENT, ANNONS) shall be uppercase signal-orange blocks with black text, as in the homepage mockup.

*Acceptance:* Given any page, when it loads, then no font is requested from another domain, headings render in Archivo and article body text in Source Serif 4.

### FR2 Content model

- **FR2.1** Each article shall have a format: analysis, notice (Notis), EU monitor, big question, opposing view, or editorial. [intent Q6]
- **FR2.2** Each article shall be tagged with one or more sections from Politik, EU, Analys, Debatt and Idéer. [Q2]
- **FR2.3** Each article shall have a coverage area (for example Europa, Sverige) and a topic (for example Energi), shown together as "EUROPA · ENERGI".
- **FR2.4** Contributors shall be stored as their own records: name, role, short bio, portrait, topics, and a stable profile address; each article links to its contributor. Editorial pieces link to a "Torgnys redaktion" contributor.
- **FR2.5** Two opposing-view articles shall be linkable as a pair, so each shows the other side.
- **FR2.6** An advertisement shall be stored as content with a sponsor name, a short text, an optional image and a link, and is always shown with the ANNONS label. There is no ad serving, targeting or tracking. [intent assumption 2]
- **FR2.7** Only published content shall be readable by the public, as today: drafts and unpublished ads never appear on any page or in any function response.

*Acceptance:* Given a draft article tagged EU, when a reader opens the EU section page, then it is not listed; given a published opposing-view article with a pair, when it is shown, then the other side's headline and author are shown too.

### FR3 Imagery

- **FR3.1** Every lead image and portrait shall be shown with Torgny's automatic treatment: monochrome photo, an orange diagonal shape, halftone dots and grain, applied by the design so editors upload ordinary photos. [scope Q5]
- **FR3.2** Every image shall have alternative text, and lead images shall carry a visible credit.
- **FR3.3** Images shall reserve their space while loading, so text does not jump.

*Acceptance:* Given a colour photo as a lead image, when the article card renders, then the photo appears monochrome with the orange shape, dots and grain; given an image with no alt text in the data, then the image is treated as decorative (`alt=""`) and the headline still names the article.

### FR4 Site header, footer and menu

- **FR4.1** The header shall show the wordmark (linking home), the tagline POLITIK / IDÉER / EUROPA on desktop, and the six sections: Politik, EU, Analys, Debatt, Idéer, Skribenter. The current section is marked.
- **FR4.2** On desktop the sections are inline; on tablet and mobile a menu button opens a full-height menu with the sections, the language switch, the disabled controls and Om Torgny. [rough-mockups Q2]
- **FR4.3** The open menu shall keep keyboard focus inside it; Esc or the close button closes it and returns focus to the menu button.
- **FR4.4** Search, Prenumerera, the account control and "+ Följ" shall be shown as disabled buttons with the visible text "Kommer snart" (or "Coming soon" in English); they cannot be activated and are announced as unavailable. [scope Q2]
- **FR4.5** The footer shall show the wordmark, Om Torgny, Kontakt and the language switch.

*Acceptance:* Given a phone-width screen, when the reader opens the menu and presses Esc, then the menu closes and focus is on the menu button; given any disabled control, when it is clicked, then nothing happens and the "Kommer snart" text is visible.

### FR5 Interface language

- **FR5.1** A Svenska/English switch shall change all interface text (navigation, labels, buttons, dates, empty and error messages) between Swedish and English, without reloading the page. [scope Q7]
- **FR5.2** Article text shall stay in its own language; each article and card shows its language and carries its own `lang` attribute.
- **FR5.3** The choice shall be remembered on the device; the default is Swedish. The page's `<html lang>` follows the interface language.

*Acceptance:* Given the interface in Swedish, when the reader picks English, then the menu shows "Politics, EU, Analysis, Debate, Ideas, Contributors", a Swedish article's headline stays Swedish, and after a reload the interface is still English.

### FR6 Homepage

- **FR6.1** The homepage shall show, in this order: lead story (newest published analysis), The Big Question, Opposing Views (newest pair), Notis, EU-monitor, contributor card, and the ad. [Q1, rough-mockups Q4]
- **FR6.2** Each slot shall be filled automatically with the newest published item of its format; the contributor card shows the lead story's author, with their article count. [Q1]
- **FR6.3** A slot with no published content shall be left out, and the remaining modules close up without gaps.
- **FR6.4** Layouts shall follow the approved mockups at mobile (390), tablet (834) and desktop (1440) widths, stacking in mockup order on mobile. [rough-mockups Q1, Q4]
- **FR6.5** Every card shall be one link to its article (or profile, for the contributor card), with the label, headline and metadata inside it.

*Acceptance:* Given two published analyses, when the homepage loads, then the newer one is the lead; given no published EU-monitor item, then the EU-monitor card is absent and no empty box is shown.

### FR7 Article page

- **FR7.1** The article page shall open with an editorial hero: label, coverage area and topic, headline and ingress beside the treated lead image on desktop, below it on mobile. [rough-mockups Q3]
- **FR7.2** A byline row shall show the contributor's portrait, name and role (linking to their profile), date, reading time and language.
- **FR7.3** The body shall be set in a reading column of at most about 70 characters per line, with subheadings, pull quotes with hanging quotation marks, and figures with captions and credits.
- **FR7.4** An opposing-view article shall link to its paired article.
- **FR7.5** An "Om skribenten" box after the body shall show the contributor's bio and a link to all their articles.
- **FR7.6** Existing behaviour shall remain: stable address, page title, description, language and social preview metadata, and the not-found page for unknown or unpublished addresses.

*Acceptance:* Given a 1,200-word article, when it opens, then the reading time shows 6 min; given a slug that does not exist, then the not-found page is shown.

### FR8 Section pages

- **FR8.1** Each of Politik, EU, Analys, Debatt and Idéer shall have a page at a stable address listing published articles tagged with that section, newest first. [Q2]
- **FR8.2** The page shall show the section's name and a one-line description, and format filter chips (Alla plus each format present); one chip is active at a time and is announced as pressed.
- **FR8.3** The page shall show 9 items first and a "Visa fler artiklar" button that adds the next 9; the button disappears when everything is shown.
- **FR8.4** A section or filter with no published items shall show an explanation and a "Visa alla" action, never a blank list.
- **FR8.5** While loading, skeleton blocks shall be shown that fade into content (no fade with reduced motion).

*Acceptance:* Given 12 EU articles, when the EU page opens, then 9 are shown, and after "Visa fler artiklar" all 12 are shown and the button is gone; given no EU notices, when the Notis chip is chosen, then the empty-state text and "Visa alla" are shown.

### FR9 Contributors

- **FR9.1** Each contributor shall have a profile page with portrait, SKRIBENT label, name, role, bio, topics, the disabled "+ Följ" control, article count, and their published articles in both languages, newest first, 9 at a time.
- **FR9.2** The Skribenter navigation item shall open a listing of contributors, each linking to their profile.
- **FR9.3** An unknown contributor address shall show the not-found page.

*Acceptance:* Given Bart Ketling with 3 published articles, one English, when his profile opens, then the count says 3 and the English article is listed with its language shown.

### FR10 Motion

- **FR10.1** Links, cards and buttons shall have hover and visible keyboard-focus states; the focus ring is never removed. [scope Q8]
- **FR10.2** Cards shall lift slightly on hover; "learn more" style links shall animate on hover; the lead headline on the homepage shall reveal on load.
- **FR10.3** When the reader's device asks for reduced motion, all movement shall be removed, keeping only instant state changes.

*Acceptance:* Given reduced motion is on, when the homepage loads and the reader hovers a card, then nothing moves.

### FR11 Sample content

- **FR11.1** Production shall be seeded with fictional but realistic sample content that fills every homepage module and gives every section page and the sample contributors' profiles at least one item, mirroring the homepage mockup (including Bart Ketling and the sponsor Nordic Energy Group). [scope Q6, scope assumption 1]
- **FR11.2** Sample lead images shall be openly licensed photos, self-hosted with their credit and licence recorded; the two reference avatars are used as portraits.
- **FR11.3** The seed shall be repeatable: running it twice does not create duplicates, and it never changes or removes existing real articles.

## Non-functional requirements

- **NFR1 Accessibility.** Every page meets WCAG 2.2 AA: text contrast at least 4.5:1 (3:1 for large text), visible focus, landmarks and one `h1` per page, skip link, no information by colour alone. Automated axe checks report no serious or critical violations on every page type at mobile and desktop widths.
- **NFR2 Responsive.** No horizontal page scrolling at any width from 320 to 1920 px; layouts match the mockups at 390, 834 and 1440 px.
- **NFR3 Loading speed.** On a mid-range phone over 4G (Lighthouse mobile preset), the homepage, an article page and a section page each reach Largest Contentful Paint ≤ 2.5 s and Cumulative Layout Shift ≤ 0.1, checked by Lighthouse in CI; a breach fails the check. [Q3]
- **NFR4 Function response.** The `articles` function (or functions) keep the existing target: p95 under 1,000 ms, 99.5% of checks succeeding over 30 days.
- **NFR5 Text legibility.** No interface text smaller than 14 px or lighter than weight 400; body text at least 17 px on mobile.
- **NFR6 Architecture.** Only `src/resources` talks to Supabase (the existing lint rule and test stay green); the database stays read-only for the public (row-level security, select on published content only).
- **NFR7 Test coverage.** Unit test line coverage stays at or above 80%; every page type has an end-to-end test covering its happy path, empty state and an error.
- **NFR8 Privacy.** The language choice is the only thing stored on the device; no tracking, ad or analytics scripts are added.

## Constraints

- Stack stays React + Vite + TypeScript, Supabase (Postgres + edge functions) and Netlify; testing stays Vitest, Cypress (+ axe) and pgTAP.
- Tailwind CSS v4 and the two typefaces are the only new design dependencies; fonts are under the SIL Open Font License.
- Content enters through seeded data; there is no editor interface.
- Production deploys go through the existing pipeline on merge to `main`.

## Assumptions

- [assumption] Reading time is word count ÷ 200, rounded up, minimum 1 minute.
- [assumption] The homepage's contributor card shows the lead story's author; if the lead story is editorial, the newest non-editorial contributor is shown instead.
- [assumption] Section and coverage-area names, and format labels, have fixed Swedish and English names held in the interface text, not in the database.
- [assumption] Lighthouse in CI runs against the built site served locally with stubbed data, so results do not depend on production load.
- [assumption] English interface text is drafted as part of the work and you review it with the refined mockups.

## Out of scope

As in the approved scope: sign-in, accounts, subscriptions and payment; search; following; ad serving, targeting or campaigns; dedicated full pages for The Big Question and Opposing Views; ordering content by the reader's language; editor tools; comments and debate.

## Open questions

None.
