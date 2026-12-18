# Requirements: review and redesign the editor tool (US-0613)

## Intent analysis

The editor tool grew story by story and was never designed as one whole. The product owner, who also works as an editor, wants it more intuitive. Two problems stand out:

- **Finding things is hard.** This is where editors lose the most time.
- **The article editor's side column is cluttered** when an article is an AI draft based on a source analysis. That part has to be collapsible.

The most common task is writing a new article and publishing it: set the headline, add the text, publish. The redesign makes that path the shortest and calmest. Everything else stays reachable but out of the way until it is needed.

- **Type:** enhancement (redesign of an existing interface), across the whole editor tool, standard complexity.
- **Delivery:** all of it is built in this piece of work [Q4]. The product owner first approves a clickable mockup [Q5].

## Review findings

From the product owner's walkthrough [Q1] and a look at the tool as it is:

1. **Writing:** the headline and the text work well. The side column holds, one under the other, the publish panel, the AI draft panel, the details, the source analysis links, the record, and archive and delete. On an AI draft based on an analysis it is long and busy, and the text is pushed into a narrow column.
2. **Finding:** the article list can search headlines and filter by state, and nothing else. It cannot filter by language, format, contributor or date, and it does not show what needs attention. Contributors have no search.
3. **Overall:** there is no "New article" in the menu, so an editor has to go back to the list to start one. Pages use their own layouts for the same things (lists, filters, panels), so the tool feels like several tools.

## Functional requirements

### FR1 Navigation

- **FR1.1** A single top menu reaches every part of the tool: Articles, Source analyses, Contributors, Party attitudes.
- **FR1.2** The menu marks the page the editor is on, visibly and for screen readers (`aria-current="page"`). It does so on the inner pages too: on an article, "Articles" is marked.
- **FR1.3** A "New article" button sits in the top bar on every page.
- **FR1.4** Every inner page (an article, an analysis) shows the way back to its list. Going back restores the list's search and filters.

### FR2 Finding articles

- **FR2.1** The article list searches headlines, as today.
- **FR2.2** The list can be filtered by state (as today), language, format and contributor. Filters combine.
- **FR2.3** Each row shows what needs attention, with a short label: unpublished changes, scheduled (with time), AI draft not yet reviewed, and source analysis flagged for review. One filter shows only the articles that need attention.
- **FR2.4** The list is sorted with the most recently changed first, and each row shows when it was last changed.
- **FR2.5** Search and filters live in the page address, so a link or the back button gives the same view, as today.
- **FR2.6** When nothing matches, the list says so and offers to clear the filters.

### FR3 The article editor

- **FR3.1** The headline and the text take the main, wide column. The side column holds everything else.
- **FR3.2** The side column is split into labelled sections that can be opened and closed: Publishing, Details (format, language, contributor, image, address), AI draft, Source analysis and History.
- **FR3.3** On an article based on an AI draft or a source analysis, the AI draft and Source analysis sections start closed. A short line under each heading says what is inside, for example "AI draft, not reviewed" or "3 sources, 1 flagged".
- **FR3.4** The tool remembers which sections an editor opened or closed on this computer, and uses that on the next article.
- **FR3.5** Publishing is always open and at the top of the side column: the state, Save, Publish or Schedule, and Preview.
- **FR3.6** Archive and Delete permanently sit in their own section at the bottom of the side column, apart from the ordinary actions.
- **FR3.7** On a laptop screen, Save and Publish stay reachable without scrolling back up.

### FR4 The other pages

- **FR4.1** Source analyses, Contributors and Party attitudes use the same page layout as the article list: page title, primary action, search and filters, then the list.
- **FR4.2** Contributors gets a name search.

### FR5 Consistency

- **FR5.1** Buttons, state labels, confirmations and messages look and behave the same on every page: the same primary and secondary buttons, the same colours and words for a state, and the same dialog for a confirmation.
- **FR5.2** The same thing has the same name everywhere, in Swedish and in English.

### FR6 Mockup and approval

- **FR6.1** Before anything is built, a clickable HTML mockup of the redesigned screens is published as a private link. It covers the menu, the article list with filters, the article editor (an ordinary article, and an AI draft based on an analysis), and one of the other lists.
- **FR6.2** The product owner approves the mockup, or asks for changes, before building starts. What is built follows the approved mockup.

## Non-functional requirements

- **NFR1 Accessibility:** WCAG 2.1 AA. Everything can be done with the keyboard alone and with a screen reader. Focus is visible, and contrast is at least 4.5:1 for text. A section heading that opens and closes is a button with `aria-expanded`.
- **NFR2 Nothing lost:** every task the tool supports today can still be done. The existing tests keep passing, adjusted to the new layout but with nothing they check removed. The database rules on who may do what are unchanged: no database migration.
- **NFR3 Screen sizes:** designed for laptop and desktop screens, 1280 px wide and up [Q6]. Narrower screens still work, stacked in one column, without a separate phone design.
- **NFR4 Languages:** every new label and message exists in Swedish and English, like the rest of the tool.
- **NFR5 Speed:** the article list filters in the browser, with no new database calls, and stays immediate with the number of articles Torgny has.

## Constraints

- Same stack: React, React Router and Tailwind, in `src/editorial/`. The editor tool's styles stay off the public pages.
- No new dependencies.
- No change to the public site or the database.

## Assumptions

- **"Hard to find things" means the lists, mostly the article list** [assumption]. That is where editors search. The mockup is where the product owner confirms or corrects this.
- **"Needs attention" uses data the list already has, or can get from the existing list function** [assumption]: unpublished changes, schedule, AI draft, analysis state. If a label needs a database change, it waits for a later story (NFR2).
- **Remembering open and closed sections on this computer is enough** [assumption]. It needs no account setting.

## Out of scope

- Measuring steps or time before and after: dropped by the product owner [Q7].
- A phone design [Q6].
- New roles or rights, and any database change.
- The public site.

## Open questions

None. The mockup (FR6) is where the layout gets settled.
