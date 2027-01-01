# Requirements: changing a published text (US-0211)

Sources: the story US-0211, the product owner's answers Q1 to Q6 in `requirements-analysis-questions.md`, the decision of 2026-12-30 that changes go through an editor, and the tool as it is built, in `../reverse-engineering/developer-scan.md` ("the scan"). "Own proposal" marks what nobody has asked for; it is approved together with this document.

## Intent analysis

A writer who finds a mistake in their published text, or wants to improve it, should be able to do that in Torgny's tool instead of by e-mail. Readers keep seeing the published text until an editor has approved the change. The editor keeps full control over what is published, and factual errors are corrected openly.

**Words used here:** a *change* is the writer's new version of a text that is published. It is *not submitted*, *waiting*, or *sent back*.

## Functional requirements

### FR1. Writing a change

- **FR1.1** A writer can start a change to their own text while it is published. It starts as a copy of what readers see. (US-0211)
- **FR1.2** The writer can change the headline, the standfirst, the text and the pictures, with the same fields, limits and preview as for a draft. The language, the address, the name, the label, the format, the section and the publication date cannot be changed. (US-0211, the scan; the choice of fields is an own proposal)
- **FR1.3** The change is saved apart from the published text. Nothing in it is visible to readers, and its new pictures cannot be opened by others, until an editor has published it. (US-0211)
- **FR1.4** A text has at most one change at a time. (Own proposal)
- **FR1.5** The writer can delete a change that is not waiting. The published text is not affected. (Q3)
- **FR1.6** Only the writer of the text can read, save, submit, take back or delete the change, and only with access and accepted terms. Every other attempt is refused by the server. Editors can read a change only when it has been submitted. (US-0211, US-0612)
- **FR1.7** A text that is scheduled but not yet published cannot be changed this way. The tool says so and refers to the editors, as today. (Own proposal)

### FR2. Submitting a change

- **FR2.1** To submit, the writer must explain what is changed and why, in at most 2,000 characters. The tool says that the explanation is for the editors and is not shown to readers. (Q1)
- **FR2.2** A change that does not differ from the published text cannot be submitted, and the tool says why. (Own proposal)
- **FR2.3** The writer can take the change back until an editor has decided, and then sees it as not submitted. (Own proposal: as for new texts)
- **FR2.4** While the change waits, the tool tells the writer that the published text is unchanged and still visible. (US-0211)

### FR3. The editor's decision

- **FR3.1** A waiting change is found together with the other submitted texts, and is clearly marked as a change to a published text. (US-0211)
- **FR3.2** The editor sees the writer's explanation, and the differences between the published text and the change marked, for headline, standfirst, text and pictures. (Q1)
- **FR3.3** The editor can alter the change before publishing it. (Own proposal: as for new texts, and the terms allow it)
- **FR3.4** To publish a change, the editor must first choose either a correction that readers see, with what was changed and why, or that none is needed. The tool shows Torgny's rule about factual errors beside the choice. Nothing is published before the choice, and the change and the correction are published together or not at all. (Q2)
- **FR3.5** A published change replaces the text at once. The address, the name, the label and the publication date stay, "Uppdaterad" shows the new time, and the previous version is kept. (US-0211)
- **FR3.6** The editor can say no by sending the change back with a comment of at most 2,000 characters. The published text stays as it is. The writer can rework the change and submit it again, or delete it. (Q3)
- **FR3.7** Each submission, taking back, sending back and publication of a change is recorded with who and when, together with the explanation or comment, and is shown with the text's other decisions. (Own proposal: as for new texts)

### FR4. When something happens at the same time

- **FR4.1** Editors can go on correcting, archiving and taking down a published text while the writer works on a change or it waits. (Own proposal)
- **FR4.2** If the published text has been changed since the writer started, both the writer and the editor are told. The editor sees the change compared with the text that readers see now. Nobody's work is overwritten without a choice. (Own proposal)
- **FR4.3** If an editor has saved changes that are not published, a writer's change never overwrites them silently. The editor is told and chooses. (Own proposal, the scan)
- **FR4.4** If the text is taken down or archived, a waiting change is no longer waiting, and can no longer be decided. The writer keeps what they wrote: they can read and copy it until they delete it. (Own proposal)
- **FR4.5** If the writer's access is removed, a waiting change is taken back. A change is deleted 30 days later, and the published text stays. If the access is given back within that time, the change is still there. (Own proposal: as the privacy policy already says)
- **FR4.6** When an administrator deletes the text for good, the change and its pictures are deleted with it. (Own proposal)

### FR5. What the writer is told

- **FR5.1** Torgny's mailbox gets an e-mail when a change is submitted, and the writer gets one when it is published or sent back. The words make clear that the text is published the whole time. They are in the writer's language, as today. (Q4)
- **FR5.2** E-mails about changes count in the present limits: three in 24 hours about one writer's submitted texts, and twenty in all. A change over the limit still reaches the editors in the tool, and the tool tells the writer so, as today. (Q4)
- **FR5.3** In the list of texts and on the text, the writer sees whether there is a change and whether it is not submitted, waiting or sent back with a comment. (US-0211)
- **FR5.4** When an editor has published a change of their own, the writer sees in the tool that an editor has changed the text, and when. (Q5)
- **FR5.5** Every save, submission and decision gives the writer a clear answer, also when it fails, and what they have written is not lost. (US-0211)

### FR6. The guidebook and film 4

- **FR6.1** The guidebook explains how a published text is changed, with a picture of the real screen. Film 4, its subtitles in both languages and its script say that it can be done. (Q6)
- **FR6.2** The product owner approves the new sentence in film 4 before any credits are used, and the finished guidebook and film before they are released. (As in US-0214)
- **FR6.3** They are released together with the change in the tool. (Q6)

## Non-functional requirements

- **NFR1 Access:** Each new database function has tests that show who may call it and who is refused: a visitor, a signed-in person without the right, another writer, and somebody whose access has been removed.
- **NFR2 Readers are never affected:** An automatic test shows that the public text, its pictures and its link preview are the same before, during and after a change that is not published.
- **NFR3 Accessibility:** The new screens pass the automatic accessibility checks in both languages and can be used with the keyboard alone. Differences are marked with more than colour, and can be followed with a screen reader.
- **NFR4 Width:** No sideways scrolling in the writer's pages from 320 to 1920 pixels.
- **NFR5 Languages:** Every new text in the tool exists in Swedish and English.
- **NFR6 Privacy:** No new company gets any data. Pictures of a change that is deleted are removed within two days, as the policy says.
- **NFR7 Tests:** At least 80% of the lines in `src/` stay covered, and the existing tests stay green except where these requirements change the behaviour.

## Constraints

- **C1** A release updates the database first, then the functions and last the site. The tool that is open in somebody's browser must go on working with the new database, and migrations only add.
- **C2** About 430 ElevenLabs credits should be left until 29 January 2027, by our own count. The new sentence in film 4 is at most 200 characters. Nothing is bought.
- **C3** Everything is released once, through one pull request.

## Assumptions

- **A1** The terms and the privacy policy stay as they are. The scan found no sentence in them that becomes false. The policy already says that changes which are not submitted are deleted 30 days after the access is removed.
- **A2** A change that is sent back counts as not submitted, and not as a declined text. The rule of 12 months for declined texts therefore does not apply to it.

## Out of scope

- Publishing a change at a chosen time.
- Asking in the tool for a published text to be removed. That is done by e-mail, as today.
- Comparing older versions in the writer's part of the tool.
- A change that is published without an editor.
- A possible fault that the scan found and nobody has tried: a text that is linked to a translation, taken down, and submitted again in another language may give a technical error. It can become a story of its own.

## Open questions

- How the change is shown to the writer and the editor, and the new sentence in film 4. Both are settled with the mockups.
