# EPIC-01: Editorial publishing

> Epic file — for an overview of all epics see [FEATURES.md](../FEATURES.md).

---

> Editorial content, the reader-facing publication experience and language versions. Editorial articles must be distinguishable from contributor submissions, external political analyses and sponsored material.

**Stories:** US-0101, US-0102, US-0103, US-0104, US-0105, US-0106, US-0107, US-0108, US-0109, US-0110, US-0111

**Status:** Working draft — product review required. Stories are draft requirements, not approved implementation scope.

## User Stories

**US-0101: Read editorial articles** 🚀 Deployed

- As a **reader**, in order to **ensure that I can understand issues shaping Sweden and Europe**, I would like to **read editorial articles in a clear, accessible format**.

- **Epic:** EPIC-01
- **Status:** Deployed 2026-12-15: reading page, sharing, language and layout, and every article shows whether it is editorial, contributor, external analysis or sponsored.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Editorial articles are distinguishable from contributor submissions, external political analyses and sponsored material.
  - [x] **User experience:** An article presents its headline, standfirst or summary, body, author/byline, publication date and relevant topic information.
  - [x] **User experience:** The article can be shared through a stable public URL.
  - [x] **Technical/product behaviour:** The article page exposes its publication language and relevant metadata.
  - [x] **Technical/product behaviour:** The reading experience works on common mobile and desktop screen sizes.
  - [x] The page remains understandable when optional metadata or a lead image is absent; unavailable fields are omitted rather than shown as empty placeholders. Keyboard navigation, text resizing and assistive-technology labels support the primary reading flow.
- **Dependencies:** TBD

**US-0102: Publish in Swedish or English** 🚀 Deployed

- As an **editor**, in order to **ensure that Torgny can serve both language communities as equal audiences**, I would like to **publish an article in Swedish or English**.

- **Epic:** EPIC-01
- **Status:** Deployed 2026-12-15: every article has one explicit language, shown to readers and available as a filter.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Swedish and English are supported publication languages from the outset.
  - [x] **Technical/product behaviour:** Every published article has one explicit primary language.
  - [x] **Technical/product behaviour:** Language selection is available to navigation, metadata and presentation.
  - [x] **Technical/product behaviour:** The system does not assume that every article must have a second-language version.
  - [x] The selected language is validated against the supported set; unsupported or missing language values are not silently inferred from the coverage area.
- **Moved:** the editor's choice of language, and keeping it on edit and republishing, to US-0603. Language in search to US-0502.
- **Dependencies:** TBD

**US-0103: Connect translated versions** 🚀 Deployed

- As an **editor**, in order to **ensure that readers can switch language without losing the relationship between versions**, I would like to **associate a translated article with its original**.

- **Epic:** EPIC-01
- **Status:** Deployed 2026-12-22
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** A translation is a language version of the same content item, not an unrelated article.
  - [x] **User experience:** Readers can see and select available language versions.
  - [x] **User experience:** If no translation exists, the interface does not imply that one is available.
  - [x] **Technical/product behaviour:** Each version retains its own language-specific URL and metadata.
  - [x] **Technical/product behaviour:** The relationship between original and translation is maintained when either version is updated or unpublished.
  - [x] **Technical/product behaviour:** A translation can be marked as machine-produced, editor-reviewed or author-approved.
  - [x] A reader is never redirected to an unpublished or unavailable translation. If one version is unpublished, the other version's availability and language switcher reflect the actual state.
  - [x] **Business:** Search should not treat translated versions as unrelated duplicates when they represent the same article. (Moved from US-0502.)
  - [x] Version handling preserves the relationship between language versions and the content's publication identity. (Moved from US-0609.)
- **Decided 2026-12-22:**
  - Readers see that an article is a translation and how it was made. Contributors have no accounts yet, so an editor vouches for the author's approval.
  - When the headline, standfirst or text of either version changes after the mark was set, the tool warns the editor and says which one. The mark stays until an editor sets it again. Approval of an exact text is US-0606.
  - A search without a language filter shows two linked, published versions as one hit, with a link to the other language. With a language filter only that language is shown.
  - A new, changed or removed link applies to readers at once, without publishing either article again.
  - Lists, the homepage and counts still show the versions separately (changed by US-0104). External analyses keep their own link (US-0705).
- **Dependencies:** TBD

**US-0104: Read content in a preferred language** 🚀 Deployed

- As a **reader**, in order to **I can find relevant content comfortably while retaining access to other-language material**, I would like to **Torgny to prioritize my preferred language**.

- **Epic:** EPIC-01
- **Status:** Deployed 2026-12-23
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Language preference is a presentation and discovery preference, not a restriction on access.
  - [x] **User experience:** Readers can change their preferred language.
  - [x] **User experience:** When a translation exists, readers can move between language versions.
  - [x] **Technical/product behaviour:** The preference affects relevant navigation and content recommendations.
  - [x] **Technical/product behaviour:** A reader can still discover and open content in the other language.
  - [x] An explicit language choice made by the reader takes precedence over an inferred browser preference. Opening a language-specific shared URL does not silently replace the requested version.
- **Decided 2026-12-22:**
  - The language switch that is already there chooses both the language of the site and which language version is shown. There is no second setting.
  - Two language versions are shown as one, in the reader's language, on the homepage, in lists, on contributor pages, in counts, in related articles and in search. An article that only exists in the other language keeps its place, and its card on the homepage names its language. Related articles in the reader's language come first. In search, the two languages of an external analysis are still two hits.
  - A reader who has never chosen gets English when the browser asks for English and not for Swedish, and otherwise Swedish. The guess is not stored, and search engines always get Swedish.
- **Dependencies:** TBD

**US-0105: Present recurring editorial formats** 🚀 Deployed

- As a **reader**, in order to **ensure that I can quickly find the kinds of coverage I value**, I would like to **recognize recurring editorial formats**.

- **Epic:** EPIC-01
- **Status:** Deployed 2026-12-15: eleven formats as structured data, labelled on cards and articles, and filterable. An unknown format does not break a page.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** Torgny can organize editorial content into recurring formats such as daily briefings, explainers, interviews, columns, thematic series and opposing views.
  - [x] **User experience:** A format is identifiable on article cards and article pages where relevant.
  - [x] **Technical/product behaviour:** Format is structured metadata and can be used in discovery.
  - [x] **Technical/product behaviour:** The initial set of formats can be configured without changing the underlying article-reading experience.
  - [x] A format can be assigned independently of topic, coverage area and content origin. Removing or renaming a format does not orphan published articles or make their content inaccessible.
- **Dependencies:** TBD

**US-0106: Save an article** 🚧 In progress

- As a **registered reader**, in order to **ensure that I can return to it later**, I would like to **save an article**.

- **Epic:** EPIC-01
- **Status:** In progress since 2026-12-25. Built, not yet deployed: a reading list in the reader's browser. Missing: the list in the reader's account, which needs accounts for readers (US-0401).
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **User experience:** A reader can save and remove an article from a personal reading list.
  - [ ] **User experience:** Saved articles are available from the reader's account.
  - [x] **Technical/product behaviour:** A saved item points to the content identity and opens the appropriate available language version.
  - [x] **Technical/product behaviour:** Unpublished or deleted content is not presented as if it were still publicly available.
  - [x] The same article cannot appear multiple times in the reading list merely because the reader saved different language versions. If an item becomes unavailable, its state is explained and the reader can remove it.
- **Decided 2026-12-26:**
  - Until readers have accounts (US-0401), the reading list is only in the reader's browser, without an account. It moves to the account later.
  - A saved article that is no longer public keeps its headline in the list, with a text saying that it is not available. The text is the same whether the article is unpublished, archived or deleted.
- **Dependencies:** US-0401 (the list in the account)

**US-0107: Present sources and references** 📋 Planned

- As a **reader**, in order to **assess the basis of an article's claims**, I would like to **open the sources and references associated with an editorial article**.
- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] An editor can associate one or more references with an article and provide the information needed to identify each source.
  - [ ] Readers can distinguish a source reference from an ordinary hyperlink in the article body.
  - [ ] A reference opens the intended source when a valid destination is available.
  - [ ] Missing, inaccessible or incomplete source details are not presented as verified references.
  - [ ] References remain associated with the correct language version and are available to editorial review.
- **Dependencies:** US-0101, US-0603, US-0607

**US-0108: See article update and correction information** 🚀 Deployed

- As a **reader**, in order to **understand whether an article has changed since publication**, I would like to **see relevant update and correction information**.
- **Epic:** EPIC-01
- **Status:** Deployed 2026-12-25
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] An article displays its original publication date and, where applicable, a clear last-updated indication.
  - [x] A material correction can be distinguished from a minor editorial or typographical update.
  - [x] A published correction notice explains what was corrected without obscuring the original publication context.
  - [x] Readers can access the correction information from the article itself.
  - [x] Update and correction information is retained for each language version without implying that one version was updated when only another was changed.
- **Already in place:** US-0607 gives an article with a correction a line by its date of publication, which leads to what was changed and why below the text. It belongs to one language version.
- **Decided 2026-12-24:**
  - Every change that is published on an article that readers can already see counts as an update, whatever was changed. The editor gets no extra question. The article shows "Updated" with the date of the latest one.
  - Changes published before this release are shown too, as far back as the editor tool has kept them.
  - An article that is unpublished and published again keeps getting a new date (US-0603), and also shows "First published" with its original date.
  - When the latest correction and the latest update are from the same day, Swedish time, only "Corrected" is shown. From different days, both are shown.
- **Dependencies:** US-0101, US-0603, US-0607

**US-0109: Give article images the Torgny style automatically** 📋 Planned

- As an **editor**, in order to **ensure that every article looks like Torgny without manual image editing**, I would like to **have the images I add to an article processed into the Torgny image style by the system**.
- **Epic:** EPIC-01
- **Status:** Draft — not yet reviewed
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [ ] **Business:** Every image added to an article (lead image and images in the body) is processed by a backend edge function when the article is created or the image is added, not by each reader's browser.
  - [ ] **Business:** The processed image follows [visual identity](../design/visual-identity.md) "Photography and illustration" and "Orange graphic motif": monochrome documentary treatment, an orange graphic shape (diagonal slash, band, corner wedge, frame or underline, varied in direction, angle, width and placement, and sometimes none), and halftone and grain that do not reduce legibility.
  - [ ] **Business:** Orange shapes are framing or emphasis and are never placed as a filter over a face; portraits keep recognisable facial features and natural proportions.
  - [ ] **User experience:** The editor sees the processed image in the article preview before publishing and can choose another motif variant or keep the original image unprocessed.
  - [ ] **User experience:** An image that is already in Torgny style (monochrome with the orange motif) is detected and kept as it is, not processed a second time.
  - [ ] **Technical/product behaviour:** The original upload is kept unchanged alongside the processed version, so the treatment can be re-run if the style guide changes.
  - [ ] **Technical/product behaviour:** Processed images are stored in web-optimised formats and sizes for mobile and desktop, with dimensions recorded so pages reserve their space while loading.
  - [ ] **Technical/product behaviour:** The chosen motif is stored with the image, so the same image looks the same on every visit and in every place it appears.
  - [ ] **Technical/product behaviour:** Alt text, caption and photo credit entered by the editor are kept with the processed image.
  - [ ] If processing fails or times out, the article can still be saved; the editor is told which image was not processed and can retry. Unsupported file types and oversized files are rejected with a clear message. An article is never published with an image stuck in processing without the editor being told.
- **Dependencies:** US-0101, US-0102

**US-0110: Understand what Torgny is** 🚀 Deployed

- As a **first-time reader**, in order to **judge what kind of publication I am reading and who stands behind it**, I would like to **read a clear presentation of Torgny**.

- **Epic:** EPIC-01
- **Status:** Deployed: built, approved and released 2026-12-15, in the reader-discovery work.
- **Priority:** TBD
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** The About page presents Torgny as an online magazine (Swedish: nätmagasin) about politics, ideas and Europe, published in Swedish and English.
  - [x] **Business:** The page states Torgny's editorial outlook openly, in wording approved by the product owner.
  - [x] **Business:** The page explains the difference between editorial articles, contributor articles, externally generated (AI) political analysis and sponsored material.
  - [x] **User experience:** The page is available in Swedish and English and follows the selected interface language.
  - [x] **User experience:** The "Om Torgny" / "About Torgny" entries in the footer and the menu open the page and no longer say "Kommer snart" / "Coming soon".
  - [x] **User experience:** The page links to the contact information (US-1007) and the contributors.
  - [x] **Technical/product behaviour:** The page has a stable, shareable URL with its own title and description in each language.
  - [x] The page does not describe features that are not available as if they were, and does not claim an ansvarig utgivare or utgivningsbevis before one is in place.
- **Moved:** the link from the About page to the publisher information to US-1012.
- **Dependencies:** US-1007, US-1012

**US-0111: Show a preview when a link is shared** 🚀 Deployed

- As a **reader**, in order to **let the people I share with see what a link is about before they open it**, I would like to **have links to Torgny shown with a title, summary and image on Facebook and other social platforms**.

- **Epic:** EPIC-01
- **Status:** Deployed 2026-12-16. The server writes the title, description and image into the first HTML. How the platforms show it (the third criterion) is still to be checked by hand.
- **Priority:** High (product owner, 2026-12-15)
- **Complexity:** TBD
- **Acceptance Criteria:**
  - [x] **Business:** A shared article link shows the article's own headline, standfirst and lead image, without text or logo added to the image, and identifies Torgny as the publication.
  - [x] **Business:** Sponsored material, external political analyses and contributor articles are labelled as such in the preview title, in the article's language and with the same words as on the site (for example "Sponsrat" / "Sponsored"), so that the preview does not present them as Torgny's editorial articles.
  - [ ] **User experience:** Previews work on Facebook, Messenger, WhatsApp, LinkedIn, X, Bluesky, Slack and iMessage.
  - [x] **User experience:** The preview is in the language of the shared article, with å, ä and ö shown correctly.
  - [x] **User experience:** The home page, sections, contributor profiles and the About page also have a preview with their own title and description.
  - [x] **User experience:** A page without an image of its own uses a common Torgny preview image that follows the [visual identity](../design/visual-identity.md): the white wordmark on a dark background, with signal orange (`#FF8200`) used sparingly as a graphic accent.
  - [x] **Technical/product behaviour:** The title, description, image, address, language and content type are in the first HTML response from the server, and can be read without running JavaScript.
  - [x] **Technical/product behaviour:** The preview image has a full public address, a format and size the platforms accept, and stated dimensions and alt text.
  - [x] **Technical/product behaviour:** The preview uses the page's canonical address, so that the same article shared with different tracking parameters is treated as one page.
  - [x] **Technical/product behaviour:** When an article's headline, standfirst or image is changed and published, newly fetched previews show the new version. Previews already stored by a platform may remain until that platform fetches the page again.
  - [x] A draft, unpublished or unknown address never reveals a headline, summary or image from the article. Text from an article cannot break or add to the page's HTML. If the article data cannot be fetched, the page still opens for readers and the preview falls back to the general Torgny title, description and image.
- **Dependencies:** US-0101, US-0102. US-0206 (contributors share their work) builds on this story. US-0109 can later supply the processed image.

## Outstanding product decisions

  - [ ] Should an article's translation become marked as needing review whenever the original changes materially?
  - [ ] What exact editorial policy governs source citations, links and correction notices?
  - [ ] Should editorial series be managed as a distinct editorial object or only as a format and grouping?
  - [ ] US-0109: Should the processed image be fixed pixels, or should the motif stay a layer drawn by the site so it can follow later design changes?
  - [ ] US-0109: Should the edge function detect faces automatically to keep shapes off them, or should the editor mark the subject?
  - [ ] US-0109: Which image sizes, formats and storage limits apply?
  - [x] US-0111: Should the preview image be the lead image as it is, or the image with the Torgny logo and the headline added? **Decided 2026-12-15:** the lead image as it is.
  - [x] US-0111: What should the common Torgny preview image look like? **Decided 2026-12-15:** as described in the [visual identity](../design/visual-identity.md).
  - [x] US-0111: How should sponsored material, external analyses and contributor articles be labelled in a preview: in the title, in the summary or in the image? **Decided 2026-12-15:** in the title.
  - [x] US-0110: How should the editorial outlook be worded publicly? The product direction says "social-liberal". **Decided 2026-12-15:** "Torgny är ett socialliberalt nätmagasin om politik, idéer och Europa. Vi tror på individens frihet, en stark demokrati och ett öppet Europa. Våra ledare har en hållning, och vi ger plats åt dem som tycker annorlunda." The English text says the same.
  - [x] US-0110: Which people (editors, founders) are presented on the page? **Decided 2026-12-15:** nobody by name for now. The page describes the magazine and links to the contributors page.
