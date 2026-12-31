# Rules: Decisions (U3)

What this part decides, and what happens when a rule is broken. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. The rules of the first two parts still apply. Where one is changed, it says so here.

```yaml
rules:
  - id: BR1.1
    statement: "Either the editors or the contributor hold a text, never both."
    category: constraint
    applies_to: "Article, ContributorText"
    trigger: "every reading and every change by an editor"
    logic: "The editors hold a text that is waiting or accepted. The contributor holds one that is a draft or returned. Nobody can change a declined one. IF the editors do not hold it THEN every function that reads or changes an article answers as if it did not exist, except the records (BR3.3)"
    violation: "not_found, or state_changed with what has happened when the editor had it open"
    source: "FR4.10, FR7.7, AC4.1.4, AC4.4.3"
  - id: BR1.2
    statement: "A text that goes back carries what the editors have saved in it."
    category: state-transition
    applies_to: "ContributorText"
    trigger: "return, take-back and decline"
    logic: "Copy language, headline, introduction, text and main picture from the article to the contributor's copy, as a new revision. The suggested format and section stay as the contributor wrote them. changed_by_editor is true IF any of the copied fields differed"
    violation: "None"
    source: "FR7.6, AC3.2.2, AC4.3.3"
  - id: BR1.3
    statement: "The first of two people counts."
    category: constraint
    applies_to: "Article, ContributorText"
    trigger: "every decision, take-back, save and submission"
    logic: "Lock the article, then the text, then the contributor, and then look at the state. IF it is no longer the state that the step needs THEN change nothing"
    violation: "state_changed, with what was done, by whom and when. A contributor is told that it was an editor, but not which"
    source: "FR6.3, FR7.8, AC3.2.3, AC4.2.5"
  - id: BR1.4
    statement: "The same call sent twice has one effect."
    category: constraint
    applies_to: "ReviewRecord"
    trigger: "return, decline and take-back after a lost answer"
    logic: "IF the text is already in the state that the call asks for, and the newest record is the same step by the same person, with the same comment if it has one, THEN answer as the first time and add nothing"
    violation: "None"
    source: "FR6.4, NFR7"
  - id: BR1.5
    statement: "A text that is submitted again goes into the article it already has."
    category: state-transition
    applies_to: "Article"
    trigger: "submitting a draft or a returned text that has an article"
    logic: "Copy the content to the article, as a new revision. Keep its address, format, sections and other details that editors have chosen. The editors hold it again, and changed_by_editor becomes false"
    violation: "The checks of the first slice apply"
    source: "FR6.1, AC4.3.4"
  - id: BR1.6
    statement: "A text waits from the time it was last submitted."
    category: calculation
    applies_to: "ReviewRecord"
    trigger: "showing what waits"
    logic: "Sort by the newest submission, the oldest first. IF there is more than one submission THEN it is marked as submitted again. IF nothing waits THEN the list says so"
    violation: "None"
    source: "FR7.1, AC4.1.1, AC4.1.3, AC4.3.4"
  - id: BR2.1
    statement: "An editor can change everything in a text that waits, except whose it is."
    category: authorization
    applies_to: "Article"
    trigger: "saving"
    logic: "Saving works as for any article. IF the byline is changed to anything but the contributor's own profile, or the label is changed, THEN save nothing. The contributor sees nothing of a save until the text comes back or is accepted"
    violation: "contributor_protected"
    source: "FR7.2, FR7.4, AC4.2.1, AC4.2.4"
  - id: BR2.2
    statement: "Returning and declining need a comment."
    category: validation
    applies_to: "ReviewRecord"
    trigger: "return and decline"
    logic: "Remove space at both ends. The comment is 1 to 2 000 characters"
    violation: "comment_missing. An empty or too long comment is said at the field, and nothing is sent"
    source: "FR7.5, AC4.3.2, AC4.4.2"
  - id: BR2.3
    statement: "An editor decides about the version they have seen."
    category: validation
    applies_to: "Article"
    trigger: "return, decline, publish and set a time"
    logic: "IF the revision is not the newest THEN decide nothing"
    violation: "conflict, as today"
    source: "FR7.8, AC4.2.5"
  - id: BR2.4
    statement: "Returning gives the text to the contributor, who can change it and submit it again."
    category: state-transition
    applies_to: "ContributorText"
    trigger: "return"
    logic: "IF the text waits THEN copy it back (BR1.2), set the state to returned, close the article and add a record with the comment"
    violation: "state_changed"
    source: "FR7.5, AC4.3.1"
  - id: BR2.5
    statement: "Declining is final."
    category: state-transition
    applies_to: "ContributorText"
    trigger: "decline"
    logic: "IF the text waits THEN copy it back (BR1.2), set the state to declined, close the article and add a record with the comment. No step leads from declined"
    violation: "state_changed"
    source: "FR7.5, FR7.7, AC4.4.1, AC4.4.3"
  - id: BR2.6
    statement: "A contributor's text is published with the same function and the same checks as every article."
    category: validation
    applies_to: "Article"
    trigger: "publish, set a time, and publish changes"
    logic: "Today's checks, and one more: a byline that is missing is said as a missing profile. IF there is any problem THEN nothing becomes public"
    violation: "problems, each with its field"
    source: "FR7.3, AC4.2.2, AC4.2.3"
  - id: BR2.7
    statement: "A text is accepted when it is published or given a time for the first time."
    category: state-transition
    applies_to: "ContributorText, Article, Profile"
    trigger: "publish or set a time for a text that waits"
    logic: "In the same step: set the state to accepted, set accepted_at, copy the published version to the contributor's copy, add a record with the time, and set when the profile is visible (BR4.3). changed_by_editor is not used for an accepted text"
    violation: "Everything or nothing is done"
    source: "FR7.3, FR7.10, AC4.2.2, AC5.2.2"
  - id: BR2.8
    statement: "A new time for an accepted text that is not public yet is recorded."
    category: state-transition
    applies_to: "ReviewRecord, Profile"
    trigger: "changing the time, or publishing now something that had a time"
    logic: "Add a record time_changed with the new time, and set when the profile is visible again (BR4.3)"
    violation: "None"
    source: "FR7.9, AC4.2.6"
  - id: BR2.9
    statement: "Changes that are published later reach the contributor's copy, without a new decision."
    category: state-transition
    applies_to: "ContributorText"
    trigger: "publishing changes in an accepted text"
    logic: "Copy the published version to the contributor's copy. Add no record. Corrections and dates work as for every article"
    violation: "None"
    source: "FR8.3, FR7.10, AC4.2.7"
  - id: BR2.10
    statement: "Taking down, cancelling a time, archiving and deleting a contributor's text wait for the part after the decision."
    category: policy
    applies_to: "Article"
    trigger: "unpublish, archive and delete"
    logic: "IF the article comes from a contributor THEN change nothing"
    violation: "not_yet, with a message. U5 replaces this rule before anything is released"
    source: "FR8.4"
  - id: BR3.1
    statement: "Every submission and decision has a record."
    category: constraint
    applies_to: "ReviewRecord"
    trigger: "submit, take back, return, decline, accept and change the time"
    logic: "Add the record in the same step as the change, with who, when, what, the headline, and the comment or the time"
    violation: "The change is not made"
    source: "FR7.9, AC4.2.6"
  - id: BR3.2
    statement: "The contributor never learns which editor it was."
    category: authorization
    applies_to: "ReviewRecord"
    trigger: "the contributor reads the records"
    logic: "Give kind, time, comment and time of publication. For an editor's step, give no name"
    violation: "None"
    source: "AC3.2.3, AC4.3.1, AC4.4.1"
  - id: BR3.3
    statement: "Editors can see that a text existed and what was decided, but not what it says now."
    category: authorization
    applies_to: "ReviewRecord"
    trigger: "Inte längre här, and Visa besluten"
    logic: "List the texts whose newest record is returned, declined or taken back and at most 12 months old, the newest first, 20 at a time. Give the contributor's name, the headline in that record, and the records. Never give the text"
    violation: "None"
    source: "AC4.1.4"
  - id: BR3.4
    statement: "A contributor's article is in the ordinary list only when it has been accepted."
    category: constraint
    applies_to: "Article"
    trigger: "the editors' list of articles, and every other place where an editor chooses among articles"
    logic: "IF the article comes from a contributor and accepted_at is empty THEN leave it out"
    violation: "None"
    source: "FR7.1, AC4.1.1"
  - id: BR3.5
    statement: "A contributor can take back a text until an editor has decided."
    category: state-transition
    applies_to: "ContributorText"
    trigger: "take back"
    logic: "IF the text waits THEN copy it back (BR1.2), set the state to draft, close the article and add a record. New terms do not have to be accepted first, since nothing is given to Torgny"
    violation: "state_changed, with the text as it is now and what was decided"
    source: "FR6.2, FR6.3, AC3.2.1, AC3.2.3"
  - id: BR3.6
    statement: "Nothing an editor does changes a text that the contributor holds."
    category: constraint
    applies_to: "ContributorText"
    trigger: "an editor saves or decides after a take-back"
    logic: "BR1.1 and BR1.3. What the editor had not saved stays on the page and can be copied"
    violation: "state_changed"
    source: "AC3.2.4, AC4.2.5"
  - id: BR4.1
    statement: "A profile is visible from a time. Without one it is hidden."
    category: authorization
    applies_to: "Profile"
    trigger: "every public reading"
    logic: "Give a profile only IF visible_from is set and has passed. This applies to pages, lists, search, shared links and direct calls, also in functions that read with the owner's rights"
    violation: "The same answer as for a profile that does not exist"
    source: "FR1.3, AC5.2.1"
  - id: BR4.2
    statement: "A profile that is written for a contributor is hidden. One that is added in the ordinary way is visible at once."
    category: state-transition
    applies_to: "Profile, Contributor"
    trigger: "saving a new profile"
    logic: "IF it is written for a contributor THEN save it hidden and connect it to them in the same step (BR4.4), otherwise set visible_from to now. Profiles that exist when this is released are visible"
    violation: "The same checks as today for every profile"
    source: "AC5.2.1"
  - id: BR4.3
    statement: "The profile becomes visible together with the contributor's first public text."
    category: calculation
    applies_to: "Profile"
    trigger: "accepting, changing a time, and connecting a profile"
    logic: "IF visible_from has not passed THEN set it to the earliest time of publication among the contributor's public texts and those that have a time, or to empty if there are none. A time that has passed is never changed"
    violation: "None"
    source: "FR7.4, AC5.2.2"
  - id: BR4.4
    statement: "A profile belongs to at most one contributor, and never to the editorial desk and a contributor."
    category: validation
    applies_to: "Contributor, Profile"
    trigger: "connecting a profile"
    logic: "IF the profile is Torgny's own, or another contributor has it, THEN connect nothing. IF this contributor has another profile and any accepted text THEN connect nothing. The same connection again answers as the first time"
    violation: "profile_taken, or has_texts"
    source: "AC5.2.3, AC5.2.4"
  - id: BR4.5
    statement: "Connecting a profile gives the byline to the texts that lack it."
    category: state-transition
    applies_to: "Article"
    trigger: "connecting a profile, and submitting"
    logic: "Set the byline of all the contributor's articles that are not accepted to the connected profile, whoever holds them. A text that is submitted later gets it from the start. The profile's earlier articles and address are not changed"
    violation: "None"
    source: "FR7.4, AC4.2.3, AC5.2.3"
  - id: BR4.6
    statement: "A hidden profile cannot be the byline of an article that does not come from its contributor."
    category: validation
    applies_to: "Article"
    trigger: "saving and publishing an ordinary article"
    logic: "IF the profile is hidden THEN it cannot be chosen, and the check before publication says so"
    violation: "problems, at the byline"
    source: "AC5.2.1"
  - id: BR4.7
    statement: "The name in the profile is the byline, and the address and the account are never public."
    category: constraint
    applies_to: "Profile, Contributor"
    trigger: "every public answer"
    logic: "The name in Contributor is used only in the tool and in e-mails to the person. No public function reads from Contributor"
    violation: "None"
    source: "FR1.3, AC5.2.5"
  - id: BR5.1
    statement: "Readers always see who wrote a contributor's text, and that it comes from a contributor."
    category: constraint
    applies_to: "Article"
    trigger: "every public page and list with articles"
    logic: "Show name, link to the profile and the label SKRIBENT, as today for other articles by contributors. The language works as for every article"
    violation: "None"
    source: "FR7.4, FR8.1, AC5.1.1, AC5.1.2"
  - id: BR5.2
    statement: "Readers need no account and load nothing of the tool."
    category: constraint
    applies_to: "public pages"
    trigger: "every public page"
    logic: "As today. A test fails if a public page loads code from the tool"
    violation: "A test fails"
    source: "NFR8, AC5.1.3"
  - id: BR5.3
    statement: "The e-mail to an invited person who has an account sends them to Torgny if they cannot sign in."
    category: policy
    applies_to: "the invitation e-mail"
    trigger: "an invitation to somebody who has an account"
    logic: "Say: write to Torgny if you cannot sign in. Do not name the link for a forgotten password, which works only after the terms are accepted. This also covers an account whose address was never confirmed"
    violation: "None"
    source: "FR1.6, FR2.4"
```

## Summary

| Group | About | Rules |
|---|---|---|
| BR1 | Who holds a text, and what is copied | BR1.1 to BR1.6 |
| BR2 | The editor's decision | BR2.1 to BR2.10 |
| BR3 | Records, lists and taking back | BR3.1 to BR3.6 |
| BR4 | Profiles | BR4.1 to BR4.7 |
| BR5 | What readers see, and a corrected e-mail | BR5.1 to BR5.3 |

## Rules of Earlier Parts That Change

- **First slice, submitting:** a returned text can also be submitted, and a text that already has an article goes into it (BR1.5).
- **First slice, closed articles:** a contributor's article is no longer closed to editors all the time, only when they do not hold it (BR1.1).
- **First slice, saving:** a returned text can be saved too. It stays returned until it is submitted.
