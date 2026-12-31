# Rules: Leaving and Personal Data (U6)

What this part decides, and what happens when a rule is broken. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. The rules of the first five parts still apply. Where one is changed, it says so here.

```yaml
rules:
  - id: BR1.1
    statement: "Every editor can remove a contributor's access. Nobody else can."
    category: authorization
    applies_to: "Contributor"
    trigger: "Ta bort tillgång"
    logic: "IF the caller is an editor right now THEN go on. It applies to active and invited people"
    violation: "Refused, also for a direct call"
    source: "FR1.8, NFR1"
  - id: BR1.2
    statement: "The question before a removal says what happens to the person's texts, in numbers."
    category: policy
    applies_to: "Contributor, ContributorText"
    trigger: "opening the question"
    logic: "Say how many texts wait and are taken back, how many unpublished texts are deleted and on which day, how many that have been public or accepted stay with the editors, whether changes that were not submitted are deleted, and how many published and scheduled texts are not affected. A line with the number 0 is left out. IF the person has never accepted the terms THEN say that the link stops working and that they get no e-mail"
    violation: "IF the numbers cannot be read THEN the removal cannot be confirmed"
    source: "FR1.8, FR11.3, AC6.1.1"
  - id: BR1.3
    statement: "A removal counts at once, for everything the person tries."
    category: authorization
    applies_to: "Contributor, AccessLink"
    trigger: "every call after the removal"
    logic: "Refuse reading, saving, submitting, pictures and links for a password, also in a tab that is already signed in. All links stop working. The sign-in itself is not ended, since Fulcrum shares it, and it gives no access to Torgny"
    violation: "The page says that the account has no access, and takes all texts off the screen"
    source: "FR1.8, AC6.1.2, AC6.1.7"
  - id: BR1.4
    statement: "Texts that wait are taken back in the same step as the removal."
    category: state-transition
    applies_to: "ContributorText, Article, ReviewRecord"
    trigger: "a removal"
    logic: "Each waiting text becomes a draft with what editors have saved in it, held by the contributor, with a record access_removed. Everything is done or nothing. An editor who has the text open is told the next time they save or decide"
    violation: "The access is not removed either"
    source: "FR11.3, AC6.1.1"
  - id: BR1.5
    statement: "Of a removal and something the contributor does at the same moment, the first counts."
    category: constraint
    applies_to: "Contributor, ContributorText"
    trigger: "submitting, saving, accepting the terms or using a link while an editor removes the access"
    logic: "Lock the addresses, the person's articles, their texts and then the person, and look again. IF the submission was first THEN the text is taken back. IF the removal was first THEN the submission is refused"
    violation: "None"
    source: "FR1.8, FR11.3, AC6.1.2"
  - id: BR1.6
    statement: "Nothing is sent to a person whose access is removed."
    category: policy
    applies_to: "OutgoingMail"
    trigger: "a removal"
    logic: "Send no e-mail about the removal. Give up the e-mails that wait to the person, in the same step"
    violation: "None"
    source: "FR9.1, AC6.1.7"
  - id: BR1.7
    statement: "A removal in Torgny changes nothing in Fulcrum."
    category: constraint
    applies_to: "Contributor"
    trigger: "a removal, and giving access back"
    logic: "Change nothing in the account, its password or its sign-ins"
    violation: "None"
    source: "NFR3, AC6.1.5"
  - id: BR1.8
    statement: "The profile of a person who never accepted the terms becomes free."
    category: state-transition
    applies_to: "Profile, Contributor"
    trigger: "removing the access of an invited person"
    logic: "Let go of the profile in the same step. It can be chosen for another invitation. An active person keeps theirs"
    violation: "None"
    source: "FR1.8, AC6.1.9"
  - id: BR1.9
    statement: "Pressing twice, or two editors at once, removes the access once."
    category: constraint
    applies_to: "Contributor"
    trigger: "a removal, or giving back, of something that is already so"
    logic: "Answer state_changed with how it is now. The time of the first removal is kept"
    violation: "The list shows how it is"
    source: "FR1.8"
  - id: BR2.1
    statement: "Every editor can give access back for as long as the personal data is kept."
    category: authorization
    applies_to: "Contributor"
    trigger: "Ge tillbaka tillgång, in the list or in the invitation dialog"
    logic: "IF the person has accepted the terms THEN they are active at once and sign in as before. The date of the last change is now. IF the personal data is erased THEN the person is not in the list and is invited as a new contributor"
    violation: "not_found, or state_changed"
    source: "FR1.8, FR11.5, AC6.1.3, AC6.1.4"
  - id: BR2.2
    statement: "A person who never accepted the terms gets a new invitation."
    category: state-transition
    applies_to: "Contributor, AccessLink"
    trigger: "giving access back to such a person, or to one whose account no longer exists"
    logic: "The person is invited again, and an invitation is sent as with Skicka igen, with the same limit. IF it is not sent THEN the person is in the list as invited, with Försök igen. A person whose account is gone accepts the terms again"
    violation: "None"
    source: "FR1.8, AC6.1.8"
  - id: BR2.3
    statement: "What has not been deleted is there when the access is given back."
    category: policy
    applies_to: "ContributorText"
    trigger: "giving access back"
    logic: "Texts that waited are drafts. Texts that editors got back (BR3.4) are the contributor's unchanged drafts, as after a taking down. The dates for deletion no longer apply. A new removal begins new 30 days and new 12 months"
    violation: "None"
    source: "FR11.3, AC6.1.3, AC6.1.4"
  - id: BR2.4
    statement: "An address that belongs to a removed person is not invited again."
    category: validation
    applies_to: "Contributor"
    trigger: "Skicka inbjudan"
    logic: "Say when the access was removed and whether the unpublished texts are still there, and offer Ge tillbaka tillgång in place of the invitation. What was written in the dialog is not used"
    violation: "None"
    source: "FR1.5, FR1.8"
  - id: BR2.5
    statement: "A person has one role."
    category: validation
    applies_to: "Contributor"
    trigger: "giving access back to somebody who is an editor now"
    logic: "IF the account or the address is an editor's THEN refuse"
    violation: "is_editor: the person can already write in the tool"
    source: "FR1.7"
  - id: BR2.6
    statement: "Editors see everybody as invited, active or removed, with the date of the last change."
    category: policy
    applies_to: "Contributor"
    trigger: "the list of contributors"
    logic: "As in the earlier parts. Somebody removed is in the list until the personal data is erased. The row says until which day the access can be given back"
    violation: "None"
    source: "FR1.4, AC6.1.6"
  - id: BR3.1
    statement: "A declined text that has never been public is deleted 12 months after the decision."
    category: state-transition
    applies_to: "ContributorText, Article, ReviewRecord, Picture"
    trigger: "every night"
    logic: "IF the text is declined, the newest decision is 12 months old, and readers have never been able to open it THEN delete the text, its article, records, comments and waiting e-mails in one step. The pictures follow in the next cleaning of pictures"
    violation: "Tried again the next night (BR3.10)"
    source: "FR11.1, FR5.5, AC6.2.1"
  - id: BR3.2
    statement: "A removed person's unpublished texts are deleted 30 days after the removal."
    category: state-transition
    applies_to: "ContributorText, Article, ReviewRecord, Picture"
    trigger: "every night"
    logic: "IF the access was removed 30 days ago and is still removed, and the text has never been accepted or public THEN delete it as in BR3.1, whether it is a draft, returned or declined"
    violation: "Tried again the next night"
    source: "FR11.3, FR5.5, AC6.2.2"
  - id: BR3.3
    statement: "A text that has been public or accepted is never deleted by itself."
    category: constraint
    applies_to: "ContributorText, Article"
    trigger: "every automatic deletion"
    logic: "Look at this for each text when it is locked, and not only when the list of texts is made. One exception: a declined text that was accepted once but never public goes after 12 months (BR3.1). A scheduled text is published as planned"
    violation: "The text is left as it is"
    source: "FR11.3, FR11.4, FR11.7, AC6.2.2, AC6.2.6"
  - id: BR3.4
    statement: "After the same 30 days editors get such a text back, as it was last public or accepted."
    category: state-transition
    applies_to: "ContributorText, Article"
    trigger: "every night, for a draft or returned text that a removed person holds and that has been public or accepted"
    logic: "In one step: the article and the contributor's copy get the version that was last public or accepted, the changes are gone, and the editors hold the article as an ordinary draft. A declined text stays declined, to read. Records stay until BR3.5"
    violation: "Tried again the next night"
    source: "FR11.3, AC6.2.7"
  - id: BR3.5
    statement: "12 months after the removal the person's data is erased."
    category: state-transition
    applies_to: "Contributor, ReviewRecord, AccessLink, OutgoingMail"
    trigger: "every night"
    logic: "IF the access was removed 12 months ago and is still removed, and none of the person's texts waits for BR3.2 or BR3.4 THEN in one step: empty name, address and language, delete all records of submissions and decisions with comments, all links, and the person's id in the queue of e-mails, and set erased_at. Published texts, the profile that readers have seen and the accepted terms stay. IF nothing points to the row THEN delete it"
    violation: "Tried again the next night"
    source: "FR11.5, AC6.2.3"
  - id: BR3.6
    statement: "A person who never accepted the terms is erased 12 months after the invitation was last sent."
    category: state-transition
    applies_to: "Contributor, AccessLink, Profile"
    trigger: "every night"
    logic: "As BR3.5, whether or not the access was removed. IF it was not THEN removed_at is set too. IF no invitation was ever sent THEN count from when the person was added"
    violation: "Tried again the next night"
    source: "FR11.5, AC6.2.4"
  - id: BR3.7
    statement: "A profile that readers have never seen goes with the person."
    category: state-transition
    applies_to: "Profile"
    trigger: "BR3.5 and BR3.6, and every night for a profile that nobody has"
    logic: "IF the profile is hidden and no article uses it THEN delete it with the person. IF it is hidden, nobody's, used by no article and not changed for 12 months THEN delete it. Torgny's own profiles and those that readers have seen are never deleted. After BR3.5 the profile that remains can be chosen if the same person is invited again. The published articles keep it as their byline"
    violation: "The profile is left as it is"
    source: "FR11.5, FR10.1, AC6.2.3, AC6.2.4"
  - id: BR3.8
    statement: "The account is deleted only when Torgny made it and nobody else uses it."
    category: authorization
    applies_to: "Contributor"
    trigger: "after BR3.5 and BR3.6"
    logic: "IF the account was made for Torgny, is not used in Fulcrum (C12) and has never been an editor's THEN delete it. Ask again directly before the deletion. An account that was made by an interrupted invitation counts too. IF it is to be kept THEN forget which account it was. IF it cannot be known whether Fulcrum uses it THEN keep the account and the link to it, and tell the monitor"
    violation: "The account is kept"
    source: "FR11.5, NFR3, AC6.2.3, AC6.2.4"
  - id: BR3.9
    statement: "Links for getting in are deleted 30 days after they stopped being valid."
    category: state-transition
    applies_to: "AccessLink"
    trigger: "every night"
    logic: "IF the link is used, stopped or too old, and 30 days have passed since its last day THEN delete it. The newest invitation of each person stays, since the list says when it was sent"
    violation: "None"
    source: "NFR4"
  - id: BR3.10
    statement: "Each deletion stands alone, and one that fails is tried again the next night."
    category: constraint
    applies_to: "CleaningRun"
    trigger: "every night"
    logic: "In the order texts, people, accounts. Pictures have their own cleaning. Delete one text or one person in each step, so that a fault in one does not stop the others. Running it twice does no harm. Access that is given back meanwhile is seen, because the person is locked and looked at again"
    violation: "The step is not marked as done"
    source: "FR11.1, FR11.3, FR11.5, AC6.2.5"
  - id: BR3.11
    statement: "The monitor is told when a deletion is more than a day late."
    category: policy
    applies_to: "CleaningRun"
    trigger: "the check that runs twice a day"
    logic: "IF something that BR3.1 to BR3.8 should have deleted has been due for more than 26 hours THEN answer that it is late. The two extra hours are for the time between two nights. Answer also whether an account is uncertain. Only yes or no, never a number, name or address"
    violation: "The monitor raises an alert"
    source: "NFR4, AC6.2.5"
  - id: BR4.1
    statement: "Only an administrator can delete a text that has once been public, and it need not be archived first."
    category: authorization
    applies_to: "Article, ContributorText"
    trigger: "Radera permanent on a contributor's text"
    logic: "IF the text has once been public and is a draft, waiting, returned or declined THEN it can be deleted, whoever holds it and also with changes that were not submitted. IF it is published or scheduled THEN it must be taken down first. The deletion, the reason and the record are as for other articles"
    violation: "not_allowed for others. state_changed when it is public or scheduled"
    source: "FR11.7, AC6.2.6"
  - id: BR4.2
    statement: "The administrator deletes what they have seen, and nothing the contributor has not submitted is shown."
    category: constraint
    applies_to: "Article"
    trigger: "BR4.1"
    logic: "The page sends the version of the article and who had the text. IF either has changed THEN delete nothing and say what has happened. When the contributor holds the text, the page and the question have only the headline that editors last had"
    violation: "conflict or state_changed"
    source: "FR4.10, FR11.7, AC6.2.6"
  - id: BR4.3
    statement: "Editors can read a declined text that is in the list of articles."
    category: authorization
    applies_to: "Article"
    trigger: "opening it from the list"
    logic: "Show the text as it was declined, only for reading. It is the editors' own last version. IF it was never accepted THEN it is not in the list, and only its decisions can be read, as before"
    violation: "None"
    source: "FR7.7, FR11.7, AC6.2.6"
  - id: BR4.4
    statement: "The page for a text that a person without access holds says when it becomes the editors'."
    category: policy
    applies_to: "Article"
    trigger: "a text with contributor_state left"
    logic: "Say that the contributor has no access any more, the day, and that the text will be as it was last public or accepted. The label in the list is Skribenten har inte tillgång. A declined text keeps the label Avböjd"
    violation: "None"
    source: "FR11.3, AC6.2.7"
  - id: BR5.1
    statement: "A new version of the privacy policy is live when the tool is."
    category: policy
    applies_to: "Privacy policy"
    trigger: "the release"
    logic: "Version 3 in Swedish and English, with the day of the release. It is released together with the tool"
    violation: "The release stops, as it does for the terms"
    source: "FR12.1, AC6.3.1"
  - id: BR5.2
    statement: "The policy says what is stored about a contributor, why, for how long and who receives it."
    category: policy
    applies_to: "Privacy policy"
    trigger: "writing the policy"
    logic: "Cover accounts and sign-in, that the account is shared with Fulcrum, what is stored in the browser, drafts, submitted, returned and declined texts, comments, pictures, e-mails, the record of decisions, accepted terms and the profile. Give each time in entities.md. Say that a text which has once been public is not deleted by itself, and that copies may remain for a short time in the provider's backups. Name the legal basis for each purpose, and the providers. A test compares the times with those the system uses"
    violation: "The test fails"
    source: "FR12.1, NFR6, AC6.3.2"
  - id: BR5.3
    statement: "The policy no longer says that a presentation is voluntary."
    category: policy
    applies_to: "Privacy policy"
    trigger: "writing the policy"
    logic: "Say that a contributor has a public profile with a name and a presentation. A picture is still voluntary"
    violation: "The test fails"
    source: "FR12.2, AC6.3.3"
  - id: BR5.4
    statement: "The product owner approves the terms and the policy before they are released."
    category: policy
    applies_to: "Privacy policy, terms"
    trigger: "the release"
    logic: "One approval in the code for each text. IF either is missing THEN every release stops before anything is changed. The lawyer's check comes after the release, in late January 2027, as the product owner decided on 2026-12-31"
    violation: "The release stops"
    source: "FR12.1, AC6.3.4"
  - id: BR5.5
    statement: "Written steps say how a request about personal data is answered within a month."
    category: policy
    applies_to: "Contributor"
    trigger: "a person asks what Torgny has about them, or wants it corrected or deleted"
    logic: "In supabase/README.md, for one e-mail address: check who is asking, find everything in the table in entities.md, hand it over in a file, correct it, or delete it. Include the mailbox and the logs of the providers. The steps use the same deletions as the night does, earlier than the day"
    violation: "None"
    source: "FR11.6, AC6.4.1"
  - id: BR5.6
    statement: "The steps say what must not be deleted."
    category: policy
    applies_to: "Contributor"
    trigger: "BR5.5 for a person who also uses Fulcrum or is an editor"
    logic: "The account and everything in Fulcrum are left alone, and the person is told where to ask about them"
    violation: "None"
    source: "FR11.6, NFR3, AC6.4.2"
  - id: BR5.7
    statement: "An editor decides about a request to take away a published text, and the answer is written down."
    category: policy
    applies_to: "Article"
    trigger: "a contributor asks for a published text to be removed"
    logic: "IF yes THEN take it down with today's button, and an administrator can delete it with the reason. IF no THEN answer by e-mail with the reason. Both answers are kept in Torgny's mailbox with the request, and the steps say for how long"
    violation: "None"
    source: "FR11.4, AC6.4.3"
  - id: BR6.1
    statement: "Only the newest link for a password works, also when several are sent at the same moment."
    category: constraint
    applies_to: "AccessLink"
    trigger: "an e-mail with a link for a password was sent"
    logic: "One call at a time stops the older links, under the lock that already counts such e-mails"
    violation: "None"
    source: "FR2.2, NFR1"
  - id: BR6.2
    statement: "An e-mail that may have arrived counts toward the limits for 24 hours, whatever a later attempt answers."
    category: constraint
    applies_to: "OutgoingMail"
    trigger: "a later attempt is refused after one without an answer"
    logic: "Remember that an attempt got no answer, and count it until 24 hours after that attempt"
    violation: "None"
    source: "NFR9"
```

## Summary

| Group | About | Rules |
|---|---|---|
| BR1 | Removing access | BR1.1 to BR1.9 |
| BR2 | Giving it back, and who is in the list | BR2.1 to BR2.6 |
| BR3 | What is deleted by itself, and when | BR3.1 to BR3.11 |
| BR4 | Deleting a text that has once been public | BR4.1 to BR4.4 |
| BR5 | The policy, and requests from people | BR5.1 to BR5.7 |
| BR6 | Two faults in earlier parts | BR6.1, BR6.2 |

## Rules of Earlier Parts That Change

- **After the decision, deleting permanently:** a contributor's text that has once been public need not be archived first (BR4.1). One that was accepted but never public still must be, and so must every other article.
- **After the decision, a text that the contributor holds:** the page has a third wording, for a person without access (BR4.4), and a declined text can be read (BR4.3).
- **Decisions, which profiles are free:** one whose person has been erased is free too (BR3.7).
- **Decisions, the byline of a contributor's article:** a published article keeps its byline when the profile moves to the new row for the same person.
- **First slice, an invitation to a removed person:** the answer now has a button (BR2.4).
