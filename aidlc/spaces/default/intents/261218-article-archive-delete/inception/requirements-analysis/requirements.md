# Requirements: archive, restore and permanent delete of articles (US-0612)

## Intent analysis

Editors need a way to take an article away from readers without losing it (archive), to bring it back (restore), and an administrator needs a way to remove one for good (permanent delete). Today an article can only be unpublished, and nothing can be deleted. The story is US-0612 in `docs/epics/EPIC-06-editorial-operations-and-moderation.md`; its decisions of 2026-12-18 are the main source, together with the answers in `requirements-analysis-questions.md` (Q1-Q5).

- **Type:** enhancement of the existing editor tool (brownfield)
- **Scope:** multi-component: database (schema `editorial` and `public.articles`), the editor tool (`src/editorial/`, `src/resources/editorialResource.ts`), and image storage
- **Complexity:** standard

Sources: US-0612 story and decisions [story]; questions file answers [Q1]-[Q5]; code scan of 2026-12-18 in `aidlc/spaces/default/codekb/torgny/` [scan].

## Functional requirements

### FR1 Archive an article

- **FR1.1** Every editor can archive any article that is not already archived, whatever its state (draft, scheduled or published). [story]
- **FR1.2** Archiving a published or scheduled article takes it off the site in the same step, and the confirmation tells the editor that the article is live (or scheduled). [Q1]
- **FR1.3** An archived article is not shown anywhere a reader can reach it: article page, homepage, section lists, search, filters, related content, opposing-side and language links, contributor counts and link previews. Its address answers with the ordinary not-found page (404). [story] [scan]
- **FR1.4** Archiving keeps the article's text, working version, published-version copies, analysis links and images. [story]
- **FR1.5** The editor may give a reason; none is required. [Q2]

Acceptance criteria:
- Given a published article, when an editor archives it and confirms, then it is archived, its address returns the not-found page, and it is absent from the homepage, lists, search and link previews.
- Given a draft article, when an editor archives it, then it is archived and nothing changes on the public site.
- Given an archived article, when an editor tries to archive it again, then nothing changes and the tool says it is already archived.

### FR2 See and restore archived articles

- **FR2.1** Archived articles stay visible to every editor in the tool, marked as archived and separable from active articles (for example a filter or section). [story]
- **FR2.2** An archived article cannot be edited, published, scheduled, linked to an analysis or given a new AI draft until it is restored. [story]
- **FR2.3** Every editor can restore an archived article. It comes back as an unpublished draft with the same address, and becomes public again only when an editor publishes it. [story]
- **FR2.4** The editor may give a reason when restoring; none is required. [Q2]

Acceptance criteria:
- Given an archived article, when an editor opens it, then the tool shows it read-only with a Restore action and no save or publish actions.
- Given an archived article, when any database writing function is called for it (save, publish, schedule, link analysis, prepare analysis, discard, AI draft), then the change is refused with a clear outcome and the article is unchanged.
- Given an archived article that was published before, when an editor restores it, then it is an unpublished draft at the same address, and readers still get 404 until it is published again.

### FR3 Administrator role

- **FR3.1** There is an administrator right on top of being an editor. It is given and taken away with a SQL function run in Supabase, the same way as the party-attitudes right. Managing roles in the tool is out of scope. [Q5] [scan]
- **FR3.2** Removing an editor also removes the administrator right. [scan]
- **FR3.3** The tool knows whether the signed-in editor is an administrator and offers Permanent delete only to administrators. [story]

Acceptance criteria:
- Given an editor without the right, when the administrator function grants it, then that editor sees Permanent delete on archived articles at their next page load.
- Given an administrator who is removed as editor and later added again, then they are not an administrator until the right is granted again.

### FR4 Permanently delete an archived article

- **FR4.1** Only an administrator can permanently delete, and only an archived article. A request from anyone else, or for an article that is not archived, is refused with an answer (not an error that would show the tool's no-access page), and nothing is deleted. [story] [scan]
- **FR4.2** The tool asks for explicit confirmation that names the article (its headline) before deleting. [story]
- **FR4.3** Permanent delete removes the article's working version, its public row, every kept copy of its published versions, and its links to analyses. The analyses themselves stay. [story] [scan]
- **FR4.4** A paired article (the other side of a debate pair, or a language version) is left intact and simply no longer paired. [scan]
- **FR4.5** An AI draft run record for the article is kept, without the article's text, detached from the article, so the AI writing stays on record and the month's counted AI spend does not change. [Q3]
- **FR4.6** The image files the article uses are deleted when no other article (in any working version or published copy) and no contributor uses the same file. Files used elsewhere are kept. [Q4]
- **FR4.7** The article's address can never be given to another article afterwards. [story] [scan]
- **FR4.8** The administrator may give a reason; none is required. [Q2]

Acceptance criteria:
- Given an archived article and an administrator, when they confirm Permanent delete, then the article, its published copies and analysis links are gone, its images used nowhere else are gone, and the tool returns to the article list.
- Given an article that is not archived, when an administrator asks to delete it, then nothing is deleted and the tool says it must be archived first.
- Given an editor who is not an administrator, when the delete function is called for an archived article, then the answer is "not allowed" and nothing is deleted.
- Given a deleted article whose address was `x`, when an editor saves a new article that would get address `x`, then it gets a different address (as with any taken address).
- Given a deleted article that shared its lead image with another article, then that image file still exists.

### FR5 Record of what happened

- **FR5.1** Every archive, restore and permanent delete is recorded with who did it, when, the action, the article's id, address and headline at that moment, and the reason if one was given. [story]
- **FR5.2** The record of a permanent delete survives the delete and holds no article text. [story] [scan]
- **FR5.3** The record cannot be changed or removed through the tool or the API. Reading it in the tool is out of scope; an administrator reads it in Supabase. [assumption]

Acceptance criteria:
- Given any archive, restore or permanent delete, then exactly one record with these fields exists afterwards.
- Given a permanently deleted article, then its record still exists and names the deleting administrator.

## Non-functional requirements

- **NFR1 Security:** archive, restore and delete run in the database with the existing per-call editor check; permanent delete additionally checks the administrator right on the server, so hiding the button is never the only protection. Image file deletion happens server-side with a key the browser never sees, or through a storage policy that only administrators pass. [story] [scan]
- **NFR2 Atomicity:** each archive, restore and permanent delete of the article's records is one database transaction: it fully happens or not at all. If image file removal fails after the records are gone, the article stays deleted, the failure is logged, and the leftover files are only reachable by exact address. [scan]
- **NFR3 Concurrency:** archive, restore and delete take the same per-article lock and revision check as saving, so an article cannot be archived while someone else's save is applied, and a stale tool cannot act on an article that changed state. [scan]
- **NFR4 Compatibility during deploy:** the change is additive first. An editor tool that is already open in a browser when the new release deploys keeps working; in particular the article list must not fail because of a state it does not know. [scan]
- **NFR5 Accessibility and language:** new buttons, confirmations and messages follow the tool's existing Swedish texts and dialog component, are reachable by keyboard and labelled for screen readers. [scan]

## Constraints

- Database changes go in a new migration that sorts after `20261222090000_party_attitudes.sql`; database tests run in CI only (no Docker on this machine). [scan]
- Only `src/resources/` may import Supabase (ESLint and `src/architecture.test.ts`). [scan]
- The access test expects every `editorial_*` function to answer an editor rather than refuse; new functions follow that. [scan]
- Deleting a storage file must go through Supabase Storage, not by deleting rows in SQL. [scan, platform knowledge to confirm in design]

## Assumptions

- **A1** Archived articles never appear on the public site, so no reader-facing text is needed for them; the ordinary 404 is enough. [story]
- **A2** The record of archive, restore and delete is read by an administrator in Supabase; a history view in the tool is a later story. [assumption]
- **A3** Permanent delete is a rare administrator action, so checking every working version, published copy and contributor portrait for an image address at delete time is acceptable. [assumption]

## Out of scope

- Contributor rules (no contributor accounts yet; US-0201).
- Managing roles in the tool, and roles other than editor and administrator (rest of US-0605).
- Automatic deletion after a retention period, and legal hold (open question "Content lifecycle and retention").
- A 410 Gone page or a notice to readers.
- Deleting or archiving analyses, contributors, ads or images on their own.
- A history view of archive/restore/delete in the tool.

## Open questions

None. All questions were answered on 2026-12-18 (Q1-Q5).
