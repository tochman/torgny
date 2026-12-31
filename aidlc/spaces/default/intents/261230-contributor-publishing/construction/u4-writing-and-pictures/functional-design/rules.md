# Rules: Writing and Pictures (U4)

What this part decides, and what happens when a rule is broken. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. The rules of the first three parts still apply. Where one is changed, it says so here.

```yaml
rules:
  - id: BR1.1
    statement: "A contributor can add a JPEG, PNG or WebP file of at most 10 MB, as the main picture or in the text."
    category: validation
    applies_to: "Picture"
    trigger: "choosing a file"
    logic: "The same check as in the editors' tool. IF the type is another, the file is larger, or it cannot be read THEN send nothing"
    violation: "Why it cannot be used, at the field. The picture that was there and everything that is written stay"
    source: "FR5.1, AC2.3.1, AC2.3.2"
  - id: BR1.2
    statement: "Only the picture itself leaves the contributor's computer."
    category: constraint
    applies_to: "Picture"
    trigger: "before a file is sent"
    logic: "The page scales the picture down and draws it again, as today, and sends the new file. Position, camera and other hidden information are not in it. IF it cannot be drawn THEN send nothing"
    violation: "The picture cannot be used, with the reason"
    source: "FR5.1, AC2.3.3"
  - id: BR1.3
    statement: "A picture can be added only to a draft or returned text of one's own."
    category: authorization
    applies_to: "Picture"
    trigger: "every upload"
    logic: "The storage asks the database: the text exists, it is the person's own, its state is draft or returned, the person has access and has accepted the terms, and the file is a JPEG or WebP of at most 5 MB with a name of the right form. Nobody can replace or delete a file"
    violation: "Refused. The page says why, and what is written stays"
    source: "FR4.10, FR5.1, NFR1"
  - id: BR1.4
    statement: "A text that has never been saved is saved before its first picture is sent."
    category: policy
    applies_to: "ContributorText, Picture"
    trigger: "adding a picture to a new text"
    logic: "Save the draft as it is, also when it is empty. IF that works THEN send the picture. The page says that the text was saved"
    violation: "The same message as when a save fails. The picture is not sent"
    source: "AC2.3.1"
  - id: BR1.5
    statement: "A picture can have a description, a caption and the name of who took it."
    category: policy
    applies_to: "ContributorText"
    trigger: "adding a picture"
    logic: "The same fields as in the editors' tool. Pictures from Wikimedia Commons and help from AI are not offered"
    violation: "None"
    source: "FR5.2, AC2.3.4"
  - id: BR2.1
    statement: "Who may open a picture is decided each time somebody asks."
    category: authorization
    applies_to: "Picture"
    trigger: "every request for a picture"
    logic: "IF none of BR2.2, BR2.3 and BR2.4 allows it THEN refuse. Knowing the address gives no right"
    violation: "The same answer as for a picture that does not exist"
    source: "FR5.3, AC2.3.5, NFR1, NFR2"
  - id: BR2.2
    statement: "Contributors can open the pictures in their own texts, whatever the state."
    category: authorization
    applies_to: "Picture"
    trigger: "a signed-in contributor asks"
    logic: "IF the text is the person's own and the person has access THEN allow it"
    violation: "BR2.1"
    source: "FR5.3, AC2.3.5"
  - id: BR2.3
    statement: "Editors can open the pictures of a text while they hold it."
    category: authorization
    applies_to: "Picture"
    trigger: "a signed-in editor asks"
    logic: "IF the editors hold the article with the same id, and the picture is used in the submitted, working, public or a kept version THEN allow it. A picture that the contributor added and removed again before submitting is never allowed"
    violation: "BR2.1"
    source: "FR5.3, FR4.10, AC2.3.5, AC4.1.2"
  - id: BR2.4
    statement: "Readers can open a picture when the article with the same id is public right now and uses it."
    category: authorization
    applies_to: "Picture"
    trigger: "anybody asks, without signing in"
    logic: "Look at the public version and its time of publication. A set time that has not come, a text that is taken down or archived, and a picture that is only in unpublished changes all give no right. IF the text is taken down THEN its pictures close with it. A copy that is saved near the reader may remain for a short time, which the NFR stages set"
    violation: "BR2.1"
    source: "FR5.3, FR5.4, AC2.3.6, AC5.4.1, NFR2"
  - id: BR2.5
    statement: "A picture that an editor removed before publication never becomes public."
    category: constraint
    applies_to: "Picture"
    trigger: "publishing"
    logic: "Follows from BR2.4: the public version does not use it"
    violation: "BR2.1"
    source: "FR5.4, AC2.3.6"
  - id: BR2.6
    statement: "A contributor's picture is shown only with its own text."
    category: validation
    applies_to: "Article, Profile"
    trigger: "publishing any article, and saving a profile"
    logic: "IF a version uses an address under /bilder/ whose text is not the article's own id THEN it is a problem. A profile can never use such an address"
    violation: "problems: the picture belongs to another text. Upload it here instead"
    source: "FR5.3, NFR2"
  - id: BR3.1
    statement: "Every picture in a submitted text has a description."
    category: validation
    applies_to: "ContributorText"
    trigger: "submitting"
    logic: "IF the main picture or a picture in the text has no description THEN save the draft and do not submit. A draft can be saved without descriptions"
    violation: "Which picture it is, at the main picture or at the text"
    source: "FR5.2, FR6.1, AC3.1.1"
  - id: BR3.2
    statement: "A submitted text uses only pictures of its own, or pictures that an editor put in it."
    category: validation
    applies_to: "ContributorText"
    trigger: "submitting"
    logic: "Allow an address of this text whose file exists, and an address that the article already has from the editors. IF it is any other address, also on another site, THEN do not submit"
    violation: "The picture cannot be used. Remove it and upload it again"
    source: "FR5.1, NFR1, NFR2"
  - id: BR3.3
    statement: "Pictures follow the text when it changes hands."
    category: state-transition
    applies_to: "ContributorText, Article"
    trigger: "submit, take back, return, decline and accept"
    logic: "Copy the addresses, descriptions, captions and photographers with the text, as decided before. The files stay where they are"
    violation: "None"
    source: "FR7.2, FR7.6, AC4.1.2"
  - id: BR4.1
    statement: "Contributors see all their own texts, and no others."
    category: authorization
    applies_to: "ContributorText"
    trigger: "Mina texter"
    logic: "Give headline, language, state and what happened last and when. The one that changed last is first. Never give anything about another person's texts"
    violation: "None"
    source: "FR4.8, FR4.10, AC2.2.1, AC2.2.3, AC2.2.4"
  - id: BR4.2
    statement: "Every text has exactly one of six states, in words."
    category: calculation
    applies_to: "ContributorText"
    trigger: "every list and page with a text"
    logic: "Draft, waiting, returned or declined as stored. An accepted text is scheduled until its time has come and published after that"
    violation: "None"
    source: "FR4.8, AC2.2.2"
  - id: BR4.3
    statement: "A scheduled text says when it becomes public. A published one leads to the site."
    category: policy
    applies_to: "ContributorText"
    trigger: "the list and the page for reading"
    logic: "Give the time in Swedish time, or the article's address as it is now. Both pages for reading show the address to Torgny for changes, and neither has a form"
    violation: "A save is refused with state_changed"
    source: "FR8.2, AC2.2.5, AC2.2.6"
  - id: BR4.4
    statement: "A declined text says which day it is deleted."
    category: calculation
    applies_to: "ContributorText"
    trigger: "the list and the page for reading"
    logic: "12 months after the decision. IF the text has once been public THEN it is kept and says no day. The deletion itself is built in the last part"
    violation: "None"
    source: "FR11.1, FR11.7"
  - id: BR5.1
    statement: "The preview shows the text as readers will see it, also what is not saved."
    category: policy
    applies_to: "ContributorText"
    trigger: "Förhandsgranska"
    logic: "Show what is on the page now, with the same part that shows the article to readers: pictures, the contributor's name, language, the suggested format and the label SKRIBENT. IF the profile is hidden THEN the name is no link"
    violation: "None. A missing headline is said in its place"
    source: "FR4.7, AC2.4.1, AC2.4.2"
  - id: BR5.2
    statement: "The preview has no address of its own."
    category: constraint
    applies_to: "ContributorText"
    trigger: "opening the preview"
    logic: "It is shown in place of the form. Nothing is saved or sent, and the browser's address does not change. Its pictures are fetched with the person's sign-in"
    violation: "None"
    source: "AC2.4.3"
  - id: BR6.1
    statement: "A contributor can delete a draft or returned text that has never been public."
    category: state-transition
    applies_to: "ContributorText"
    trigger: "Radera, after the question is answered with yes"
    logic: "Lock in the same order as for a decision, and look at the state again. IF it is a draft or returned, has never been public, and the revision is the newest THEN delete it (BR6.2). New terms do not have to be accepted first"
    violation: "state_changed, once_public, conflict or not_found. Nothing is deleted"
    source: "FR4.9, AC2.5.1, AC2.5.2, AC2.5.3"
  - id: BR6.2
    statement: "Everything about a deleted text goes in one step."
    category: state-transition
    applies_to: "ContributorText, Article, ReviewRecord, Picture"
    trigger: "deleting a text"
    logic: "Delete the contributor's copy, the editors' article with its kept versions and record, and the decisions with their comments. No headline or name is kept anywhere. From that moment nobody can open the pictures, since their text is gone. The files are deleted by BR6.5"
    violation: "Everything or nothing is deleted"
    source: "FR4.9, FR5.5, AC2.5.1"
  - id: BR6.3
    statement: "A text that has once been public is never deleted by the contributor."
    category: policy
    applies_to: "ContributorText"
    trigger: "the page for writing and reading, and a direct call"
    logic: "IF readers have been able to open the text at some time THEN show whom to write to in place of Radera. The part after the decision must keep this fact when it takes a text down"
    violation: "once_public"
    source: "FR4.9, FR11.7, AC2.5.3"
  - id: BR6.4
    statement: "A deletion whose answer was lost is not a failure."
    category: constraint
    applies_to: "ContributorText"
    trigger: "no answer to a deletion"
    logic: "The page asks for the text again. IF it is gone THEN it was deleted. An open page with a deleted text can neither save nor submit it, and what is written there can be copied"
    violation: "not_found"
    source: "NFR7"
  - id: BR6.5
    statement: "Files that nothing uses are deleted every night."
    category: state-transition
    applies_to: "Picture"
    trigger: "every night"
    logic: "Delete a file IF its text is gone, or IF it is more than 24 hours old and its address is nowhere in the contributor's copy or in any version of the article. IF the database cannot say this for sure THEN delete nothing. A run can be repeated without harm, and remembers when it last succeeded"
    violation: "The file stays until the next night, still closed"
    source: "FR5.5, AC2.5.1"
  - id: BR7.1
    statement: "A contributor's text is never sent to the AI service."
    category: constraint
    applies_to: "Article"
    trigger: "suggesting search words for pictures"
    logic: "IF the article comes from a contributor THEN give no headline and no introduction. The search for pictures works, with words that the editor writes"
    violation: "The same message as when there is nothing to suggest from"
    source: "NFR4"
  - id: BR7.2
    statement: "A contributor who got the wrong profile can get another, until a text has been accepted."
    category: policy
    applies_to: "Contributor, Profile"
    trigger: "Ändra profil for a person who has a profile"
    logic: "Offer to choose another free profile or write a new one. The database already allows it, and refuses it once a text has been accepted"
    violation: "has_texts, as before"
    source: "AC5.2.3"
```

## Summary

| Group | About | Rules |
|---|---|---|
| BR1 | Adding a picture | BR1.1 to BR1.5 |
| BR2 | Who may open a picture | BR2.1 to BR2.6 |
| BR3 | Pictures in a submitted text | BR3.1 to BR3.3 |
| BR4 | The list, and texts to read | BR4.1 to BR4.4 |
| BR5 | The preview | BR5.1 and BR5.2 |
| BR6 | Deleting | BR6.1 to BR6.5 |
| BR7 | Two corrections to the part before | BR7.1 and BR7.2 |

## Rules of Earlier Parts That Change

- **First slice, submitting:** pictures were refused. Now BR3.1 and BR3.2 say which are allowed.
- **Decisions, records:** a deleted text also leaves "Inte längre här", since its record is gone (BR6.2).
- **Decisions, the protection in the database:** a contributor's article could not be deleted at all. Now the contributor's own deletion can do it. Editors still cannot, until the part after the decision.
