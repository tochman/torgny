# Units of Work: contributors write for Torgny (US-0201)

The six parts that the work is divided into, called units. They build on `components.md`, `decisions.md`, `requirements.md`, `stories.md`, `mockups.md` and `interaction-spec.md`. You approved the division on 2026-12-30. What each needs is in `unit-of-work-dependency.md`, and the stories are in `unit-of-work-story-map.md`.

**How it is divided.** By what a person can do when a unit is done, not by layer. Each unit therefore has its own database changes, server functions, pages and tests. A component from `components.md` often gets its first version in one unit and more in later ones.

**How it goes live.** All units are gathered on one branch and reach the site in one pull request and one deploy. None is released by itself.

| Unit ID | Directory | Unit | Size | Deployment |
|---|---|---|---|---|
| U1 | u1-first-slice | First slice | XL | Shared: part of the same site, database and server functions |
| U2 | u2-getting-in | Getting in | M | Shared: part of the same site, database and server functions |
| U3 | u3-decisions | Decisions | XL | Shared: part of the same site, database and server functions |
| U4 | u4-writing-and-pictures | Writing and pictures | L | Shared: part of the same site, database and server functions |
| U5 | u5-after-the-decision | After the decision | L | Shared: part of the same site, database and server functions |
| U6 | u6-leaving-and-personal-data | Leaving and personal data | L | Shared: part of the same site, database and server functions |

**Kind.** Every unit has both pages and server code, so none of the kinds `service`, `ui`, `spec`, `packaging` and `library` fits. They are left without a kind and get every design document in Construction.

**Size.** M is about a week of work for a person, L one to two weeks, and XL more than two. The sizes are estimates for comparing the units with each other.

## U1: First slice

The smallest version that runs the whole way: an editor invites a person, who chooses a password, signs in, saves a draft and submits it. An editor sees it under "Inkommet".

**It builds**

- The contributor, the invitation with its code, sending it again, and the answer to "who is this, and what may they do now" that every later part asks
- Sending an e-mail with a code directly, with a limit per day, and remembering whether it was sent (R-09)
- The contributor's text with its states, saving, conflicts, and submitting once
- The editors' copy at submission, marked as a contributor's and closed to today's functions for editors. It is not in the list of articles
- Fields, conflict message and warning for unsaved text, separated from the editor tool so that both sides can use them
- The choice of pages after sign-in, so that contributors and editors never see each other's

**Pages, controls and e-mails**

- Password page: choosing a password, and a link that does not work
- Sign-in, the covering sign-in dialog, and the menus for contributors and editors with the number that waits
- Mina texter: headline, state and the way in to a text, and the empty list
- Skriv: language, suggested format and section, headline, introduction, text, saving, submitting, and what is missing
- A text that waits, to read
- Inkommet: the list of what waits, and one submitted text to read
- Skribenter: the list with access, "Bjud in", "Skicka igen" and "Försök igen", and the answers for an address that is already known
- E-mail: invited

**Not here:** Terms, profiles, pictures and decisions. Until U2 is built, choosing a password makes the person active. An address that already has an account is refused when the code is used, and its password is never changed. U2 builds the right way in for such a person.

**Components:** ContributorAccess, ContributorTexts, EditorialArticles, MailDelivery, WritingParts, ContributorWorkspace, EditorialWorkspace, ToolEntrance.

**Notes**

- Begin by trying in CI that an account can be made and used with open sign-up closed, as on the live project. ADR-003 depends on it. If it does not work, stop and choose again before the rest is built.
- The check that a code never changes the password of an existing account is made when the code is used, not only when the invitation is sent (R-02).
- The page for a waiting text can be read by editors, but has no buttons for changing or deciding yet.

## U2: Getting in

Everything about getting in that the first slice left out: the terms, a forgotten password, and people who already have an account.

**It builds**

- Versions of the terms and who has accepted what, and refusing to save until the newest important version is accepted
- From now on a person is invited until the terms are accepted
- Invitations for people who already have an account, who sign in with the password they have
- Links for a forgotten password, for editors and contributors who have access right now and nobody else (R-02)
- The terms in Swedish and English, as a proposal for the lawyer

**Pages, controls and e-mails**

- The public page with the terms, `/skribentvillkor`
- The terms at first sign-in, and the covering dialog when a new version comes while somebody writes
- Password page: asking for a link
- "Skicka igen" for a person who has a password but has not accepted the terms
- The links to the terms at the foot of the contributor's pages
- E-mails: invited with an account, new password

**Not here:** The privacy policy (U6). Whether the texts are approved by the lawyer and the product owner is settled before the release, not in this part.

**Components:** ContributorAccess, ToolEntrance, TermsAndPolicy, MailDelivery, PublicSite, EditorialWorkspace.

**Notes**

- Asking for a password gives the same answer, and takes about the same time, for every address.
- People who are active when this part is built must accept the terms the next time they sign in.

## U3: Decisions

An editor makes a submitted text ready and publishes, returns or declines it. The contributor can take it back.

**It builds**

- The table of who holds the text: copying and closing at return, take-back, decline and acceptance
- Steps that lock the article first and then the text, so that the first of two people counts
- Publishing and setting a time with today's functions, which tell the contributor's text in the same step
- The record of decisions with comments, and that a text has been accepted. "Published" and "once public" are worked out from the time of publication (R-07)
- Profiles that are not visible yet. The time follows the earliest text of that contributor that is public or has a time (R-03)
- Connecting a profile to a contributor, which also gives their articles the byline (R-04)
- The contributor's name and the label cannot be changed on their articles

**Pages, controls and e-mails**

- A submitted text: every field, "Spara", "Publicera nu", "Välj tid", "Returnera", "Avböj", earlier decisions, and the dialogs for returning and declining
- "Någon hann före" for editors and for contributors
- Inkommet: "Inte längre här", "Visa besluten", and the labels "Inskickad igen" and "Profil saknas"
- Skriv: a returned text with the comment first, and the message that an editor has changed the text
- A waiting text: "Ta tillbaka". A declined text, to read
- Bjud in: writing a new profile or choosing one that is free. "Ändra profil", with different words before and after the profile is public
- Public pages: hidden profiles are nowhere, and a contributor's article has name, profile and label everywhere it is listed

**Not here:** E-mails about decisions, and what happens when a public text is taken down or a time is cancelled (U5).

**Components:** ContributorTexts, EditorialArticles, ContributorProfiles, EditorialWorkspace, ContributorWorkspace, PublicSite.

**Notes**

- A profile that is not visible cannot be chosen for an article that does not come from its contributor (R-03).
- The rule for reading `public.contributors` changes, so every public page with a profile is tested again.
- Until U5 is built, the buttons for taking down, cancelling a time and archiving a contributor's text are refused with a message. Nothing is released before U5, so no reader or contributor meets this.

## U4: Writing and pictures

The contributor's side is made complete: pictures, a full list, a preview and deleting.

**It builds**

- Receiving and storing pictures in a place that is not open, and deciding who may open one each time somebody asks
- Requiring a description of every picture at submission
- Pictures in submitted texts for editors, and in public texts for readers, also in lists and link previews
- Deleting a draft or a returned text that has never been public, together with the editors' copy and the pictures (R-01)
- Deleting pictures that nothing uses any more, every night

**Pages, controls and e-mails**

- Skriv: the main picture, pictures in the text, description and who took it, and refused files
- Förhandsgranska
- Radera, with its question, and the words in its place for a text that has once been public
- Mina texter: language, date, what happened last, all six states, "Raderas [datum]" and "Publiceras [tid]"
- A scheduled or published text to read, with the way to the site and the address to Torgny
- Pictures in a submitted text and on the public pages

**Not here:** The message about a text that was taken down (U5).

**Components:** ContributorPictures, ContributorTexts, EditorialArticles, WritingParts, ContributorWorkspace, EditorialWorkspace, PublicSite.

**Notes**

- A picture opens and closes with the version of the article that is public right now. That is also what closes the pictures when a text is taken down.
- Public pages must stay within 2.5 seconds for loading and 0.1 for layout shift with these pictures.
- Deletion takes the text first, then the article, then the pictures.

## U5: After the decision

What follows a decision: e-mails, and a text that is taken down and goes back to its writer.

**It builds**

- A queue for e-mails about texts, filled in the same step as the decision, with new attempts every hour for three days
- The name of the contributor in the e-mail to the mailbox, removed from the queue when it has been sent (R-08)
- Taking down, archiving or cancelling a time makes the text the contributor's draft again, and an editor can publish it again until the contributor has saved a change
- The contributor's first save takes an archived article out of the archive (R-05)
- The profile's time is worked out again when a time is cancelled (R-03)
- When an administrator deletes an article permanently, the contributor's text goes too
- An alert when an e-mail has waited for more than two hours

**Pages, controls and e-mails**

- The editors' page for a text that was taken down, before and after the contributor has saved a change
- The list of articles: the labels "Hos skribenten, inte ändrad", "Skribenten arbetar med texten", "Returnerad" and "Avböjd"
- The questions when taking down, archiving and removing a time
- Mina texter: the message about a text that was taken down, and "Avpublicerad [tid]"
- E-mails: submitted, returned, declined, published, time set or changed, time cancelled or taken down

**Not here:** Deleting a contributor's formerly public text without archiving it first (U6), and everything that happens when access is removed (U6).

**Components:** MailDelivery, ContributorTexts, EditorialArticles, ContributorProfiles, EditorialWorkspace, ContributorWorkspace, OperationsMonitor.

**Notes**

- The limit per day must leave room for the contact form and Fulcrum.
- The rule for a contributor without access (AC5.4.5) is written here and tested with prepared data. U6 builds the button that removes access.

## U6: Leaving and personal data

A person's access can be ended and given back, old data disappears by itself, and the privacy policy says so.

**It builds**

- Removing and giving back access. The texts are told in the same step, and a submission at the same moment cannot slip through (R-06)
- Nightly deletion in a fixed order: text, the editors' copy, pictures, profile, account (R-01)
- A record without name and address remains for the published texts and the accepted terms (R-09)
- Deleting the account only when it was made for Torgny and nobody else uses it
- An administrator can delete a formerly public text in every state except published and scheduled, without archiving it first
- An alert when a deletion is more than a day late
- The new privacy policy, and written steps for requests about personal data

**Pages, controls and e-mails**

- Skribenter: "Aktiv", "Inbjuden" and "Borttagen" with dates, "Ta bort tillgång" and "Ge tillbaka tillgång" with their questions
- Bjud in: the answer for an address that belongs to somebody who was removed
- "Kontot har inte tillgång" while somebody is working
- "Radera permanent" on the pages for contributors' texts, and the date when a text becomes the editors'
- The public privacy policy in Swedish and English
- `supabase/README.md`: the steps for a request

**Not here:** The lawyer's and the product owner's approval, which people give before the release.

**Components:** ContributorAccess, ContributorTexts, EditorialArticles, ContributorPictures, ContributorProfiles, EditorialWorkspace, ToolEntrance, TermsAndPolicy, PublicSite, OperationsMonitor.

**Notes**

- The question before removing access also says that changes which have not been submitted are deleted (R-14 from the mockups).
- How to see that Fulcrum uses an account must be known first. If there is doubt, the account is kept.
- The times are tested against the words in the policy.

## What Applies to Every Unit

- Access tests for every new database function: a visitor, a person without the right, and a person whose right has been removed. A Fulcrum user without access is tested too (NFR1, NFR3).
- Every new page exists in Swedish and English, passes the automatic accessibility check, works with only the keyboard and has no sideways scrolling from 320 px (NFR5, NFR6).
- Logs contain no texts, comments, names, addresses or codes (NFR4). Public pages load none of the new code (NFR8).
- Database changes only add. They are safe with the version of the site that is live today, since the database is deployed before the site.
- Database tests run in CI on the draft pull request, because there is no Docker on the machine where the work is done.

## Where the Accepted Findings Are Settled

You approved Domain Design with nine findings open. Each is settled in the design of the unit that builds it.

| Finding | About | Unit |
|---|---|---|
| R-01 | The editors' copy is deleted too | U4 when a contributor deletes, U6 when it happens by age |
| R-02 | Whose password a code may change | U1 for invitations, U2 for forgotten passwords |
| R-03 | From when a profile is visible, with several texts | U3, and U5 when a time is cancelled |
| R-04 | A text submitted before there is a profile | U3 |
| R-05 | A text that was archived | U5 |
| R-06 | The texts are told when access is removed | U6 |
| R-07 | "Accepted" and "once public" | U3 |
| R-08 | The name in the e-mail to the mailbox | U5 |
| R-09 | An invitation that was not sent, and what remains after 12 months | U1 and U6 |

## Alternatives Rejected

- **By layer** (database, server, pages): nothing could be tried from start to end until the last unit, and it goes against the thin slice you chose.
- **By kind of user** (contributor, editor, reader): a submitted text is nothing without both sides, so each unit would wait for the others.
- **One unit for each story:** 26 rounds of design and approval for parts that change the same few functions.

## Assumptions & Open Questions

- [assumption] Taking down a contributor's text can be refused between U3 and U5, because nothing is released before all units are ready.
- The sender for e-mails (U1) and how to see that Fulcrum uses an account (U6) are settled in `contract-summary.md`.
