# Requirements: compare and restore article versions (US-0609)

## Intent analysis

An editor who has changed an article, or finds that a published change was wrong, should be able to see what an earlier version said and get it back without asking an administrator. Copies of every published version are already kept (see `architecture.md`, "Article Versions"). Editors cannot reach them today.

Sources: the request, US-0609 in `docs/epics/EPIC-06-editorial-operations-and-moderation.md`, the answers Q1 to Q3 in `requirements-analysis-questions.md`, and the code scan.

## Functional requirements

### FR1: See the kept versions

- **FR1.1** The history on an article's page in the tool lets the editor open every kept version: those made when the article was published, scheduled, updated or imported. Events without a copy have no such choice. (US-0609)
- **FR1.2** Each version shows what happened, when in Swedish time, and who did it. An imported version has no person. (US-0609, scan)
- **FR1.3** Only a signed-in editor can read kept versions. Anyone else is refused by the database. (scan)

### FR2: Compare

- **FR2.1** Opening a version compares it with the text in the form right now, including changes that are not saved. (Q2)
- **FR2.2** Headline, standfirst and body are shown as one text, where words only in the old version are struck through and words only in the current one are highlighted. (Q3)
- **FR2.3** Every other field that differs is listed with its earlier and current value, in words and not as ids or codes: sections, topic, area, format, language, contributor, the other side of a pair, address, and the lead image with alt text and credit. (Q3)
- **FR2.4** When nothing differs, the tool says so.
- **FR2.5** A field missing from an old copy counts as empty. A contributor or paired article that no longer exists is described as removed. (scan)
- **FR2.6** Comparing changes nothing, and works for archived articles and external analyses too. (scan)

### FR3: Restore

- **FR3.1** From the comparison, the editor can put the version in the form as unsaved changes. Nothing is stored until the editor saves, and nothing reaches readers until they publish. (Q1)
- **FR3.2** When the form has unsaved changes, or saved changes that are not published, the tool first says that they will be replaced and asks for confirmation. (scan: no copy of such text exists)
- **FR3.3** The address and the label (origin) always stay as they are now. So does the format when it is locked. The tool says so when the old version had another value. (scan)
- **FR3.4** A contributor or paired article that no longer can be chosen is left empty, and the tool says so. (scan)
- **FR3.5** Restoring is not offered for an archived article or an external analysis. (scan)
- **FR3.6** After restoring, saving works as it does today, including the refusal when somebody else has saved meanwhile. (US-0609, Q1)

### FR4: When it fails

- **FR4.1** If a version cannot be fetched, the tool says so and offers to try again. The text in the form is untouched. (US-0609)

### FR5: Documentation

- **FR5.1** The decision "the tool does not show the copies" in EPIC-06 and the instructions for recovering a text in `supabase/README.md` are updated to match. (scan)

## Acceptance scenarios

**Compare.** Given a published article updated once, when the editor opens the first version from the history, then removed and added words are marked and other changed fields are listed with before and after.

**Restore.** Given that comparison and no unsaved or unpublished changes, when the editor restores the version, then the old text is in the form as unsaved changes and the public article is unchanged. When the editor saves and publishes, readers see the old text at the same address.

**Text at risk.** Given unsaved changes, when the editor chooses to restore, then the tool asks first. When the editor cancels, the form is exactly as before.

**Conflict.** Given a restored version in the form, when somebody else has saved the article meanwhile, then the save is refused and nobody's text is overwritten.

**No access.** Given somebody who is signed in but not an editor, when they ask the database for a version, then they are refused.

## Non-functional requirements

- **NFR1 Security:** the new database function checks that the caller is an editor and cannot be run by anonymous visitors. Tests in CI prove both.
- **NFR2 Accessibility:** differences are not shown by colour alone, and can be told apart with a screen reader. The automatic accessibility check (axe) in the browser tests reports no violations.
- **NFR3 Languages and screens:** all new texts exist in Swedish and English, and the comparison is usable without sideways scrolling at the four widths the browser tests cover.
- **NFR4 Speed:** comparing two texts of 5,000 words each takes at most 1 second in the browser.
- **NFR5 Privacy:** no article text is written to logs.

## Constraints

- There is no Docker on this machine. Database tests run in CI on a pull request.
- The new migration must sort after `20261224090000_commons_images.sql`.
- During a deploy the database is changed before the site, so existing functions keep their answers.
- The names `editorial_restore` and `restore.*` already belong to the archive. The new parts need other names.

## Assumptions

- Several copies of the same text, made when only the publication time was changed, are all listed. Comparing them says that nothing differs, which is enough.
- Kept versions stay as long as the article does, as today.

## Out of scope

- Linked language versions (US-0103). That criterion in US-0609 stays open.
- Comparing two old versions with each other. (Q2)
- Recording in the history that a text came from an older version. (Q1)
- Keeping copies of ordinary saves. Only published versions can be restored.

## Open questions

- None for this work. US-0609 will still have one open criterion afterwards, so its final status is decided when the work is approved: keep it in progress until US-0103, or move that criterion to US-0103 and close it.
