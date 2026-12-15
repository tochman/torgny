# Requirements: finish the partly live stories

Sources: `[Qn]` is an answer in `requirements-analysis-questions.md`, `[US-XXYY ACn]` is an acceptance criterion in `docs/epics/` (numbered in the order it stands), and `[scan]` is `../reverse-engineering/developer-scan.md`.

## Intent analysis

Seven stories are marked "Partly live". The goal is to finish them in one release, so that each can be marked Deployed with every criterion met.

- Criteria that are already met get ticked, with nothing built.
- Gaps that can be closed now are built (FR1 to FR5).
- Criteria that need sign-in, editor tools, search or a business decision move to the planned story that owns that work. [Q1, Q4]

| Story | What this work does |
|---|---|
| US-0101 | Builds the origin label (FR1) |
| US-0102 | Builds the language filter (FR3); moves the editor's parts |
| US-0105 | Adds five formats and tolerates unknown ones (FR2) |
| US-0205 | Gives profiles a language (FR4); moves self-editing |
| US-0403 | Nothing to build; moves the account parts |
| US-0501 | Adds the Sverige page and filters (FR3) |
| US-0901 | Adds placement and active period (FR5); moves terms, standards and ad-free reading |

## Functional requirements

### FR1 Show where an article comes from [US-0101 AC1]

- **FR1.1** The article page shall show the article's origin as text: editorial, contributor, external analysis or sponsored, in the interface language.
- **FR1.2** Every article card, on every page that shows cards, shall show the origin when it is contributor, external analysis or sponsored. A card without an origin text is editorial.
- **FR1.3** Sponsored articles shall carry a label as prominent as the format label, on cards and on the article page.
- **FR1.4** The origin shall be shown in addition to the format label, not instead of it.

### FR2 Formats [US-0105 AC1, AC4, AC5; Q2]

- **FR2.1** Articles shall be able to have five more formats: daily briefing, explainer, interview, column and thematic series. Each has a Swedish and an English name, singular and plural, and works on cards, article pages and in the format filter like the existing six.
- **FR2.2** An article whose format the site does not know shall still be readable and listed. It is shown without a format label, and the other articles on the page are unaffected.
- **FR2.3** The format filter shall offer only formats that at least one published article on that page has, plus "Alla".

### FR3 Browse by coverage area, topic and language [US-0501 AC1, AC2, AC5; US-0102 AC4; Q3]

- **FR3.1** The main menu shall have a "Sverige" page at `/sverige`, directly beside EU. It lists every published article with coverage area Sweden, whichever sections the article has.
- **FR3.2** The five section pages shall have filters for coverage area, topic and language beside the format filter. The Sverige page has the same filters except coverage area.
- **FR3.3** Filters shall combine: an article is listed only if it matches every chosen filter. The total and "Visa fler" follow the filtered list.
- **FR3.4** Each filter shall offer only values that published articles on that page have, plus an option for all. The options do not depend on the other filters chosen.
- **FR3.5** The chosen filters shall be in the page address, so that a filtered view can be shared, reloaded and reached with the browser's back button. Existing `?format=` links keep working.
- **FR3.6** When no article matches, the page shall say so and offer one control that clears all filters.
- **FR3.7** An unknown value in the address shall never cause an error. For format, coverage area and language the filter is ignored and shown as "all". An unknown topic gives the empty result in FR3.6.
- **FR3.8** No language filter shall be applied unless the reader chooses one. Changing the interface language does not change which articles are listed.

### FR4 Profiles have a language [US-0205 AC4]

- **FR4.1** Each contributor shall have one stored language, Swedish or English, for the role, biography and topics. Existing contributors are set to Swedish, which is the language of their text today.
- **FR4.2** The profile page shall mark that text, and the page's metadata, with the stored language, whatever the interface language is.

### FR5 Ads only in their placement and period [US-0901 AC1 and AC6; Q4]

- **FR5.1** Each ad shall have a placement from a fixed list. The list has one entry today: the homepage slot.
- **FR5.2** Each ad shall have a start time and may have an end time, which must be later than the start. An ad without an end time runs until it is unpublished.
- **FR5.3** The public shall only be able to read an ad from its start time and up to, but not including, its end time. The database enforces this, not only the site.
- **FR5.4** The homepage slot shall show the newest published ad that is active and placed there. With no such ad the slot is left out, as today.
- **FR5.5** The existing sample ad shall keep running after the change.

### FR6 Bring the stories up to date [Q1, Q4]

- **FR6.1** These criteria shall move, with a reference in both stories:

| From | Criterion | To |
|---|---|---|
| US-0102 | The editor can select the article's language; the language is preserved on edit and republishing | US-0603 |
| US-0102 | Language is available to search (the other parts stay) | US-0502, which already has it |
| US-0205 | The contributor can edit permitted fields and control optional ones | US-0212 |
| US-0403 | Language preference in account settings; applied after sign-in | US-0402 |
| US-0901 | Commercial terms are defined | US-0905 |
| US-0901 | Compliance with law, platform policy and Torgny's standards | US-0908 and US-0910 |
| US-0901 | Ad-free reading for subscribers is enforced | US-0806 |

- **FR6.2** Every criterion left in the seven stories shall be ticked only once it has been checked against the live site.
- **FR6.3** The seven stories' headings and Status lines, and the table in `docs/FEATURES.md`, shall then be updated together.

## Non-functional requirements

- **NFR1 Accessibility.** Changed pages meet WCAG 2.2 AA. Automated axe checks report no serious or critical violations at 390 and 1440 px. Filters work by keyboard and have a visible name. Origin is never shown by colour alone.
- **NFR2 Layout.** With seven menu items there is no horizontal scrolling and no overlapping at 320, 834, 1280 and 1920 px.
- **NFR3 No interruption during release.** Database and function changes work with the site version that is live before the release. No article gets a new format until the new site is live.
- **NFR4 Public data only.** Drafts, and ads outside their period, cannot be read through the function or directly with the public key. Database tests cover both.
- **NFR5 Tests.** Each functional requirement in FR1 to FR5 has at least one test, existing tests pass, and line coverage stays at or above 80%.
- **NFR6 Performance.** The existing Lighthouse limits in `lighthouserc.json` still pass, without being loosened.

## Constraints

- No accounts, sign-in or editor interface. Content is still entered directly in the database.
- Filtering happens in the edge function, not by loading all articles into the browser.
- A push to `main` deploys to production, so the release needs the person's approval.

## Assumptions

- [assumption] Proposed names for the new formats, to be confirmed at this approval:

| Format | Swedish | English |
|---|---|---|
| Daily briefing | Dagens läge | Daily briefing |
| Explainer | Förklaring | Explainer |
| Interview | Intervju | Interview |
| Column | Krönika | Column |
| Thematic series | Serie | Series |

- [assumption] Proposed names for the origins: Redaktionellt / Editorial, Skribent / Contributor, Extern analys / External analysis, Sponsrat / Sponsored.
- [assumption] The new formats get no slot of their own on the homepage; they appear on the section pages, the Sverige page and author pages.
- [assumption] "Configured" in US-0105 means that the set can change without changing how articles are read. It does not mean without a release. [Q2]
- [assumption] Topics stay free text, spelled as entered. "Energi" and "Energy" are two topics.

## Out of scope

- Scheduling articles. A published article with a future date is visible at once today [scan]; US-0603 owns scheduling. Ads are covered by FR5.
- Removing the unused `author_name` column, which `supabase/README.md` wrongly says is gone. [scan]
- A page that gathers the parts of a thematic series (US-0209), search (US-0502), and discovery based on a preferred language (US-0104, US-0503).
- Managing campaigns, and any new ad placement.

## Open questions

None that block the build. Whether political advertising is allowed stays open in `docs/epics/OPEN-QUESTIONS.md`, with US-0910 as its owner.
