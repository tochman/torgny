# User stories: contributors write for Torgny (US-0201)

The stories build on `requirements.md`, `business-overview.md`, `component-inventory.md` and `team-practices.md`. The people are described in `personas.md`.

**Numbers.** US1.1 and so on are used only in this piece of work. Each story says which story in `docs/epics/` it belongs to.

**Priority.** You have said that nothing may wait, so every story is a Must have. The order of building is decided in Delivery Planning. The first slice is marked ◆: an invited person signs in, saves a draft and submits it, and an editor sees it.

**Size.** S is about a day of work for a person, M two to three, L four to five. The sizes are estimates for comparing the stories with each other.

| Story | What | For | Size | Needs |
|---|---|---|---|---|
| US1.1 ◆ | Invite a contributor | Editor | M | |
| US1.2 ◆ | Accept the invitation and choose a password | Contributor | M | US1.1 |
| US1.3 | Get in with an account I already have | Contributor | S | US1.1 |
| US1.4 ◆ | Sign in and out | Contributor | M | US1.2 |
| US1.5 | Choose a new password when I have forgotten it | Contributor, editor | S | US1.4 |
| US1.6 | Read and accept the terms | Contributor | M | US1.4 |
| US2.1 ◆ | Write and save a draft | Contributor | L | US1.4 |
| US2.2 | See my texts and where they stand | Contributor | S | US2.1 |
| US2.3 | Add my own pictures | Contributor | L | US2.1 |
| US2.4 | See the text as readers will see it | Contributor | S | US2.1 |
| US2.5 | Delete a draft | Contributor | S | US2.1 |
| US3.1 ◆ | Submit a text | Contributor | M | US2.1 |
| US3.2 | Take back a text that waits | Contributor | S | US3.1 |
| US4.1 ◆ | See what waits for a decision | Editor | M | US3.1 |
| US4.2 | Edit and publish a contributor's text | Editor | L | US4.1, US5.2 |
| US4.3 | Return a text with a comment | Editor | M | US4.1 |
| US4.4 | Decline a text with a comment | Editor | S | US4.1 |
| US4.5 | Get an e-mail when a text comes in | Editor | S | US3.1 |
| US5.1 | Know who wrote the text | Reader | S | US4.2 |
| US5.2 | Prepare a profile before it is public | Editor | M | US1.1 |
| US5.3 | Get an e-mail when an editor has decided | Contributor | S | US4.2 to US4.4 |
| US5.4 | Go on with a text that was taken down | Contributor | M | US4.2 |
| US6.1 | Remove access and give it back | Editor | M | US1.1 |
| US6.2 | Have old texts and personal data deleted by themselves | Contributor | M | US4.4, US6.1 |
| US6.3 | Read how Torgny handles my data as a contributor | Contributor | S | All others |
| US6.4 | Answer a request about personal data | Administrator | S | US6.2 |

## 1. Getting in

### US1.1: Invite a contributor ◆

As an **editor**, I want to invite a person by e-mail, so that they can write for Torgny without anybody creating an account by hand.

Belongs to US-0201 and US-0401. Must have.

- **AC1.1.1** Given I am an editor, when I enter a name, an e-mail address and Swedish or English and send, then the person gets an e-mail in that language and is listed as invited.
- **AC1.1.2** Given the address is already invited or active, when I send, then no second contributor is created and I see who has the address.
- **AC1.1.3** Given the address belongs to an editor, when I send, then the invitation is refused and the reason is shown.
- **AC1.1.4** Given a person is invited but has not come in, when I send the invitation again, then a new link is sent and the earlier one no longer works. If the person has chosen a password but not accepted the terms, the new e-mail asks them to sign in.
- **AC1.1.5** Given the e-mail cannot be sent, or the limit for e-mails is reached, when I send, then I see that it was not sent and can try again.
- **AC1.1.6** Given I am a visitor or a contributor, when I try to invite somebody, also by calling the server directly, then I am refused.

### US1.2: Accept the invitation and choose a password ◆

As an **invited person**, I want to open the link and choose a password, so that I can begin to write.

Belongs to US-0401. Must have.

- **AC1.2.1** Given a valid link, when I open it and choose a password that meets the shown rules, then I am signed in and come to the next step.
- **AC1.2.2** Given the password does not meet the rules, when I save, then I see what is missing and can try again with the same link.
- **AC1.2.3** Given the link is used, expired or wrong, when I open it, then I see that it does not work and how to get a new one.
- **AC1.2.4** Given I read the e-mail, then it says what I am invited to, that the link is valid for 7 days, where the terms are, and that I can ignore it if I did not expect it.

### US1.3: Get in with an account I already have

As an **invited person with an account in Fulcrum**, I want to use the password I have, so that I am not locked out of either product.

Belongs to US-0401. Must have.

- **AC1.3.1** Given my address already has an account, when I am invited, then the e-mail asks me to sign in with my present password instead of choosing one.
- **AC1.3.2** Given I am invited, then my password and my access to Fulcrum are unchanged.
- **AC1.3.3** Given I have a Fulcrum account but no invitation, when I sign in to Torgny, then I see only that I have no access.
- **AC1.3.4** Given I am an editor who invites, when the address has an account in Fulcrum, then the tool does not tell me so.

### US1.4: Sign in and out ◆

As a **contributor**, I want to sign in and come straight to my texts, so that I can go on writing.

Belongs to US-0401. Must have.

- **AC1.4.1** Given I am active, when I sign in with the right address and password, then I see my own texts and nothing of the editor tool.
- **AC1.4.2** Given a wrong address or password, when I sign in, then I get the same message in both cases.
- **AC1.4.3** Given I am an editor, when I sign in, then I come to the editor tool as today.
- **AC1.4.4** Given my sign-in ends while I am writing, when I next save, then I am asked to sign in again, and the text I had not saved is still there.
- **AC1.4.5** Given I sign out, when I or somebody else goes back in the browser, then no text of mine is shown.

### US1.5: Choose a new password when I have forgotten it

As a **contributor or editor**, I want to get a link by e-mail and choose a new password, so that I don't have to wait for an administrator.

Belongs to US-0401. Must have.

- **AC1.5.1** Given my address has an account with access to Torgny, when I ask for a new password, then I get an e-mail with a link that is valid for one hour, and can choose a new one.
- **AC1.5.2** Given any address, when I ask, then the page gives the same answer, whether or not there is an account.
- **AC1.5.3** Given the page and the e-mail, then they say that the password also applies if I use the same address in Fulcrum.
- **AC1.5.4** Given the link is used or expired, when I open it, then I can ask for a new one from the same page.
- **AC1.5.5** Given no e-mail has come, then the page says what I can do, with the address to Torgny.

### US1.6: Read and accept the terms

As a **contributor**, I want to know what applies before I write, so that I know what Torgny may do with my text.

Belongs to US-0201. Must have.

- **AC1.6.1** Given I sign in for the first time, when I have not accepted the terms, then I cannot write, and I see them in my language.
- **AC1.6.2** Given I accept, then the version and the time are saved, and I come to my texts.
- **AC1.6.3** Given I do not want to accept, then I can sign out, and nothing about me is made public.
- **AC1.6.4** Given a new version is marked as an important change, when I next sign in or save, then I must accept it before I go on, and what I have written is not lost.
- **AC1.6.5** Given I am a visitor, when I open the page with the terms, then I can read them in Swedish and English with version and date, without an account.
- **AC1.6.6** Given the terms, then they say everything listed in FR3.5, among other things that an editor may change anything without asking.

## 2. Writing

### US2.1: Write and save a draft ◆

As a **contributor**, I want to save a text that is not finished, so that I can work on it over time.

Belongs to US-0201, US-0202 and US-0210. Must have.

- **AC2.1.1** Given a new text, then I can fill in language, headline, introduction and text, and suggest a format (analysis, column, explainer or interview) and a section.
- **AC2.1.2** Given an unfinished text, when I save, then it is saved as a draft that only I can see, and I see when it was saved.
- **AC2.1.3** Given the save fails, or gets no answer within 15 seconds, then I am told, my text stays on the page, and the last saved version is unchanged.
- **AC2.1.4** Given I have not saved, when I leave the page, then I am warned.
- **AC2.1.5** Given the text was changed in another tab or on another device, when I save, then nothing is overwritten, and I can choose between keeping the text on the page and loading the other one.
- **AC2.1.6** Given I change the language of the tool, then the language of the text does not change.
- **AC2.1.7** Given I am another contributor or an editor, when I try to open the draft, also by its address or by calling the server directly, then I am refused.

### US2.2: See my texts and where they stand

As a **contributor**, I want one list of my texts, so that I know what is happening with each.

Belongs to US-0210 and US-0601. Must have.

- **AC2.2.1** Given I have texts, then I see each with headline, language, state and date, and the one that changed last is first.
- **AC2.2.2** Given a text, then its state is one of draft, waiting, returned, declined, scheduled or published, in words and not only in colour.
- **AC2.2.3** Given I have no texts, then the page says so and how to begin.
- **AC2.2.4** Given another contributor has texts, then I never see them in my list.
- **AC2.2.5** Given a scheduled text, then I see when it will be public. Given a published text, then I can open it on the site.
- **AC2.2.6** Given a scheduled or published text, then I cannot change it, and I see the address to write to about changes.

### US2.3: Add my own pictures

As a **contributor**, I want to add my pictures, so that the text comes with the pictures I had in mind.

Belongs to US-0201. Must have.

- **AC2.3.1** Given a draft, when I choose a JPEG, PNG or WebP file of at most 10 MB, then I can use it as the main picture or in the text.
- **AC2.3.2** Given another type of file or a larger one, when I choose it, then I see why it cannot be used, and nothing else is lost.
- **AC2.3.3** Given a picture with position or other hidden information, when it is uploaded, then that information is not included.
- **AC2.3.4** Given a picture, then I can describe it for people who cannot see it, and say who took it.
- **AC2.3.5** Given the text is not public, when somebody other than me, or an editor once it is submitted, opens the picture's address, then they are refused.
- **AC2.3.6** Given the text becomes public, then readers can see its pictures. A picture that the editor removed first never becomes public.

### US2.4: See the text as readers will see it

As a **contributor**, I want a preview, so that I can find mistakes before I submit.

Belongs to US-0201 and US-0202. Must have.

- **AC2.4.1** Given a draft, when I open the preview, then I see the text with pictures, my name, the language and the label for contributor texts, as on the article page.
- **AC2.4.2** Given changes I have not saved, when I open the preview, then they are included.
- **AC2.4.3** Given a preview, then it has no address that somebody else can open.

### US2.5: Delete a draft

As a **contributor**, I want to delete a text I will not finish, so that Torgny does not keep it.

Belongs to US-0210. Must have.

- **AC2.5.1** Given a draft or a returned text that has never been public, when I delete it and confirm, then the text, its pictures and its comments are gone.
- **AC2.5.2** Given I do not confirm, then nothing happens.
- **AC2.5.3** Given a text that waits, is declined, scheduled or published, or has once been public, then I cannot delete it. If it has been public, I see whom to write to.

## 3. Submitting

### US3.1: Submit a text ◆

As a **contributor**, I want to submit a finished text, so that an editor can decide on it.

Belongs to US-0201. Must have.

- **AC3.1.1** Given a text with language, headline, introduction and text, and a description for every picture, when I submit it, then its state is waiting, and I see that it has been received.
- **AC3.1.2** Given something is missing, when I submit, then I see what, at the right field, and the text is still a draft.
- **AC3.1.3** Given I press twice, or again after a lost connection, then the text is submitted once.
- **AC3.1.4** Given a text that waits, then I can read it but not change it.
- **AC3.1.5** Given a text that waits, when a visitor looks for it on any page, in the search, on my profile, in a shared link or by calling the server directly, then it cannot be found.

### US3.2: Take back a text that waits

As a **contributor**, I want to take back a text, so that I can change something I have thought of.

Belongs to US-0201. Must have.

- **AC3.2.1** Given a text that waits, when I take it back, then it is a draft again and is no longer among those that wait.
- **AC3.2.2** Given an editor has saved changes in it, when I take it back, then the changes are in the text, and I am told that an editor has changed it.
- **AC3.2.3** Given an editor has just decided, when I take it back, then the decision counts, and I see what it was.
- **AC3.2.4** Given an editor has the text open, when I take it back, then the editor is told the next time they save or decide, and nothing they do changes my draft.

## 4. The editor's decision

### US4.1: See what waits for a decision ◆

As an **editor**, I want to see submitted texts in one place, so that none is forgotten.

Belongs to US-0601. Must have.

- **AC4.1.1** Given texts that wait, when I open the editor tool, then I see how many there are, and a list with contributor, headline, language and time of submission, with the oldest first.
- **AC4.1.2** Given a text that waits, when I open it, then I see the whole text with pictures, the suggested format and section, and earlier decisions with their comments.
- **AC4.1.3** Given nothing waits, then the list says so.
- **AC4.1.4** Given a text is returned, taken back or declined, then it is no longer in the list. I can see that it existed, with its headline, contributor and decisions, but I cannot open what the contributor writes in it now.

### US4.2: Edit and publish a contributor's text

As an **editor**, I want to make a text ready and publish it, so that I don't have to enter it by hand.

Belongs to US-0201, US-0601 and US-0603. Must have.

- **AC4.2.1** Given a text that waits, then I can change everything in it, choose format, section and the other details of an article, and save without publishing.
- **AC4.2.2** Given the text passes the checks that apply to every article, when I publish it or set a time, then it becomes public now or at that time, at an address that does not change.
- **AC4.2.3** Given something is missing, also a finished profile, when I publish, then I see what, and nothing becomes public.
- **AC4.2.4** Given a contributor's text, then I cannot change whose it is or label it as Torgny's own.
- **AC4.2.5** Given another editor has already decided, or the contributor has taken the text back, when I decide, then my decision does not count, and I see what has happened.
- **AC4.2.6** Given any decision, then who, when and what is recorded.
- **AC4.2.7** Given a published contributor text, when I change it later, then corrections and dates work as for other articles.

### US4.3: Return a text with a comment

As an **editor**, I want to send a text back with a comment, so that the contributor can make it better.

Belongs to US-0201 and US-0601. Must have.

- **AC4.3.1** Given a text that waits, when I return it with a comment, then its state is returned, and the contributor can read the comment and change the text.
- **AC4.3.2** Given no comment, when I return it, then I am asked to write one, and nothing is sent.
- **AC4.3.3** Given I have saved changes in the text, when I return it, then they go with it. Before I confirm, I see that the contributor will get them.
- **AC4.3.4** Given the contributor submits the text again, then I see the earlier comments, and it takes its place among those that wait by its new time.

### US4.4: Decline a text with a comment

As an **editor**, I want to say no and explain why, so that the contributor gets a clear answer.

Belongs to US-0601. Must have.

- **AC4.4.1** Given a text that waits, when I decline it with a comment and confirm, then its state is declined, and the contributor can read the text and the comment.
- **AC4.4.2** Given no comment, when I decline it, then I am asked to write one, and nothing is sent.
- **AC4.4.3** Given a declined text, then nobody can change, submit or publish it.

### US4.5: Get an e-mail when a text comes in

As an **editor**, I want Torgny's mailbox to get an e-mail when a text is submitted, so that I know without opening the tool.

Belongs to US-0601. Must have.

- **AC4.5.1** Given a text is submitted, then the mailbox gets an e-mail in Swedish with the headline, the contributor's name and a link to the tool, but not the text.
- **AC4.5.2** Given the e-mail cannot be sent, then the text is still submitted, and new attempts are made every hour for three days.
- **AC4.5.3** Given an e-mail has waited for more than two hours, when the check that runs twice a day runs, then it raises an alert without names, addresses or headlines.

## 5. When a text is published

### US5.1: Know who wrote the text

As a **reader**, I want to see who wrote a text and that it comes from a contributor, so that I don't take it for Torgny's own opinion.

Belongs to US-0201. Must have.

- **AC5.1.1** Given a published contributor text, then I see the contributor's name, a link to the profile and the label for contributor texts, on the article page and wherever articles are listed today.
- **AC5.1.2** Given the text has a language, then it is listed and marked as other articles in that language.
- **AC5.1.3** Given I read Torgny, then the site needs no account and loads no code for contributors.

### US5.2: Prepare a profile before it is public

As an **editor**, I want to write the profile in advance, so that it is ready when the first text is published but not visible before that.

Belongs to US-0201 and US-0205. Must have.

- **AC5.2.1** Given a new contributor, when I save a profile, then no visitor can see it on any page, in the search, in a shared link or by calling the server directly.
- **AC5.2.2** Given the contributor's first text becomes public, also at a set time, then the profile becomes visible at the same time.
- **AC5.2.3** Given a person already has a profile, when I connect the contributor to it, then their earlier articles and address stay as they are.
- **AC5.2.4** Given a profile belongs to another contributor or to Torgny's editorial desk, when I try to connect it, then I cannot.
- **AC5.2.5** Given a profile, then the name in it is the byline. The contributor's e-mail address and account are never visible to the public.

### US5.3: Get an e-mail when an editor has decided

As a **contributor**, I want an e-mail when something has happened to my text, so that I don't have to sign in to check.

Belongs to US-0601. Must have.

- **AC5.3.1** Given my text is returned, declined or accepted, then I get an e-mail in my language with the headline, what has happened and a link to the tool.
- **AC5.3.2** Given a time has been set, then the e-mail says when the text will be public.
- **AC5.3.3** Given my text was returned or declined, then the e-mail says that there is a comment to read in the tool, but does not contain it.
- **AC5.3.4** Given the e-mail cannot be sent, then the decision still counts and is shown in the tool, and new attempts are made as in AC4.5.2.
- **AC5.3.5** Given an editor takes down my published text, or changes or cancels the time set for one, then I get an e-mail that says so, with the new time if there is one.

### US5.4: Go on with a text that was taken down

As a **contributor**, I want a text that an editor has taken down to become my draft again, so that I can change it and submit it.

Belongs to US-0201. Must have.

- **AC5.4.1** Given my text is published, when an editor takes it down or archives it, then readers cannot open it or its pictures, and it is a draft in my list as it was last published. I am told that it is no longer published.
- **AC5.4.2** Given a time is set for my text, when an editor cancels it, then the text is my draft again, as it was accepted.
- **AC5.4.3** Given such a draft, when I submit it and it is published again, then it has the same address as before.
- **AC5.4.4** Given an administrator deletes the article permanently, then it is gone from my list too, with changes I have not submitted.
- **AC5.4.5** Given my access was removed before the text was taken down, then the text stays with the editors and is not deleted automatically.
- **AC5.4.6** Given an editor has taken down my text, when I have not saved a change in it, then an editor can publish it again as it was. When I have saved a change, then an editor can publish it only after I have submitted it again. The same applies when a set time is cancelled.

## 6. Leaving, and personal data

### US6.1: Remove access and give it back

As an **editor**, I want to end a person's access, so that only those who write for Torgny can get in.

Belongs to US-0201. Must have.

- **AC6.1.1** Given an active contributor, when I choose to remove the access, then I first see how many unpublished texts will be deleted and when, how many that wait will be taken back, and that published texts stay.
- **AC6.1.2** Given I have confirmed, when the person does anything more, also if they are signed in, then they are refused.
- **AC6.1.3** Given access was removed less than 30 days ago, when I give it back, then the unpublished texts are there.
- **AC6.1.4** Given access was removed between 30 days and 12 months ago, when I give it back, then the person can write again, but the unpublished texts are gone.
- **AC6.1.5** Given the person also uses Fulcrum, when the access is removed, then their access to Fulcrum is unchanged.
- **AC6.1.6** Given the tool, then I can see all contributors as invited, active or removed, with the date of the last change. A person is invited until they have accepted the terms for the first time.
- **AC6.1.7** Given a person is invited but has not accepted the terms, when I remove the access and confirm, then the link stops working at once, a sign-in is refused, and the person is listed as removed.
- **AC6.1.8** Given such a person, when I give the access back, then a new invitation is sent and the person is listed as invited.
- **AC6.1.9** Given such a person had a profile that was never public, then the profile can be chosen for another invitation.

### US6.2: Have old texts and personal data deleted by themselves

As a **contributor**, I want Torgny to delete what it no longer needs, so that my unpublished texts and data are not kept for ever.

Belongs to US-0201 and US-1006. Must have.

- **AC6.2.1** Given a text that has never been public was declined 12 months ago, then the text, its pictures and its comments are deleted.
- **AC6.2.2** Given access was removed 30 days ago, then all the person's unpublished texts with pictures and comments are deleted, except accepted texts and texts that have once been public.
- **AC6.2.3** Given access was removed 12 months ago, then the e-mail address and the record of submissions and decisions are deleted. A profile that has been public, the published texts and which terms were accepted remain. The sign-in account is deleted, unless it is used in Fulcrum or belongs to an editor, and so is a profile that was never public.
- **AC6.2.4** Given an invitation was never used, or its terms never accepted, 12 months after it was last sent, then the name and address are deleted, with an account and a profile as in AC6.2.3.
- **AC6.2.5** Given the deletion fails, then it is tried again the next day, and the check that runs twice a day raises an alert.
- **AC6.2.6** Given a text that has once been public, whatever its state is now, then it is never deleted automatically, and only an administrator can delete it. A published or scheduled text must be taken down first. In every other state they can do so without archiving it, and are not shown writing that has not been submitted.
- **AC6.2.7** Given access was removed 30 days ago, and I had changes I had not submitted in a text that has once been public, then the changes are deleted and the editors have the text as it was last public or accepted.

### US6.3: Read how Torgny handles my data as a contributor

As a **contributor**, I want the privacy policy to cover what I do in the tool, so that I know what is stored and for how long.

Belongs to US-1002. Must have.

- **AC6.3.1** Given the tool is live, then a new version of the policy is live in Swedish and English, with a new version number and date.
- **AC6.3.2** Given the policy, then it covers everything listed in FR12.1, with the times in US6.2.
- **AC6.3.3** Given the policy, then it no longer says that a presentation is voluntary.
- **AC6.3.4** Given the terms and the policy, then the product owner has approved both before they go live, and a lawyer checks them in late January 2027. (Changed by the product owner on 2026-12-31.)

### US6.4: Answer a request about personal data

As an **administrator**, I want written steps for finding, handing over and deleting what we have about a contributor, so that I can answer within a month.

Belongs to US-1005. Must have.

- **AC6.4.1** Given `supabase/README.md`, when I follow the steps for one e-mail address, then I find everything about the person that US6.2 names, and can hand it over or delete it.
- **AC6.4.2** Given the person also uses Fulcrum, then the steps say what must not be deleted.
- **AC6.4.3** Given a contributor asks for a published text to be removed, then an editor decides, and the steps say how the answer is recorded.

## For every story with a page

These apply to all stories above and are tested for each new page.

- It exists in Swedish and English.
- It passes the automatic accessibility check, can be used with only the keyboard, and has no sideways scrolling from 320 px.
- Errors and results are announced to screen readers.
- It is not shown in search engines, except the terms, the privacy policy and what readers can see today.

## INVEST

- **Independent:** Each story can be tested by itself with prepared data. The order of building follows "Needs" in the table.
- **Negotiable:** The stories say what must be true, not how pages look or how it is stored.
- **Valuable:** Each has a person who gets something from it. US6.2 and US6.4 are about trust and the law.
- **Estimable and small:** US2.1, US2.3 and US4.2 are the largest. If US2.3 must be split, uploading and showing comes first, and closing the pictures to others must come before anything is released.
- **Testable:** Each criterion can pass or fail. AC6.3.4 is checked by a person.

## Uncertain points

- Torgny sends its own links, so the shared settings in Supabase do not decide how long they are valid (ADR-003). The sender is the one that the contact form uses (US1.1).
- You have not been asked how long unused invitations are kept. AC6.2.4 uses the 12 months you chose for former contributors.
- A returned text carries the editor's changes (AC4.3.3). The contributor sees that there are changes, but not which.
