# Developer scan: torgny, for changes to a published text (US-0211)

Read on 2027-01-01 at commit `35519814747fbb5771de7337c6b426636f4053be`. Nothing was run. This describes what exists and which facts constrain the work. It chooses no solution.

Migrations are written with their last letters: **T** `20261216090000_editor_tool`, **PD** `20261219090000_perspective_drafts`, **C** `20261224090000_commons_images`, **W** `20261231090000_contributor_writing`, **E** `20261231100000_contributor_entry`, **D** `20261231110000_contributor_decisions`, **P** `20261231120000_contributor_pictures`, **A** `20261231130000_after_the_decision`, **L** `20261231140000_leaving`. Many functions are patched by later migrations through `pg_temp.change`, so each statement gives the version that holds now.

## Developer Code Scan Results

### The answer in short

- Once a text is public, its writer can read it in the tool, open and copy its address, and write an e-mail. Nothing else. `contributor_save`, `contributor_submit` and `contributor_delete` all refuse a text in the state `accepted`.
- Torgny already keeps a working version apart from the public one, and already publishes changes to a public article in one step. Readers never see a saved change before that.
- There is **one** row, one state and one revision for the writer's copy, and **one** working version. Both are also what an editor uses after publication. Today's submission writes straight over the editors' working version, returning closes the article for the editors, and taking down writes over both copies. These three are the real constraints.
- No sentence in the terms or the privacy policy becomes false. One sentence in the guidebook and one in film 4 (voice, script and both subtitles) do. `guide.test.ts` would not notice either.

### 1. The life of a contributor's text

**Three rows with the same id.** The id is the only link between them; no foreign key joins them.

| Row | What it is | Where |
|---|---|---|
| `editorial.contributor_texts` | The writer's copy: `contributor_id`, language, headline, standfirst, body, suggested format and section, lead image with alt text and credit, `state`, `revision`, `created_at`, `saved_at` | W:83-110; `changed_by_editor` D:27-30; `take_down_unseen` A:32-35 |
| `editorial.articles` | The editors' working version, made at the first submission. `from_contributor` says who submitted it, `held_by` is `editors` or `contributor`, `accepted_at` when it was approved | T:32-77; W:138-146; D:61-63 |
| `public.articles` | What readers get. Written only when something is published or scheduled. Readers see a row only when `status='published' and published_at<=now()` | T:9-10, 1140-1142 |

`editorial.review_records` (W:116-130, D:34-50) holds what happened: `submitted`, `taken_back`, `returned`, `declined`, `accepted`, `time_changed`, `time_cancelled`, `taken_down`, `access_removed` (L:42-48). A comment of at most 2,000 characters is required for `returned` and `declined`, and allowed for nothing else.

**States and who moves the text.** The column has `draft`, `waiting`, `returned`, `declined` and `accepted` (W:102-104). The writer is shown `accepted` as scheduled or published.

| From | To | Who | Function now |
|---|---|---|---|
| (new), draft, returned | the same | writer | `contributor_save`, last whole in E:613-709, patched D:1030, P:567, A:923 |
| draft, returned | waiting | writer | `contributor_submit`, D:553-692, patched P:598, A:950 |
| waiting | draft | writer | `contributor_take_back`, D:515-547 |
| waiting | returned, declined | editor | `editorial_return`, `editorial_decline` through `refuse_text`, D:415-468 |
| waiting, or a draft after take-down | accepted | editor | `editorial_publish`, D:946-1009, patched A:872-882 |
| accepted | draft | editor | `editorial.take_down`, A:439-498, used by `editorial_unpublish` and `editorial_archive` |
| waiting | draft | editor who removes access | `editorial.remove_access`, L:249-294 |
| draft, returned | (deleted) | writer, only if never public | `contributor_delete`, P:471-507, A:965 |

**At publication** the writer's copy is overwritten with what was published, its state becomes `accepted` and its revision goes up (D:985-1000). When an editor later publishes changes (`update`), the copy is refreshed again, but **no record is made** ("Changes that are published later are no new decision", D:1001-1006). Since e-mails hang on records, the writer is not told.

**What the writer sees today.** `contributor_text_json` (D:475-508, P:632-637, A:915-918) gives the whole text in every state, with `publish_at`, `article_address` and the record.
- `MyTextsPage.tsx:86-122` lists every text, links to `/redaktion/texter/:id`, and for a published one shows the link to the public page and a button that copies it.
- `WriteTextPage.tsx:96` opens the form only for a new text or when `isWritable(state)` is true, which means draft or returned (`contributorModel.ts:149`). Otherwise `:459-517` shows the text to read. For scheduled and published texts `:492-496` adds "Vill du ändra något? Skriv till …" with a link to Torgny's mailbox.
- `HeldTextPage` is **not** for contributors. It is what an editor sees when the writer holds the text, reached from `ArticleEditPage.tsx:625-628`.

### 2. What an editor's change after publication does

- **Save** (`editorial_save`, body C:293-477, wrapper now A:773-820) writes only `editorial.articles`. `editorial.has_changes` compares it with the public row. The writer's copy gets the editor's text only while it is a draft after take-down, not while it is accepted.
- **Publish changes** (`update`; body PD:1012-1103, called `editorial.publish_article` since D:937) needs a published or scheduled article. `editorial.release` (C:252-289) replaces the public row in one step. `published_at` is kept (PD:1084). An event `changes_published` is written with a full copy of the content (PD:1087-1094); for a scheduled article the event is `scheduled`.
- **Discard** (C:480-529) restores the working version from the public one.
- **A saved change that is not published is never visible to readers.** It is in another table, in a schema that readers cannot reach.
- **Address and origin.** The slug is locked from the first publication (C:392-396) and the content origin is protected (C:419-424). For a contributor's text, `editorial_save` puts back the byline and origin whatever the form sends (A:773-820).
- **Versions.** Every publication leaves a whole copy in `editorial.article_events`, listed by `editorial_versions` (W:1107-1136) and compared with the form in `VersionsDialog.tsx`. Two kept versions cannot be compared with each other.
- **"Uppdaterad".** `public.article_dates` (`20261229090000:17-35`) gives the latest `changes_published` after publication. Every published change moves it, however small.
- **Minor or material.** Nothing in the data tells them apart. The only difference for readers is a correction (`20261228090000`): an editor writes what changed and why, at most 2,000 characters each, and it is public at once, whether or not the text has changed. It points at no version. The rule is shown to the editor at `texts.ts:783` and `:2002`: "Sakfel som påverkar förståelsen rättas synligt. Stavfel och språkputs behöver ingen rättelse till läsarna." It is also the decision in EPIC-06 (US-0607), and the editor decides each case. `CorrectionsSection.tsx:457-464` warns when the article has changes that are not published.

### 3. What stops a contributor today, and what assumes one submission

**Checks in the database**

| Check | Where now | Effect on a published text |
|---|---|---|
| State must be draft or returned | `contributor_save` E:679-680, D:1030-1031; `contributor_submit` D:590-592; `contributor_delete` P:495-500 | `state_changed`, nothing saved |
| State must be waiting | `contributor_take_back` D:515-547; `refuse_text` D:415-447 | Nothing to take back, return or decline |
| A picture needs a text in draft or returned | `picture_room` P:87-112, `may_add_picture` P:160 | No new picture can be uploaded |
| `publish` needs an article that is not published, `update` one that is published or scheduled | PD:1048-1056 | Not a check on the writer, but it decides how a change can be approved: a public article can only get `update`. Nothing there looks at the writer's state, so an `update` of a waiting text would set it to `accepted` **without a record**, and so without an e-mail (D:1001-1006) |
| Guard on both article tables | `refuse_contributor_change` D:286-347, P:665, L:1094 | `from_contributor` and origin can never change. While the contributor holds the article, only the profile and the paired article may change. The public row can be written only while `held_by='editors'`, and its byline must be the working version's |
| Held by the contributor implies not archived | A:38-39 | |
| Right to own text, accepted terms | `require_contributor`, `terms_missing` | These already cover "only contributions they are authorized to manage" |

**What assumes one submission at a time**

1. One row, one `state`, one `revision` per text (W:83-110). There is nowhere to keep a change beside the published copy.
2. `contributor_submit` on an existing article **overwrites the editors' working version**: language, headline, standfirst, body, lead image, byline, `held_by`, `archived_at` (D:649-666, A:950-961). Unpublished changes that an editor has saved would be lost without a question. Slug, format, sections, coverage and topic are kept.
3. `contributor_save` on a text whose article is open sets `held_by='contributor'` (A:923-945), and `hand_back` does the same on return, decline and take back (D:379-405). The article then **closes for the editors**: they could not correct, take down or archive a public text while its writer worked on a change.
4. `editorial.is_open` is only `held_by='editors'` (D:97-104). Lists, translations and versions use it, or `is_listed` and `is_own`.
5. `editorial_waiting` is texts with state `waiting` joined to their article (D:698-736). `submitted_before` is a count over 1, so "Inskickad igen" would be shown for a change too. `editorial_past_submissions` takes the newest record (D:740-786).
6. Repeated requests are recognised by state and newest record (D:438), and every conflict is explained with the newest record (D:197-209).
7. The unique index `outgoing_mail_waiting_idx` allows one waiting e-mail for each text, and a newer one replaces it (A:93-94, 196).
8. In the tool: `ArticleEditPage.tsx:276` (`isWaiting`) hides translation (:346), corrections (:374) and archive (:1083). `PublishPanel` shows the decision buttons instead of the ordinary ones. The inbox and the Cypress stub have one entry for each text id.

EPIC-06 has a criterion that waits for this story (`:207`, US-0612): a contributor can edit only their own article, only within what US-0211 allows, and every other attempt is refused by the server.

### 4. What must keep working while a text is public and a change waits

| Area | How it works now | What a waiting change meets |
|---|---|---|
| Take-down | Copies the public version to the working version **and** the writer's copy, state draft, record and e-mail (A:439-542) | A change in either row is overwritten |
| Archive | Refused while the text is waiting (A:572-574), otherwise takes down first | An editor could not archive a public text while a change waits, if the same state is used |
| Delete | Administrators only, never while published or scheduled (L:1234-1309). `delete_text` removes the writer's copy and the records (A:659-673) | A new table must be added there, in `erase_person` and in `editorial_delete` |
| Translations | The language of a linked article is locked by a trigger that raises 22023; the link needs both articles `is_listed`; "Ändrad sedan dess" uses the working version | A writer who changes the language meets an unexpected error. By reading the code (not tried), this can already happen: `contributor_submit` writes the language (D:649) of a linked text that was taken down. Writing a change into the working version marks the translation before anything is public |
| Analyses | Never linked to a contributor's text | Nothing |
| Pictures: opening | `public_picture` serves only what the public version uses (P:267-281). `may_open_picture`: the writer always, an editor when a version uses it and editors hold the article (P:119, L:1224) | New pictures stay private until published, as today. An editor can see them only if the place where the change is kept is one that `may_open_picture` looks in |
| Pictures: cleaning | After 24 hours a file goes unless it is named in the writer's copy, the working version, the public row or a kept copy (P:287-340, A:974-987) | A change kept anywhere else would lose its pictures the next night |
| Pictures: limits | 50 for each text, 100 for each account and day, 5 MB, JPEG or WebP (P:87-112) | Count all files of the text, so a published text may already be near 50 |
| Pictures: foreign | At submission only the text's own files and addresses that the editors already put in the **working** version are allowed (P:400-441) | If the working version is not the public one, a picture that is public can be refused |
| Leaving | `text_fate` (L:111-136): accepted texts are left alone; a draft of a once public text goes back to the editors after 30 days with the public version; declined and never public goes after 12 months. `clean_text` writes state draft (L:612-681) | There is no fate for "public with a waiting, returned or declined change". A public text whose state leaves `accepted` is treated as taken down |
| Removing access | Hands back every waiting text (L:249-294) | For a public text it would close the article for the editors |
| Take back | Waiting to draft, `held_by` contributor | Same |
| Conflict | `p_revision` against the working version; the answer names the newest record | An editor can save or publish after the writer began. The writer's copy is refreshed by `update` with a new revision, so their next save becomes a conflict and the tool keeps what they wrote (`ConflictNotice`, `LeftOver`) |
| Lock order | Mail counter, slug lock, article with its public row, text, contributor, account and link, mail queue last | New functions must follow it |

**E-mails.** Seven kinds (A:61-63): `submitted` to Torgny's mailbox, and `returned`, `declined`, `published`, `time_set`, `time_changed`, `not_published` to the writer. Every new record queues one (A:176-226). `mail_next` (A:241-308, L:1323-1337) allows 20 in 24 hours in all, 10 of them `submitted`, and 3 `submitted` for each contributor; over the last limit the e-mail is given up and the text still arrives. It tries for about three days. Words are in `textMail.ts:40-133`, and for a change to a text that stays public they would mislead:

| Kind | Now | Why it misleads |
|---|---|---|
| `submitted` | Subject "En text väntar på beslut" | Does not say that it is a change to something public |
| `returned` | "Redaktionen har returnerat din text med en kommentar." | The text is still published |
| `declined` | "Redaktionen har avböjt din text." | Reads as if the published text were refused |
| `published` | "Din text är publicerad i Torgny." | It was already |
| `not_published` | "Din text är inte publicerad i Torgny. Den är ditt utkast igen." | Right only after a take-down |

### 5. What is promised in words

**Would become wrong**

| Place | Sentence |
|---|---|
| `docs/guide/guide.html:339`, and the PDF made from it | "Du kan inte ändra en publicerad text själv. Skriv till [Torgnys adress]. Gör det också om du vill att texten tas bort. Då bestämmer en redaktör." |
| `docs/guide/script.md:45`, film 4 and its voice `docs/guide/voice/4-5.mp3` | "När texten är publicerad kan du inte ändra den själv. Skriv till redaktionen om något behöver rättas." |
| `docs/guide/subtitles-en.md:45` | "Once the text is published, you cannot change it yourself. Write to the editors if something needs correcting." |
| `public/guide/film-4.sv.vtt:41-42`, `film-4.en.vtt:42-43` | The same two sentences |
| `texts.ts:998` and `:2220`, `write.askForChange` | "Vill du ändra något? Skriv till" / "Do you want to change something? Write to" |
| `texts.ts:1151` and `:2373`, `write.publicAgain` | "Texten är publicerad igen och kan inte ändras här." / "The text is published again and cannot be changed here." |
| `texts.ts:1017` and `:2239`, `submission.waits` | "Texten väntar på beslut. Läsarna ser den inte." / "The text is waiting for a decision. Readers do not see it." |

**Would be unclear for a change to a public text**

- `texts.ts:1031`, `decide.declineText`: "… Texten tas bort efter 12 månader." `:1141`, `decide.declineOncePublic`, is closer: "… Texten sparas, eftersom den har varit publicerad."
- `texts.ts:914`, `write.stateChanged`: "Texten är inte ett utkast längre, så det du skrev är inte sparat."
- `texts.ts:901`, `write.editorReads`: "En redaktör läser texten och kan ändra i den innan den publiceras."
- `texts.ts:1045`, `inbox.again`: "Inskickad igen". `:1126`, `takeDown.changes`: "Ändringar som inte är publicerade tas bort."
- Guidebook: `guide.html:296` "Texten publiceras inte. …", `:328` "Då är den godkänd, och du kan inte ändra den själv." (scheduled), and the e-mails at `:307-314`. Film 4's sentence on declined texts (`subtitles-en.md:41`).
- Terms, `contributorTerms.ts:64` and `:125`: "En text som redaktören tackar nej till tas bort 12 månader efter beslutet." `:72` and `:133`: "Texter som inte är publicerade tas bort 30 dagar efter att din tillgång har avslutats."
- Privacy policy, `privacyPolicy.ts:92` and its English twin: "Ändringar som du inte har skickat in tas bort 30 dagar efter att din tillgång har tagits bort." It agrees with changes to a public text, but says nothing of one that is waiting or declined.

The terms say that an editor decides what is published and may change it (`:32-33`, `:93-94`) and nothing of changes after publication, so none of their sentences becomes false. A change to the terms needs the product owner's approval, a new version in both languages and a row in `editorial.terms_versions` that says whether everybody must accept again (`contributorTerms.ts:4-9`). A change to the policy needs approval, a new version and date, and `PrivacyPage.test.tsx` (`privacyPolicy.ts:3-12`).

**What `src/guide/guide.test.ts` checks**

| Lines | Check | Would it stop this work? |
|---|---|---|
| 88-96 | Every label marked `data-t` is the tool's own text | Yes, if a label that the guide quotes changes |
| 36-60, 98-105 | Every number marked `data-n` is the limit in the code, read with patterns from named migration files | Only if those files change. A limit changed in a **new** migration is not noticed |
| 74-85, 107-117 | The e-mails shown have the real words, and are exactly the seven listed in the test | Yes, if the words of a shown e-mail change. A new kind is not noticed |
| 119-129 | Contents: page numbers and eleven chapters | Only if the chapters or pages change |
| 132-162 | Sizes of the PDF and lengths of the films against `guideFiles.ts` | Yes, when they are made again |

It does **not** read ordinary sentences, so the false ones above would stay. Remaking is described in `docs/guide/README.md`: pictures, PDF, voice at ElevenLabs (costs credits), `films.py`, subtitles and `guideFiles.ts`.

### 6. Parts that can be reused

| Part | Where | Use |
|---|---|---|
| The writer's form, notices and reading view | `WriteTextPage.tsx`; `WritingParts.tsx` (`TextToRead`, `TextState`, `ConflictNotice`, `LeftOver`, `CopyText`) | Writing and reading a change |
| `BodyField`, `ImageUpload` with its `store`, `ArticlePreview` with `writer` | `src/editorial/` | The same field, pictures and preview |
| Comparison of texts | `diffText`, `versions.ts:122`. The component `Comparison` is private in `VersionsDialog.tsx:77` | Showing what a change does |
| The editors' decision | `InboxPage`, `SubmissionPanel`, `DecisionDialog`, `Records` | Finding, deciding and commenting |
| Corrections | `CorrectionsSection`, `correctionsModel.ts` | Telling readers about a material change |
| Calls with typed answers | `contributorResource.ts`, `editorialCalls.ts` (`call`, `read`) | New calls follow the same pattern |
| Database helpers | `require_contributor`, `terms_missing`, `picture_problems`, `body_problems`, `newest_record`, `conflict`, `has_changes`, `release`, `published_copy`, `content_of`, `foreign_pictures`, `text_differs` | Checks and the publication itself |
| The e-mail queue | trigger on `review_records` to `queue_mail` | A new kind of record needs `queue_mail`, the kind check (A:61-63), `textMail.ts` and their tests |

**How tests are laid out**

- pgTAP: one file for each feature, one transaction that is rolled back, helpers in `pg_temp`. `after_the_decision.test.sql` (74 tests) tries each e-mail and the steps after a decision. Access tests are required for every new function.
- Integration: `contributorWriting.integration.test.ts` runs the resource layer against a real Supabase, with races repeated 20 times and a check that nothing is left when the last step fails.
- Cypress: `editorialStub.ts` keeps one text for each id and its records, and does not check access. `contributor-writing.cy.ts` and `contributor-decisions.cy.ts` go through both roles, with axe and widths in both languages.
- Vitest beside the code, with the resource mocked.
- Database tests run only in CI on a pull request.

### 7. Open decisions

Each has the options that the code makes natural.

1. **Which texts?** Only published ones, or scheduled ones too. Today both show the same "Skriv till" line.
2. **How many changes at once?** One for each text, as every other part assumes, or several.
3. **What may be changed?** The same fields as in a draft, or less. Language can be locked by a translation; format and section are only suggestions at the first submission; address, byline and origin stay whatever is chosen.
4. **Does the writer say what they changed and why?** No, an optional comment, or a required one. The records have no comment on `submitted` today.
5. **Who says whether a change is small or material?** The writer suggests, or the editor alone decides, as in US-0607.
6. **Does a material change require a public correction?** The editor is reminded, must write one before publishing, or is left to choose as today. And who writes the words.
7. **What do "return" and "decline" mean for a change?** The same two steps with other words, or one single "no". After a declined new text nothing more can be submitted; a published text may need to be open for another try.
8. **How long is a change that was not accepted kept?** 12 months as for declined texts, 30 days as after leaving, until the next change, or not at all.
9. **What happens to a waiting change when the text is taken down, archived, or the writer's access is removed?** It falls with a notice, becomes the writer's draft, or is kept for the editors.
10. **What if an editor has changed the text meanwhile?** The editor sees both and chooses, or the change must be made again from the newest text. And may editors go on correcting a public text while a change waits?
11. **May the editor alter the change before publishing it?** Yes, as with a new text, or only accept or refuse.
12. **Can an approved change be given a time?** Only at once, as `update` works today, or scheduled, which does not exist for a public article.
13. **What is the writer told?** E-mail, or only the tool, for an accepted, returned and declined change. And are they told when an editor changes their text on their own, which is silent today?
14. **Do changes count in the limits for e-mail?** In the same 3, 10 and 20 in 24 hours, or limits of their own.
15. **Can the writer see what differs,** and earlier versions, or only the newest text?
16. **Is withdrawal part of this?** It is still open in EPIC-02, and the guidebook sends such a wish by e-mail.
17. **Which words change now?** The tool must. The guidebook and film 4 can change in this work or right after it; the terms and the policy can stay, be made clearer without a new acceptance, or with one.

### Scan Coverage

- **Analyzed deeply**: `src/editorial/` `MyTextsPage.tsx`, `WriteTextPage.tsx`, `WritingParts.tsx`, `HeldTextPage.tsx`, `DeclinedTextPage.tsx`, `ContributorPages.tsx`, `InboxPage.tsx`, `SubmissionPanel.tsx`, `DecisionDialog.tsx`, `ArticleEditPage.tsx`, `PublishPanel.tsx`, `CorrectionsSection.tsx`, `VersionsDialog.tsx`, `ArchiveSection.tsx`, `PrivatePictures.tsx`, `BodyField.tsx`, `ImageUpload.tsx`, `ArticlePreview.tsx`, `Records.tsx`, `contributorModel.ts`, `correctionsModel.ts`, `versions.ts`, `paths.ts`, `unsaved.ts`; `src/resources/contributorResource.ts`, `editorialCalls.ts`; `src/domain/contributorTerms.ts`; `src/guide/guide.test.ts`; `docs/guide/script.md`, `README.md`, `subtitles-en.md`; `supabase/functions/_shared/textMail.ts`, `supabase/functions/mail/`, `supabase/functions/pictures/`; the twelve migrations in the snapshot.
- **Skimmed only**: `src/editorial/texts.ts`, `model.ts` and `ArticleListPage.tsx`, `src/resources/editorialResource.ts`, `src/domain/privacyPolicy.ts`, `docs/guide/guide.html` (searched, with the relevant parts read); the four pgTAP files, the integration test, `cypress/support/editorialStub.ts` and the two Cypress files (outlined); `20261224090000_commons_images.sql` and `20261219090000_perspective_drafts.sql` (the functions for saving and publishing); `src/components/guideFiles.ts`, `public/guide/` and `.github/workflows/monitor.yml` (what US-0214 added); EPIC-02, EPIC-06 and `docs/FEATURES.md`.
- **Left out**: everything else, above all the public pages, the receipt and review of analyses, drafts by AI, the contact form, and the hosted services.

### Packages Found

| Package | Languages / Framework | Responsibility | Manifest |
|---|---|---|---|
| `torgny` (one package) | TypeScript, React 19, Vite | Site, the tool, tests, scripts | `package.json` |
| Eight edge functions | TypeScript, Deno | `mail` and `pictures` matter here | `supabase/functions/*/deno.json` |
| Database | SQL, PL/pgSQL | The whole backend of the tool | `supabase/migrations/` |

### Build System

- **Detected tools**: npm, Vite, TypeScript, Supabase CLI and Netlify CLI in CI. Not re-read, and nothing changed since the last scan but `lighthouserc.json` and the monitor.
- **Key scripts / lifecycle hooks**: a merge to `main` runs every check and deploys database, functions and site, in that order.
- **Packaging / deployment artifacts**: one site bundle, a link preview bundle, eight functions. A release must work with the previous version of the next step.

### APIs Discovered

| API surface | Type | Location | Consumers / Notes |
|---|---|---|---|
| `contributor_save`, `contributor_submit`, `contributor_take_back`, `contributor_delete`, `contributor_opened`, `contributor_picture_room`, `contributor_texts`, `contributor_text` | Database functions | W, E, D, P, A | `contributorResource.ts` |
| `editorial_waiting`, `editorial_past_submissions`, `editorial_records`, `editorial_return`, `editorial_decline`, `editorial_declined_text` | Database functions | D, L | The inbox and the article page |
| `editorial_save`, `editorial_publish`, `editorial_unpublish`, `editorial_archive`, `editorial_discard`, `editorial_versions` | Database functions | C, D, A, W | `editorialResource.ts` |
| `mail_next`, `mail_result`, `mail_waiting` | Database functions for the service role | A, L | The function `mail` |
| `public_picture`, `pictures_to_delete`, `pictures_deleted` | Database functions for the service role | P, A | The function `pictures` |
| `article_dates`, `article_corrections` | Public database functions | `20261229090000`, `20261228090000` | The function `articles` |

### Frameworks & Libraries

| Name | Version | Purpose | Evidence |
|---|---|---|---|
| React, react-router-dom, supabase-js | See `technology-stack.md` | Nothing new since the last scan | `package.json` (not re-read) |
| None for comparing texts | | The project's own `diffText` | `src/editorial/versions.ts:122` |

### Test Coverage

| Area | Test files / patterns | Coverage observations |
|---|---|---|
| Writing and decisions | `contributor_decisions.test.sql`, `after_the_decision.test.sql`, the integration test, two Cypress files | Good for one submission. None tries a public text with something waiting, since it cannot occur |
| Versions, corrections | `article_versions.test.sql`, `article_corrections.test.sql` | A correction leaves the public row as it is |
| The writer's e-mails | `textMail.test.ts`, `guide.test.ts` | Words only |
| Silent refresh of the writer's copy | Not looked for in every test | That nothing tells the writer follows from D:1001-1006 |

### Code Quality Indicators

- Strict types and lint in CI; the same answer types everywhere (`ok`, `conflict`, `state_changed`, `not_found`); comments give the reason.
- Access is checked in the database at every call, and by triggers under the functions.

### Technical Debt Signals

- The text of `contributor_save`, `contributor_submit`, `editorial_publish` and `mail_next` is spread over two to four migrations and stands whole nowhere.
- `held_by` carries two meanings at once: who may edit, and whether the editors see the article in lists.
- Numbers for limits stand in SQL, in `texts.ts` and in the guidebook; the guide's test reads them from fixed migration files.
- The writer's copy changes without notice when an editor publishes changes.

## Handoff Summary

- **Intent-relevant finding**: For readers, the publishing side needs nothing new. An approved change can go out with today's `update`, which keeps address, byline, origin and publication date, leaves a full copy and moves "Uppdaterad". It makes no record of a decision and sends no e-mail, so that part is missing. So is a place for the writer's change beside the published text. Today's states, `held_by` and the overwriting at submission all assume that the writer holds a text that is not public.
- **Risks / follow-up**:
  - Reusing `waiting`, `returned` and `draft` for a public text, as they are, would close the article for the editors, overwrite their saved changes, block archiving, and make the night job treat the text as taken down.
  - Wherever a change is kept, cleaning and opening of pictures, deletion, leaving and erasing a person must know of it.
  - Readers must go on getting the public version only; that is safe as long as nothing but `editorial.release` writes it.
  - Five of the e-mail texts mislead for a change. The guidebook and film 4 say that it cannot be done, and no test will tell.
  - Migrations must add first: the tool that is already open in a browser refuses an unknown state (`model.ts`, `contributorModel.ts`).
  - The product questions in section 7 should be answered before design. Numbers 2, 7, 9 and 10 decide the shape of the data.
