# Rules: After the Decision (U5)

What this part decides, and what happens when a rule is broken. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. The rules of the first four parts still apply. Where one is changed, it says so here.

```yaml
rules:
  - id: BR1.1
    statement: "Torgny's mailbox gets an e-mail each time a text is submitted."
    category: policy
    applies_to: "OutgoingMail"
    trigger: "a record of the kind submitted"
    logic: "In Swedish: the headline, the contributor's name and a link to the submitted text in the tool. Also when a text is submitted again"
    violation: "None"
    source: "FR9.2, FR9.3, AC4.5.1"
  - id: BR1.2
    statement: "The contributor gets an e-mail when an editor has decided something about their text."
    category: policy
    applies_to: "OutgoingMail"
    trigger: "a record of the kind returned, declined, accepted, time_changed, taken_down or time_cancelled"
    logic: "Returned and declined give their own e-mail. Accepted gives published, or time_set IF the time has not come. Time_changed gives time_changed, or published IF it was published now. Taken_down and time_cancelled give not_published. It is written in the contributor's language for messages"
    violation: "None"
    source: "FR9.1, AC5.3.1, AC5.3.2, AC5.3.5"
  - id: BR1.3
    statement: "An e-mail says what has happened and where to read more, never the text or the comment."
    category: constraint
    applies_to: "OutgoingMail"
    trigger: "writing an e-mail"
    logic: "Headline, what has happened, and a link to the text in the tool. Returned and declined say that there is a comment to read. A time is given in Swedish time, and says so. Published also has the address of the article. The headline and the name are in the e-mail and never in its subject. No editor is named"
    violation: "None"
    source: "FR9.3, AC4.5.1, AC5.3.1, AC5.3.2, AC5.3.3"
  - id: BR1.4
    statement: "Nothing else gives an e-mail."
    category: policy
    applies_to: "OutgoingMail"
    trigger: "take-back, changes that are published later, an editor's save, archiving something that is already taken down, restoring, and deleting"
    logic: "Send nothing"
    violation: "None"
    source: "FR9.1, FR9.2"
  - id: BR1.5
    statement: "A person without access gets no e-mail about a text."
    category: authorization
    applies_to: "OutgoingMail"
    trigger: "a decision, and each attempt to send"
    logic: "IF the contributor's access is removed THEN put nothing in the queue. IF it is removed while an e-mail to them waits THEN give it up"
    violation: "None"
    source: "FR9.1, AC5.4.5"
  - id: BR2.1
    statement: "The e-mail is put in the queue in the same step as the decision."
    category: constraint
    applies_to: "OutgoingMail, ReviewRecord"
    trigger: "every record in BR1.1 and BR1.2"
    logic: "Both are saved or neither. One record gives at most one e-mail, so a call that is repeated gives no second one"
    violation: "The decision is not made either"
    source: "FR9.4, AC4.5.2, AC5.3.4"
  - id: BR2.2
    statement: "A decision never waits for an e-mail, and is never undone because of one."
    category: constraint
    applies_to: "OutgoingMail"
    trigger: "after the decision"
    logic: "Sending starts when the decision is saved, outside that step. IF it fails THEN the decision stands and the tool shows it"
    violation: "None"
    source: "FR9.4, AC4.5.2, AC5.3.4"
  - id: BR2.3
    statement: "An e-mail that was not sent is tried again every hour for three days."
    category: policy
    applies_to: "OutgoingMail"
    trigger: "every hour"
    logic: "Try those that wait and were not tried in the last 50 minutes, the longest since the latest attempt first. IF it is more than three days old THEN give it up"
    violation: "Given up. The tool still shows what was decided"
    source: "FR9.4, AC4.5.2, AC5.3.4"
  - id: BR2.4
    statement: "The same e-mail is not sent twice."
    category: constraint
    applies_to: "OutgoingMail"
    trigger: "every attempt"
    logic: "Only one attempt at a time can take an e-mail. Every attempt has the same key and the same content, so the mail service can refuse a copy when an answer was lost. It does so for 24 hours. A copy after that is possible and accepted"
    violation: "None"
    source: "FR9.4"
  - id: BR2.5
    statement: "A newer e-mail takes the place of an older one that still waits."
    category: state-transition
    applies_to: "OutgoingMail"
    trigger: "putting an e-mail in the queue"
    logic: "IF an e-mail about the same text to the same recipient waits and no attempt is under way THEN give the older one up. Otherwise a person could read that a text will be published after it was cancelled"
    violation: "None"
    source: "FR9.1, FR9.4"
  - id: BR2.6
    statement: "E-mails about texts have a limit of their own for each 24 hours."
    category: constraint
    applies_to: "OutgoingMail"
    trigger: "every attempt"
    logic: "IF the limit is reached THEN the e-mail waits, and that is not an attempt. The limits for e-mails with a code and for the contact form are not touched. The number is set in NFR Requirements"
    violation: "The e-mail waits for the next hour"
    source: "NFR9"
  - id: BR2.7
    statement: "The name, the address and the headline leave the queue when the e-mail is sent or given up."
    category: constraint
    applies_to: "OutgoingMail"
    trigger: "sent, given up"
    logic: "Empty them in the same step. Logs have only ids and codes"
    violation: "None"
    source: "NFR4"
  - id: BR2.8
    statement: "What is left in the queue is deleted after 30 days, and with its text."
    category: state-transition
    applies_to: "OutgoingMail"
    trigger: "every night, and when a text is deleted"
    logic: "Delete a row 30 days after it was sent or given up. IF the text is deleted THEN delete an e-mail that waits, and empty the ids of the text and the record in the other rows"
    violation: "None"
    source: "FR4.9, NFR4"
  - id: BR2.9
    statement: "The monitor is told when an e-mail has waited for more than two hours."
    category: policy
    applies_to: "OutgoingMail"
    trigger: "the check that runs twice a day"
    logic: "Answer yes or no, and nothing else. An e-mail that waits for the limit counts too. One that was given up does not wait any more"
    violation: "The monitor raises an alert without names, addresses or headlines"
    source: "FR9.4, NFR4, AC4.5.3"
  - id: BR3.1
    statement: "A published text that is taken down or archived becomes the contributor's draft, as it was last published."
    category: state-transition
    applies_to: "ContributorText, Article, ReviewRecord"
    trigger: "Avpublicera, and Arkivera"
    logic: "In one step: fill in the first time of publication if it is empty, take the article off the site, set the text to draft with the version that was public, set take_down_unseen, and add a record taken_down. The article stays with the editors"
    violation: "Everything or nothing is done"
    source: "FR8.4, AC5.4.1"
  - id: BR3.2
    statement: "A text whose time is cancelled becomes the contributor's draft, as it was accepted."
    category: state-transition
    applies_to: "ContributorText, Article, ReviewRecord, Profile"
    trigger: "Gör till utkast igen, and Arkivera, for a text with a time that has not come"
    logic: "As BR3.1, with a record time_cancelled. The first time of publication stays empty, so the text has not been public. When the profile is visible is worked out again: the earliest time that is left, or hidden if there is none. A profile that has become visible stays visible"
    violation: "Everything or nothing is done"
    source: "FR8.4, FR10.2, AC5.4.2"
  - id: BR3.3
    statement: "What counts is whether the time had passed when the database made the change."
    category: calculation
    applies_to: "ReviewRecord"
    trigger: "cancelling a time at the moment when it comes"
    logic: "IF the time had passed THEN the text has been public, and BR3.1 applies. The page says so"
    violation: "None"
    source: "FR8.4, FR11.7"
  - id: BR3.4
    statement: "Changes that an editor has saved but not published do not go along when a text is taken down."
    category: policy
    applies_to: "Article"
    trigger: "BR3.1 and BR3.2, when the editors' version differs from the public one"
    logic: "The question says so before the editor confirms. The editors' version is then replaced with the public one, as Släng ändringarna does today"
    violation: "None"
    source: "AC5.4.1, AC5.4.2, AC5.4.6"
  - id: BR3.5
    statement: "Only an accepted text, or one that was taken down and that the editors still hold, can be archived."
    category: validation
    applies_to: "Article"
    trigger: "Arkivera"
    logic: "IF the text waits THEN refuse: it is returned or declined instead. IF it is already taken down THEN archive it with no new record and no e-mail, since nothing changes for the contributor"
    violation: "state_changed"
    source: "FR7.5, AC5.4.1"
  - id: BR3.6
    statement: "The contributor is told in the tool too."
    category: policy
    applies_to: "ContributorText"
    trigger: "Mina texter"
    logic: "Show a message above the list with a link to the text, until the contributor opens it or it is published again. While the newest record is taken_down the list says Avpublicerad with the time, and while it is time_cancelled, that the time was taken away"
    violation: "None"
    source: "FR8.4, AC5.4.1, AC5.4.2"
  - id: BR3.7
    statement: "If the contributor has no access, the text stays with the editors as an ordinary draft."
    category: policy
    applies_to: "ContributorText, Article"
    trigger: "BR3.1 and BR3.2 for a contributor whose access is removed"
    logic: "The same change, without an e-mail, and without a label or words about the contributor. The editors hold it for as long as they want. The automatic deletion in the last part must leave out an accepted text that the editors hold. IF the access is given back THEN it is the contributor's unchanged draft"
    violation: "None"
    source: "FR11.3, AC5.4.5"
  - id: BR4.1
    statement: "Until the contributor has saved a change, an editor can work with a text that was taken down and publish it again."
    category: authorization
    applies_to: "Article"
    trigger: "save, publish and set a time for a draft that the editors hold"
    logic: "The same functions and checks as for an accepted text. The name and the label are still protected. Publishing accepts the text again, with a record accepted and an e-mail. Returning and declining are not possible, since the contributor already has it"
    violation: "state_changed"
    source: "FR8.4, AC5.4.6"
  - id: BR4.2
    statement: "What an editor saves in such a text reaches the contributor's draft at once."
    category: state-transition
    applies_to: "ContributorText"
    trigger: "an editor saves a draft that the editors hold"
    logic: "Copy the content as a new revision and set changed_by_editor. IF the contributor has the text open THEN their next save answers conflict, as today"
    violation: "None"
    source: "FR7.6, FR8.4"
  - id: BR4.3
    statement: "The contributor's first saved change closes the text to editors."
    category: state-transition
    applies_to: "Article"
    trigger: "the contributor saves a draft that the editors hold"
    logic: "IF the save changes something THEN the contributor holds the article from the same step. A save that changes nothing closes nothing. From then on no function gives or changes the text for an editor, until it is submitted"
    violation: "An editor gets: the contributor is working with the text"
    source: "FR8.4, AC5.4.6"
  - id: BR4.4
    statement: "An archived text leaves the archive when its contributor goes on with it."
    category: state-transition
    applies_to: "Article"
    trigger: "the contributor's first saved change, or submitting"
    logic: "Take it out of the archive in the same step and record that, without naming an editor. Until then an editor can restore it as today"
    violation: "Restoring answers state_changed when the contributor holds the text"
    source: "FR8.4, AC5.4.1, AC5.4.6"
  - id: BR4.5
    statement: "If two people act at once, the first counts."
    category: constraint
    applies_to: "Article, ContributorText"
    trigger: "every step in BR3, BR4 and BR5"
    logic: "Lock the article, then the text, then the contributor, and then look at the state and the revision. Saving by a contributor follows the same order from now on"
    violation: "conflict or state_changed, with what happened. What was not saved stays on the page and can be copied"
    source: "FR7.8, AC5.4.6"
  - id: BR4.6
    statement: "A text that is submitted and published again keeps its address."
    category: constraint
    applies_to: "Article"
    trigger: "submitting and publishing a text that was taken down"
    logic: "It goes into the article it has, which keeps its address, format, sections and first time of publication. The contributor can submit it without changing it. An address that has been public can never be changed. After a cancelled time, only an editor can change it, as for every article that has not been public"
    violation: "None"
    source: "FR8.1, FR8.4, AC5.4.3"
  - id: BR4.7
    statement: "A text that has been accepted stays in the editors' list of articles, whoever has it."
    category: policy
    applies_to: "Article"
    trigger: "the list of articles"
    logic: "Show the state Utkast and a label: Hos skribenten, inte ändrad; Skribenten arbetar med texten; Returnerad; Avböjd; or Väntar på beslut. IF the contributor holds it THEN the headline is the last one that editors had. It can be chosen nowhere else, for example as a related article or a translation"
    violation: "None"
    source: "FR8.4, AC5.4.6"
  - id: BR4.8
    statement: "Editors cannot read a text that the contributor holds."
    category: authorization
    applies_to: "Article"
    trigger: "opening it from the list or by its address"
    logic: "Show the headline that editors last had, the contributor's name and the earlier decisions. Never the text or its pictures"
    violation: "The same page, also for a direct call: no text is given"
    source: "FR4.10, AC5.4.6"
  - id: BR5.1
    statement: "When an administrator deletes an article permanently, the contributor's text goes too."
    category: state-transition
    applies_to: "ContributorText, Article, ReviewRecord, OutgoingMail, Picture"
    trigger: "Radera permanent"
    logic: "In one step delete what is deleted today, the contributor's copy and the records. The question says that the text disappears for the contributor too, IF they have access. In this part it must be archived first, as other articles. The last part opens the other states with the same deletion, also when there are changes that were not submitted"
    violation: "not_allowed, not_archived or state_changed. Nothing is deleted"
    source: "FR11.7, AC5.4.4"
  - id: BR5.2
    statement: "A contributor can delete a draft whose time was cancelled, because it has never been public."
    category: state-transition
    applies_to: "ContributorText, Article"
    trigger: "Radera, for a draft that the editors still hold"
    logic: "The rules for deleting in the part before apply, also when the article is archived. IF an editor has the text open THEN the next thing they do says that it is gone"
    violation: "once_public, IF readers have been able to open it"
    source: "FR4.9, FR11.7"
  - id: BR5.3
    statement: "Pictures that editors added to a deleted text are deleted too, if nothing else uses them."
    category: state-transition
    applies_to: "Picture, Article"
    trigger: "a contributor deletes a text"
    logic: "List the files in Torgny's open storage that only this text used, with the same check as when an article is deleted permanently. The nightly cleaning deletes the files on the list. IF a file is used in another article, a kept version, a profile or an ad THEN it stays"
    violation: "The file stays on the list until the next night"
    source: "FR5.5, AC2.5.1"
  - id: BR5.4
    statement: "The words before declining say whether the text will be deleted."
    category: policy
    applies_to: "ContributorText"
    trigger: "Avböj"
    logic: "IF the text has once been public THEN say that it is kept. Otherwise say that it is deleted after 12 months"
    violation: "None"
    source: "FR11.1, FR11.7, NFR6"
```

## Summary

| Group | About | Rules |
|---|---|---|
| BR1 | Who gets which e-mail, and what it says | BR1.1 to BR1.5 |
| BR2 | The queue | BR2.1 to BR2.9 |
| BR3 | Taking down, archiving and cancelling a time | BR3.1 to BR3.7 |
| BR4 | Going on with a text that was taken down | BR4.1 to BR4.8 |
| BR5 | Deleting and declining | BR5.1 to BR5.4 |

## Rules of Earlier Parts That Change

- **Decisions, who holds a text:** a draft that was taken down is held by the editors until the contributor saves a change (BR4.3). It is the only state in which both can act.
- **Decisions, accepting:** a draft that the editors hold can also be accepted (BR4.1). It is recorded as `accepted` and not as a changed time.
- **Decisions, what had to wait for this part:** no longer applies. `not_yet` is never answered.
- **Decisions, the list of articles:** a text that has been accepted stays in the list also when the contributor holds it (BR4.7).
- **Pictures, deleting:** a draft that the editors hold can be deleted by the contributor, if it has never been public (BR5.2).
- **Pictures, everything goes:** also e-mails that wait (BR2.8) and pictures that editors added (BR5.3).
