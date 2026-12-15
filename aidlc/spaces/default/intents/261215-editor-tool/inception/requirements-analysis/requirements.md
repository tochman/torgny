# Requirements: editor tool

Sources: `[desc]` is the request, `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-XXYY ACn]` is an acceptance criterion in `docs/epics/` (numbered in the order it stands), and `[scan]` is `../reverse-engineering/developer-scan.md`. `[proposal]` marks something nobody has asked for yet: it is approved, or removed, together with this document.

## Intent analysis

Torgny can be read but not edited. Articles are entered directly in the database, so in practice nobody but a developer can publish, and the site still shows sample content.

After this work an editor signs in on the site, writes an article with images and formatting, previews it, and publishes it now or at a chosen time. Published articles can be changed or taken down without a developer. [desc]

## Functional requirements

### FR1 Sign-in and editor role [Q1; US-0401, US-0605]

- **FR1.1** The tool shall be at `/redaktion`. Without a signed-in editor, every address under it shows the sign-in form and nothing about any article. After sign-in the editor lands on the page they asked for.
- **FR1.2** An editor signs in with e-mail and password, and can sign out from every page in the tool. After signing out, the browser's back button shows no editorial content. [US-0401 AC2]
- **FR1.3** A failed sign-in gives the same message whether the address is unknown or the password is wrong. [US-0401 AC6]
- **FR1.4** A signed-in person who is not marked as an editor is told that the account has no access, and can neither read nor change editorial content. [US-0605 AC2]
- **FR1.5** Only someone with administrator access to Supabase can create accounts and add or remove editors. Nobody can do it through the site or with the public key. [Q1; US-0605 AC5]
- **FR1.6** Removing an editor takes effect at their next request, also when they are still signed in. [US-0605 AC5]
- **FR1.7** When a session ends while an editor is writing, the tool says so and keeps the text on the page, so that the editor can sign in again and save. [US-0609 AC5]
- **FR1.8** Reading the site requires no account, and the public site shows no link to the tool. [US-0401 AC4; proposal]

### FR2 Article list

- **FR2.1** The tool shall list all articles, the most recently changed first, with headline, author, language, state and the time of the last change. [US-0603 AC1]
- **FR2.2** The states are draft, scheduled (with its time), published, and published with unpublished changes. [US-0609 AC1]
- **FR2.3** The list can be filtered by state and searched by headline. [proposal]

### FR3 Writing and saving [desc]

- **FR3.1** An editor can create an article and change these fields: headline, standfirst, text, language, format, sections, coverage area, topic, contributor, origin, opposing article, and lead image with alt text and credit.
- **FR3.2** The language is chosen by the editor, never guessed, and is kept when the article is changed or published again. [US-0603 AC6]
- **FR3.3** A draft can be saved with only a headline. Everything else may be missing until publication.
- **FR3.4** The address is proposed from the headline and can be changed until the first publication. After that it is locked, so that shared links keep working. [US-0101 AC3]
- **FR3.5** Origin can be set to editorial or contributor. Articles that are already marked as sponsored or external analysis keep their label, and the tool cannot remove it. [US-0904]
- **FR3.6** The tool shall show whether the latest text is saved, and warn before the editor leaves a page with unsaved changes.
- **FR3.7** If saving fails, the text stays on the page with a message and a way to try again. The last saved version is untouched. [US-0609 AC5]
- **FR3.8** If someone else has saved the same article since the editor opened it, the save is refused with an explanation, and nobody's text is overwritten. [scan; proposal]

### FR4 Formatting [Q6]

- **FR4.1** The text field shall have buttons for subheading, quote, bold, italics, link, bulleted list, numbered list and image.
- **FR4.2** Readers shall see all of these formatted on the article page. Articles that exist today look the same as before.
- **FR4.3** Links can lead to web addresses, pages on Torgny and e-mail addresses, and nothing else. HTML in the text is shown as text and never run.

### FR5 Images [Q4]

- **FR5.1** An editor can upload a JPEG, PNG or WebP image of up to 10 MB as lead image, in the text, or as a contributor's portrait. Other files are refused with a message that says why.
- **FR5.2** The tool scales an uploaded image down to at most 1,600 px on its longest side and stores it in a compressed format. Position data and other hidden information in the file is removed.
- **FR5.3** Publishing requires alt text for every image. Photo credit has its own field; if it is empty, the tool points it out but does not stop the publication.

### FR6 Preview [desc]

- **FR6.1** The editor can preview the working version at any time, shown as on the public article page. Missing parts are left out and do not cause an error.
- **FR6.2** The preview is clearly marked as a preview and can only be opened by signed-in editors.

### FR7 Publishing, scheduling and unpublishing [Q2, Q3; US-0603]

- **FR7.1** Before publication the tool checks that the article has a headline, text, language, contributor, at least one section, and valid images and links. Everything that is missing is listed at once, beside the field it concerns.
- **FR7.2** The same check is made on the server, so that an article the site cannot show can never become public. [scan]
- **FR7.3** An editor can publish now, or choose a future date and time. Times are given and shown in Swedish time, and the tool says so. [US-0603 AC5]
- **FR7.4** A scheduled article is hidden from readers until its time, and then visible within one minute without anyone doing anything. This covers lists, search, related content, its own address, and direct access with the public key. [US-0603 AC5]
- **FR7.5** A scheduled article can be given a new time, published at once, or returned to draft.
- **FR7.6** Changes to a published article are saved as a working version. Readers see the old text until the editor presses "Publicera ändringar". The editor can also discard the working version. [Q2; US-0609 AC2]
- **FR7.7** Publishing changes keeps the original publication date and the article's place in the lists, and records when the change was published. [US-0603 AC4]
- **FR7.8** An editor can unpublish an article after confirming. Its address then shows the ordinary not-found page, and the text remains as a draft.
- **FR7.9** If a publication fails, the editor is told, and readers keep seeing what they saw before. [US-0603 AC5]

### FR8 Contributors [Q5]

- **FR8.1** An editor can add a contributor and change name, role, presentation, topics and portrait. The new contributor can be chosen for an article at once.
- **FR8.2** Changes to a contributor are public when saved, and the tool says so before saving.
- **FR8.3** A contributor's profile address is set when they are added and does not change.

### FR9 Record of what was done [US-0603 AC2; US-0605 AC4]

- **FR9.1** For every article, the system records who created it, who last saved it, and who published, scheduled or unpublished it, with times.
- **FR9.2** A copy of every published version is kept, so that a lost or taken-down text can be recovered by an administrator. The tool does not show the copies in this version. [proposal; scan, US-1012]
- **FR9.3** Editors' names and e-mail addresses are never visible to the public.

### FR10 Keep the stories up to date

- **FR10.1** US-0603, US-0401, US-0605 and US-0609 are marked as in progress when the work starts. At release, US-0603 is marked as deployed if all its criteria are met. The other three stay partly live, and their Status lines say what is missing.
- **FR10.2** The decisions in this document are recorded in the epics they belong to.

## Non-functional requirements

- **NFR1 Security.** Reading and changing editorial content is controlled on the server, not only in the interface. Automated tests show that a visitor, a signed-in person who is not an editor, and a removed editor can neither read drafts, working versions and scheduled articles nor change anything. A separate security review is done before release, and no serious finding is open when the work is released.
- **NFR2 Readers are not slowed down.** The editor tool's code is not loaded on public pages. The existing Lighthouse limits still pass without being loosened.
- **NFR3 Accessibility.** The tool meets WCAG 2.2 AA. Axe reports no serious or critical violations, and an article can be written and published by keyboard alone.
- **NFR4 Screen sizes.** The tool works without horizontal scrolling from 320 to 1920 px.
- **NFR5 Language.** The tool follows the site's choice of Swedish or English. [US-0403]
- **NFR6 Not found by search engines.** Pages under `/redaktion` ask search engines not to index them.
- **NFR7 No interruption during release.** Database and function changes work with the site version that is live before the release, and every step can be rolled back without losing articles.
- **NFR8 Privacy.** The tool stores only the e-mail address, name and sign-in data of editors. Passwords are handled by Supabase and never logged or stored by Torgny's code.
- **NFR9 Tests and monitoring.** Each functional requirement in FR1 to FR9 has at least one test, existing tests pass, and line coverage stays at or above 80%. The production monitor checks that the sign-in page is shown.

## Constraints

- There is no test copy of the site. A push to `main` deploys to production, so the release needs the product owner's approval. [scan]
- The release needs two steps in Supabase that the product owner does: close public sign-up, and create the first editor account. Nobody else handles the passwords. [Q1]
- The database, the function and file storage all stay in the existing Supabase project.

## Assumptions

- [assumption] There is one role, editor, and every editor can change and publish every article. "Review" in US-0603 AC1 is met by the preview; approval by a second person belongs to a later story.
- [assumption] An uploaded image has a public web address that is hard to guess, also before the article is published. The text of a draft is never public.
- [assumption] Two editors rarely work on the same article at once, so refusing the second save (FR3.8) is enough.

## Out of scope

- Accounts for readers, and registration. (Rest of US-0401)
- Other roles, and managing editors in the tool. (Rest of US-0605)
- Comparing or restoring versions in the tool. (Rest of US-0609)
- Showing readers "Updated", correction notices or source lists. (US-0107, US-0108, US-0607)
- The automatic Torgny image style. (US-0109)
- Translated versions linked to each other. (US-0103)
- Ads and sponsored articles. (EPIC-09)
- Deleting articles, contributors or images. Unpublishing is enough in this version.
- Resetting a forgotten password by e-mail. You do it in Supabase. [Q1]
- Two-step sign-in.

## Open questions

- Editor accounts are the first user accounts that Torgny stores, and there is no privacy policy (US-1002). Editors should be told what is stored about them. This does not stop the build, but should be settled before anyone outside the founding team gets an account.
