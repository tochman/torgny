# Requirements: contributors write for Torgny (US-0201)

## Intent analysis

A person whom Torgny has invited shall be able to write a text in Torgny's own tool and submit it, instead of sending it by e-mail. An editor decides what is published. Readers can trust that nothing from a contributor is public before an editor has approved it, and they see who wrote it.

The work has succeeded when an invited test person has gone all the way on the live site without help from an administrator: got the invitation, chosen a password, accepted the terms, written a text with a picture, submitted it, had it returned, submitted it again and seen it published.

**Sources**

- US-0201 and its decisions of 2026-12-30, with parts of US-0202, US-0210, US-0401 and US-0601, in `docs/epics/`
- The answers Q1 to Q10 in `requirements-analysis-questions.md`, and the later answers in `user-stories-questions.md`, which decide FR7.6, FR8.4, FR11.3 and FR11.5, and in `refined-mockups-questions.md`, which decide parts of FR8.4 and FR9.1, and in `domain-design-questions.md`, which decide parts of FR1.2, FR1.8, FR2.2, FR11.5 and FR11.7
- The code documents `business-overview.md`, `architecture.md`, `code-structure.md` and `code-quality-assessment.md`
- The working practices in `team-practices.md`

A source in brackets shows where a requirement comes from. "(corner)" marks a rule for an unusual case that I have added so that it is not left open. You can change any of them.

**Words used here**

| Word | Meaning |
|---|---|
| Contributor | An invited person who writes for Torgny and is not an editor |
| Editor | A person with access to the editor tool, as today |
| Draft | A text that only the contributor can see |
| Waiting | Submitted, and not yet decided by an editor |
| Returned | Sent back by an editor with a comment, to be changed and submitted again |
| Declined | An editor has said no. This is final for that text |
| Accepted | An editor has published the text or set a time for it |

## Functional requirements

### FR1: Invitation and access

- **FR1.1** Every editor can invite a contributor by giving a name, an e-mail address and the language for messages, Swedish or English. A contributor cannot invite anybody, and nobody can register without an invitation. (Q1, US-0201)
- **FR1.2** The person gets an e-mail in the chosen language that says what Torgny is inviting them to, how long the link is valid, and what to do if they did not expect it. The link is valid for 7 days and leads to a page where they choose a password. (Q2, Q1 in `domain-design-questions.md`)
- **FR1.3** A link that is used, expired or wrong leads to a page that says so and how to get a new one. An editor can send a new invitation, and the earlier link then stops working. (Q2, US-0401)
- **FR1.4** Editors see all contributors with their state (invited, active or access removed) and the date when it last changed. A person is invited until they have accepted the terms for the first time. (Q1)
- **FR1.5** Inviting an address that is already invited or active creates no second contributor. The tool says which contributor has it. (corner)
- **FR1.6** If the address already has an account in the shared Supabase project, for example in Fulcrum, the person gets access with that account and its present password. Nothing in the account is changed. (corner)
- **FR1.7** An editor's own address cannot be invited as a contributor. Editors write in the editor tool, as today. (corner)
- **FR1.8** Every editor can remove a contributor's access, after a question that says what happens to the person's texts (FR11.3, FR11.4). The next thing the person tries to do is refused, also if they are signed in. Every editor can give the access back. This also applies to a person who is invited but has not accepted the terms: the link stops working at once, and giving the access back sends a new invitation. The profile of such a person becomes free, and can be chosen for another invitation. (Q1; Q4 in `domain-design-questions.md`; gate for Refined Mockups, 2026-12-30)

### FR2: Signing in

- **FR2.1** A contributor signs in with e-mail address and password, and can sign out. They come to their own texts and never see the editor tool. An editor comes to the editor tool, as today. (US-0401)
- **FR2.2** A contributor or an editor who has forgotten the password can ask for an e-mail with a link and choose a new one, without an administrator. The link is valid for one hour. (Q2, Q1 in `domain-design-questions.md`)
- **FR2.3** The page gives the same answer whether or not the address has an account. (US-0401)
- **FR2.4** If the sign-in ends while a contributor is writing, they are asked to sign in again, and what they have written but not saved is still there. (corner)

### FR3: Terms for contributors

- **FR3.1** At the first sign-in the terms are shown, and the contributor must accept them before they can write. Someone who does not accept can sign out, and nothing else happens. (Q10)
- **FR3.2** The version that was accepted, and when, is saved. (Q10)
- **FR3.3** When Torgny marks a new version as an important change, each contributor must accept it before they can continue. Smaller changes do not ask. (Q10)
- **FR3.4** The terms are a public page in Swedish and English with a version and a date, so that a person can read them before accepting an invitation. (Q10)
- **FR3.5** The terms say at least the following. (US-0201, Q3, Q5, Q8, Q9)
  - An editor decides what is published, and may change anything in a text, its headline and its pictures without asking first.
  - The text is published under the contributor's real name.
  - The contributor has written the text and has the right to use the pictures.
  - What Torgny may do with the text and pictures, and that Torgny does not pay for texts today.
  - What happens to texts and the profile when the contributor stops writing.
  - How long unpublished texts are kept.

### FR4: Writing

- **FR4.1** A contributor can write any number of texts. Each has a language, headline, introduction, text and pictures, and may have a suggested format and section. (Q3, US-0202)
- **FR4.2** The contributor chooses Swedish or English for each text. Changing the language of the tool does not change it. No translation is needed. (US-0202)
- **FR4.3** The formats to choose from are analysis, column, explainer and interview. The sections are the same as on the site. The editor can change both. (Q3)
- **FR4.4** A draft can be saved unfinished. If a save fails, the contributor is told, the text stays on the page, and the last saved version is unchanged. (US-0210)
- **FR4.5** Leaving the page with unsaved text gives a warning. (US-0210)
- **FR4.6** If the same text has been changed in another tab or on another device, the save does not overwrite it. The contributor is told and can choose. (corner)
- **FR4.7** The preview shows the text as readers will see it, with byline, language and the label for contributor texts. (US-0201, US-0202)
- **FR4.8** The contributor sees a list of their own texts with their state: draft, waiting, returned, declined, scheduled or published. The one that changed last is first. An empty list says how to begin. (US-0210, US-0601)
- **FR4.9** The contributor can delete a draft or a returned text, after a question. A text that has once been public is an exception (FR11.7). (US-0210)
- **FR4.10** A contributor can see and change only their own texts. Editors see a text first when it is submitted, not while it is a draft. (US-0210)

### FR5: Pictures

- **FR5.1** A contributor can upload their own pictures, both as the main picture and in the text. The rules are the same as in the editor tool today: JPEG, PNG or WebP of at most 10 MB, and hidden information such as position is removed before the picture is sent. (Q3)
- **FR5.2** Each picture needs a description for people who cannot see it. The contributor can state who took it. (Q3)
- **FR5.3** A picture in a text that is not published can be opened only by the contributor and, from when the text is submitted, by editors. Knowing its address is not enough. It becomes public together with the text. (Q3)
- **FR5.4** A picture that an editor removes before publication never becomes public. (corner)
- **FR5.5** When an unpublished text is deleted, its pictures are deleted too. (Q8)

### FR6: Submitting

- **FR6.1** A text can be submitted when it has a language, headline, introduction and text, and every picture has a description. Otherwise the tool says what is missing, at the right field. (US-0201, US-0202)
- **FR6.2** While a text waits, the contributor can read it but not change it. They can take it back until an editor has decided. It is then a draft again. (Q4)
- **FR6.3** If the contributor takes a text back at the same time as an editor decides, only the first of the two counts. The other person is told what happened. (Q4, corner)
- **FR6.4** Pressing the button twice, or again after a lost connection, submits the text once. (corner)

### FR7: The editor's decision

- **FR7.1** Editors see the texts that wait, with the oldest first, and how many there are. For each they see the contributor, language, headline and when it was submitted. (US-0601)
- **FR7.2** An editor can change anything in a text that waits before publishing it, as with any other article. The contributor is not asked. (Q5)
- **FR7.3** An editor can publish the text now or at a set time. The checks that apply to every article today apply here too. (US-0201, US-0603)
- **FR7.4** The published text always shows the contributor's name and the label for contributor texts. The tool does not let an editor present it as Torgny's own editorial text. (US-0201)
- **FR7.5** An editor can return a text with a comment, or decline it with a comment. The comment is required, and the contributor can read it. (US-0201, US-0601)
- **FR7.6** A returned text comes back with the comment and with the changes that an editor has saved in it. The same applies when the contributor takes a text back. The contributor is told that an editor has changed the text. (Q3 in `user-stories-questions.md`)
- **FR7.7** A declined text cannot be changed or submitted again. The contributor can read it and the comment until it is deleted. (US-0601)
- **FR7.8** If two editors decide about the same text, only the first decision counts, and the second editor is told. (US-0601)
- **FR7.9** Each submission and decision is recorded with who, when and what. (US-0601)
- **FR7.10** The contributor sees the text as it was published, but not a comparison with what they submitted. (Q5)

### FR8: After publication

- **FR8.1** A published text has an address that does not change, and is listed on the contributor's profile, as other articles are today. (US-0201)
- **FR8.2** The contributor cannot change a published or scheduled text. The tool says that changes go through an editor and shows the address to write to. (US-0201)
- **FR8.3** Changes made by an editor afterwards follow the same rules as for other articles, with corrections and dates. (US-0607)
- **FR8.4** If an editor takes down a published text or cancels a set time, the text becomes the contributor's draft again, as it was last accepted. The contributor can change it and submit it. If it is published again, it keeps its address. An editor can publish it again as it was until the contributor has saved a change. After that it must be submitted again. (Q1 in `user-stories-questions.md`, Q4 in `refined-mockups-questions.md`)

### FR9: E-mail

- **FR9.1** The contributor gets an e-mail in their own language when a text is returned, declined or accepted. If a time is set, the e-mail says when the text will be public. The contributor also gets an e-mail when an editor takes down a published text, or changes or cancels a set time. (Q6, Q3 in `refined-mockups-questions.md`)
- **FR9.2** Torgny's mailbox gets an e-mail in Swedish when a text is submitted. (Q6)
- **FR9.3** The e-mails contain the headline, what has happened and a link to the tool. They do not contain the text or the editor's comment. (corner)
- **FR9.4** The decision or submission counts even if the e-mail cannot be sent. New attempts are made in the same way as for the contact form: every hour for three days. The check that runs twice a day raises an alert when an e-mail has waited for more than two hours. (Q6, US-1013)

### FR10: The public profile

- **FR10.1** An editor writes the profile. A new contributor can also be connected to a profile that already exists. (Q7)
- **FR10.2** A new profile is not visible to the public, on any page, in the search or in shared links, until the contributor's first text is public. Profiles that exist today stay visible. (Q7)
- **FR10.3** A contributor's text cannot be accepted until there is a finished profile. (Q7, corner)
- **FR10.4** The contributor's e-mail address and account are never visible to the public. (US-0205)

### FR11: How long things are kept

- **FR11.1** A declined text is deleted automatically 12 months after the decision, with its pictures and comments. A text that has once been public is an exception (FR11.7). (Q8)
- **FR11.2** Drafts and returned texts are kept for as long as the contributor has access. (Q8)
- **FR11.3** When access is removed, texts that wait are taken back at once. All the person's unpublished texts are deleted 30 days later, unless the access has been given back. Accepted texts are never part of this: those with a set time are published as planned, and one that is taken down after the access was removed stays with the editors. A text that has once been public stays with the editors too (FR11.7), as it was last public or accepted. Changes in it that were not submitted are deleted after the same 30 days. (Q9, corner)
- **FR11.4** Published texts stay, with the name and the profile. An editor decides about a request to remove one. (Q9)
- **FR11.5** The e-mail address and the record of submissions and decisions are deleted 12 months after access was removed. Access can be given back until then. An invitation that is never used, or whose terms are never accepted, is deleted 12 months after it was last sent. What is kept after that is the profile, the published texts, and which terms the person accepted and when. The sign-in account and a profile that never became public are deleted at the same time. The account is kept if it is used in Fulcrum or belongs to an editor. (Q9, Q10, Q2 in `user-stories-questions.md`, Q2 in `domain-design-questions.md`)
- **FR11.6** `supabase/README.md` says how an administrator finds, exports and deletes what is stored about one contributor, and how to handle an account that Fulcrum also uses. (US-1005)
- **FR11.7** A text that has once been public is deleted only by an administrator, as other articles are today. This applies whatever its state is now: draft, waiting, returned or declined, and also after its writer has lost access. A text that is published or has a time set must be taken down first. Otherwise the administrator does not have to archive it, and is not shown writing that has not been submitted. (gate for Refined Mockups, 2026-12-30)

### FR12: The privacy policy

- **FR12.1** A new version in Swedish and English is published together with the tool. It covers accounts and sign-in, what is stored in the browser, drafts, submitted, returned and declined texts, comments, pictures, e-mails, how long each is kept, that a text which has once been public is not deleted automatically, and which providers receive them. (US-1002)
- **FR12.2** The new version no longer says that a presentation is voluntary, because the profile requires one. (`business-overview.md`)

## Non-functional requirements

- **NFR1 Access:** The database decides who may read and do what, not only the pages. A visitor, a contributor who tries to reach another person's text, a person whose access is removed and a Fulcrum user without access are all refused. Every new database function has a test for each case that applies to it.
- **NFR2 Not public by mistake:** Text, pictures and new profiles that are not published appear in no public page, search, list, link preview or public answer from the server. An automatic test checks each of these.
- **NFR3 Fulcrum:** Sign-in, accounts and e-mails in Fulcrum work as before. Any shared Supabase setting that must change is listed with its effect on Fulcrum and approved by the product owner before it is changed.
- **NFR4 Private information:** Logs contain no texts, comments, names, addresses, passwords or links for signing in. The pages for contributors are not shown in search engines and do not pass on their address to other sites.
- **NFR5 Accessibility:** Every new page passes the same automatic accessibility check as today, can be used with only the keyboard, and has no sideways scrolling from 320 px, in both languages. Errors and results are announced to screen readers.
- **NFR6 Languages:** Every text in the tool, the terms and the e-mails to contributors exists in Swedish and English.
- **NFR7 Waiting times:** Every action gets an answer within 15 seconds, or the person is told that it did not work and keeps what they wrote.
- **NFR8 Readers are not affected:** The public pages load none of the code for contributors, and stay within today's limits of 2.5 seconds for loading and 0.1 for layout shift.
- **NFR9 The e-mail limit:** E-mails for invitations, passwords and texts are limited so that nobody can use up the daily number that Torgny shares with Fulcrum and the contact form. The limit is set in the NFR stage, when the real settings are known.

## Constraints

- Everything reaches the site through one pull request and one deploy. A thin slice is built first: an invited person signs in, saves a draft and submits it, and an editor sees it. (`team-practices.md`)
- It goes live only when the product owner has approved the terms and the new privacy policy. A lawyer checks both after the release, in late January 2027. (US-0201. Changed by the product owner on 2026-12-31: before, the lawyer came first.)
- After the deploy, one invited test person tries everything. Real contributors are invited only after that.
- Supabase is shared with Fulcrum: one set of accounts, sign-in settings, e-mail templates and e-mail limits.
- Database tests run only in CI, on a pull request. There is no test site.
- An editor tool that is already open must keep working during the deploy.
- The repository is public, so tests contain no real names, addresses or texts.

## Assumptions

- **The settings in the live Supabase project are unknown.** The link in today's code cannot sign anybody in from an e-mail, and nobody has checked which sender, templates and addresses the project allows. Somebody with access must look before the invitation is designed.
- `RESEND_API_KEY` works for these e-mails too, since the contact form uses it.
- "Text, format, section and their own pictures" does not include the search in Wikimedia Commons or the AI help with pictures. Those remain for editors.
- The four formats in FR4.3 suit contributors. The others are Torgny's own, such as editorials and the daily briefing, or need several texts.
- A comment is required for a declined text too, as it is for a rejected analysis today.
- Editors are few and trust each other, so any editor can decide about any text, and no text is assigned to a certain editor.
- Deleted texts may remain in Supabase's own backups for a short time, as other data does.

## Out of scope

- Open registration, and accounts for readers (the rest of US-0401)
- Direct publication by contributors
- Suggesting changes to a published text in the tool (US-0211)
- A contributor editing their own profile (US-0212), and pseudonyms (US-0404)
- Translations by the contributor (US-0203, US-0204), statistics (US-0208) and series (US-0209)
- Several authors for one text, and handing over a text to somebody else
- Automatic saving while writing, a history of drafts, and a conversation between contributor and editor beyond the comment
- Changes to the invitation at `/skribenter`, which still leads to an e-mail

## Open questions

| Question | Who | Needed before |
|---|---|---|
| Is it enough that the terms say that an editor may change anything (Q5), or does the author keep a right to object to changes made under their name? | The lawyer | Go-live |
| What may Torgny do with a text and its pictures, and for how long? | The lawyer and the product owner | Go-live |
| Which language version of the terms applies if they differ? | The lawyer | Go-live |
| Must contributors be at least 18? | The lawyer and the product owner | Go-live |
| Is the version that the contributor submitted kept after publication, and for how long? | Functional design, then the privacy policy | The policy is written |
