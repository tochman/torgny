# Rules: First Slice (U1)

What the first slice decides, and what happens when a rule is broken. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`.

```yaml
rules:
  - id: BR1.1
    statement: "Only an editor can invite, send again or see the list of access."
    category: authorization
    applies_to: "Contributor"
    trigger: "every call"
    logic: "IF the caller is not an editor right now THEN refuse before anything is looked up"
    violation: "Refused: 401 without a sign-in, 403 with one"
    source: "FR1.1, NFR1"
  - id: BR1.2
    statement: "An invitation needs a name, a valid e-mail address and a language."
    category: validation
    applies_to: "Contributor"
    trigger: "inviting"
    logic: "Trim the fields and put the address in lower case. IF the name is empty or over 200 characters, the address is not valid or over 254, or the language is not sv or en THEN refuse"
    violation: "The field is named, and what was filled in stays"
    source: "FR1.1"
  - id: BR1.3
    statement: "An address belongs to at most one contributor, whatever the case of its letters."
    category: constraint
    applies_to: "Contributor"
    trigger: "inviting"
    logic: "IF a contributor has the address THEN create nothing. Answer already_invited, already_active or was_removed, with id, name and the date of the state"
    violation: "The name is shown at the field"
    source: "FR1.5, AC1.1.2"
  - id: BR1.4
    statement: "An editor's address cannot be invited."
    category: constraint
    applies_to: "Contributor"
    trigger: "inviting"
    logic: "IF the address belongs to an account that is an editor now THEN answer is_editor and create nothing"
    violation: "\"Adressen tillhör en redaktör, som redan kan skriva i redaktionen.\""
    source: "FR1.7"
  - id: BR1.5
    statement: "The same invitation sent twice invites once."
    category: policy
    applies_to: "Contributor"
    trigger: "a repeated call"
    logic: "IF a contributor with the same id and address exists THEN create nothing new. IF its e-mail was sent THEN answer sent without a second e-mail, OTHERWISE try to send again"
    violation: "An id that is used for another address is refused as a wrong request"
    source: "FR1.5, FR6.4"
  - id: BR1.6
    statement: "The person is saved before the e-mail is sent, and the editor sees whether it was sent."
    category: policy
    applies_to: "Contributor, AccessLink"
    trigger: "inviting, sending again"
    logic: "Save the contributor and the link together. Then send. IF the mail service takes it THEN set last_sent_at and answer sent, OTHERWISE answer not_sent"
    violation: "The person is listed as \"Inbjudan är inte skickad\" with \"Försök igen\""
    source: "AC1.1.5"
  - id: BR1.7
    statement: "Sending again makes a new link and stops the earlier one at once."
    category: policy
    applies_to: "AccessLink"
    trigger: "sending again"
    logic: "IF the person is invited and not removed THEN stop every open link and make a new one, OTHERWISE answer state_changed"
    violation: "The list is fetched again and shows the state now"
    source: "FR1.3, AC1.1.4"
  - id: BR1.8
    statement: "E-mails with a code have a limit for each 24 hours, of their own."
    category: constraint
    applies_to: "CodeMailCount"
    trigger: "before sending"
    logic: "Take one lock and count. IF the number for 24 hours is reached THEN send nothing and answer limit, OTHERWISE count this attempt and send"
    violation: "\"Gränsen för mejl är nådd. Försök igen senare.\" The invitation is saved as not sent"
    source: "NFR9"
  - id: BR1.9
    statement: "The e-mail says what the person is invited to, that the link is valid for 7 days, where the terms are, and that it can be ignored."
    category: policy
    applies_to: "AccessLink"
    trigger: "sending"
    logic: "Fixed text in the chosen language. Only the name and the link are filled in, as plain text"
    violation: "None. It cannot be broken by the person"
    source: "FR1.2, AC1.2.4"
  - id: BR2.1
    statement: "A link works for 7 days, once, and only if it is the newest and the person still has the invitation."
    category: constraint
    applies_to: "AccessLink"
    trigger: "opening, using"
    logic: "IF the fingerprint is unknown, or the link is used, stopped or past valid_until, or the contributor is removed THEN answer invalid. The same answer for all of them"
    violation: "\"Länken fungerar inte längre\", and how to get a new one"
    source: "FR1.3, AC1.2.3"
  - id: BR2.2
    statement: "Opening a link does not use it up."
    category: policy
    applies_to: "AccessLink"
    trigger: "opening"
    logic: "Answer that it is an invitation, and nothing about the person"
    violation: "None. It cannot be broken by the person"
    source: "AC1.2.1"
  - id: BR2.3
    statement: "A password has 12 to 72 characters."
    category: validation
    applies_to: "AccessLink"
    trigger: "using"
    logic: "IF shorter than 12 characters THEN refuse as too_short. IF longer than 72 bytes THEN refuse as too_long. IF the sign-in service refuses it as common THEN refuse as too_common"
    violation: "What is missing is shown at the field, and the link still works"
    source: "AC1.2.1, AC1.2.2"
  - id: BR2.4
    statement: "Only one use of a link runs at a time."
    category: constraint
    applies_to: "AccessLink"
    trigger: "using"
    logic: "IF the link is reserved by another call THEN answer busy, OTHERWISE reserve it for 60 seconds. Release it when the password is refused or a step fails"
    violation: "\"Vi arbetar redan med det. Försök igen om en minut.\""
    source: "AC1.2.2"
  - id: BR2.5
    statement: "An invitation never changes an account that somebody already has."
    category: authorization
    applies_to: "Contributor, account"
    trigger: "using"
    logic: "IF the address has an account that does not carry this contributor's mark THEN change nothing and answer account_exists"
    violation: "The page asks the person to sign in. U2 builds what happens then"
    source: "FR1.6, NFR3"
  - id: BR2.6
    statement: "An account made for Torgny carries the contributor's id from the moment it is made."
    category: constraint
    applies_to: "account"
    trigger: "using"
    logic: "Make the account and the mark in the same step. The person themselves cannot change the mark"
    violation: "None. It cannot be broken by the person"
    source: "NFR3"
  - id: BR2.7
    statement: "A use that was interrupted can be finished with the same link."
    category: policy
    applies_to: "Contributor, AccessLink"
    trigger: "using again"
    logic: "IF the account carries this contributor's mark and the contributor has no account yet THEN set the password to the one given now and go on"
    violation: "None. It cannot be broken by the person"
    source: "AC1.2.2"
  - id: BR2.8
    statement: "The person gets access and the link is used up in one step, after a new check."
    category: constraint
    applies_to: "Contributor, AccessLink"
    trigger: "using"
    logic: "Lock the contributor. IF the link still works THEN set account_id, account_made_for_torgny and accepted_at, and mark the link as used, OTHERWISE delete the account that this call made and answer invalid"
    violation: "An account that carries another mark, or none, is never deleted"
    source: "FR1.8, NFR3"
  - id: BR3.1
    statement: "The database says who a person is, at every call: editor, contributor or nobody."
    category: authorization
    applies_to: "Contributor, Editor"
    trigger: "signing in, every call"
    logic: "IF an editor THEN editor. OTHERWISE IF an active contributor THEN contributor. OTHERWISE none. An account that is blocked or deleted is none"
    violation: "\"Kontot har inte tillgång till redaktionen\""
    source: "FR2.1, NFR1"
  - id: BR3.2
    statement: "Contributors and editors never see each other's pages."
    category: authorization
    applies_to: "pages"
    trigger: "opening an address"
    logic: "IF the address belongs to the other role THEN show that the page does not exist, with a way back"
    violation: "\"Sidan finns inte i redaktionen\""
    source: "FR2.1, AC1.4.1"
  - id: BR3.3
    statement: "Signing in with a wrong address or a wrong password gives the same answer."
    category: policy
    applies_to: "sign-in"
    trigger: "signing in"
    logic: "As today"
    violation: "None. It cannot be broken by the person"
    source: "FR2.3, AC1.4.2"
  - id: BR3.4
    statement: "When the sign-in ends, the text stays behind a covering sign-in. It is kept only for the same person."
    category: policy
    applies_to: "pages"
    trigger: "the sign-in ends"
    logic: "IF the same account signs in THEN uncover the page. IF another account does THEN take everything off the page first"
    violation: "None. It cannot be broken by the person"
    source: "FR2.4, AC1.4.4"
  - id: BR3.5
    statement: "Signing out takes every text off the page before anything else."
    category: policy
    applies_to: "pages"
    trigger: "signing out, going back in the browser"
    logic: "IF the page comes back from the browser's memory without a sign-in THEN show nothing of it"
    violation: "None. It cannot be broken by the person"
    source: "AC1.4.5"
  - id: BR3.6
    statement: "When access is removed, the next call is refused, also for a person who is signed in."
    category: authorization
    applies_to: "Contributor"
    trigger: "every call"
    logic: "IF removed_at is set THEN refuse and take the texts off the page"
    violation: "As for no access"
    source: "FR1.8, NFR1"
  - id: BR4.1
    statement: "A contributor reads and changes only their own texts."
    category: authorization
    applies_to: "ContributorText"
    trigger: "every call"
    logic: "IF the text belongs to somebody else or does not exist THEN answer not_found in both cases"
    violation: "Not found"
    source: "FR4.10, AC2.1.7"
  - id: BR4.2
    statement: "No function for editors reads a contributor's own copy."
    category: authorization
    applies_to: "ContributorText"
    trigger: "every call by an editor"
    logic: "Editors get the article, never the text"
    violation: "Refused"
    source: "FR4.10, AC2.1.7"
  - id: BR4.3
    statement: "A draft can be saved with nothing filled in."
    category: policy
    applies_to: "ContributorText"
    trigger: "saving"
    logic: "IF a field is too long, or a choice is not in its list THEN answer problems, OTHERWISE save"
    violation: "The field is named, and nothing is saved"
    source: "FR4.4, AC2.1.2"
  - id: BR4.4
    statement: "A save never overwrites a version that the page has not seen."
    category: constraint
    applies_to: "ContributorText"
    trigger: "saving"
    logic: "IF the revision is not the newest THEN answer conflict with the time of the newer one. IF the newer one has exactly the same content THEN answer saved"
    violation: "The contributor chooses: copy, load the other, or keep what is on the page"
    source: "FR4.6, AC2.1.5"
  - id: BR4.5
    statement: "Only a draft can be changed."
    category: constraint
    applies_to: "ContributorText"
    trigger: "saving"
    logic: "IF the state is not draft THEN answer state_changed with the text as it is now. U3 adds returned"
    violation: "The page shows the state, and what was written can be copied"
    source: "FR6.2, AC3.1.4"
  - id: BR4.6
    statement: "The id of a new text must be free, also among articles."
    category: validation
    applies_to: "ContributorText"
    trigger: "the first save"
    logic: "IF an article, public or not, has the id THEN answer not_found and save nothing"
    violation: "Nobody can aim a text at an existing article"
    source: "NFR1"
  - id: BR4.7
    statement: "The right to write is checked again after the contributor is locked."
    category: authorization
    applies_to: "ContributorText"
    trigger: "saving, submitting"
    logic: "Lock the article, the text and the contributor in that order. IF removed_at is set THEN refuse"
    violation: "Refused, and nothing is changed"
    source: "FR1.8, NFR1"
  - id: BR4.8
    statement: "A failed or unanswered save changes nothing on the page."
    category: policy
    applies_to: "pages"
    trigger: "an error, or 15 seconds without an answer"
    logic: "Keep the text and say so. After 15 seconds, read the text first: IF it has what was sent THEN say saved, OTHERWISE let the person try again"
    violation: "\"Vi fick inget svar. Det du skrev finns kvar här.\""
    source: "FR4.4, NFR7, AC2.1.3"
  - id: BR4.9
    statement: "Leaving with unsaved text gives a warning."
    category: policy
    applies_to: "pages"
    trigger: "leaving"
    logic: "As today"
    violation: "None. It cannot be broken by the person"
    source: "FR4.5, AC2.1.4"
  - id: BR4.10
    statement: "The language of the tool and of a text have nothing to do with each other."
    category: policy
    applies_to: "ContributorText"
    trigger: "changing language"
    logic: "Nothing is chosen in advance for a new text"
    violation: "None. It cannot be broken by the person"
    source: "FR4.2, AC2.1.6"
  - id: BR4.11
    statement: "The list has only the person's own texts, last changed first."
    category: policy
    applies_to: "ContributorText"
    trigger: "opening the list"
    logic: "Order by the last save or submission, then by id"
    violation: "An empty list says how to begin"
    source: "FR4.8"
  - id: BR5.1
    statement: "A text can be submitted when it has language, headline, introduction and text."
    category: validation
    applies_to: "ContributorText"
    trigger: "submitting"
    logic: "IF one is missing THEN answer problems with every missing field at once. The text is still a draft"
    violation: "Each line leads to its field"
    source: "FR6.1, AC3.1.2"
  - id: BR5.2
    statement: "A text cannot be submitted with a picture or a link that the site would refuse."
    category: validation
    applies_to: "ContributorText"
    trigger: "submitting"
    logic: "Use the same check of the body as for articles today. In U1 every picture is refused, since pictures come in U4"
    violation: "The reason is shown at the text field"
    source: "FR6.1, NFR2"
  - id: BR5.3
    statement: "A text is submitted once."
    category: constraint
    applies_to: "ContributorText"
    trigger: "submitting again"
    logic: "IF it is waiting and has the same revision THEN answer submitted and change nothing"
    violation: "None. It cannot be broken by the person"
    source: "FR6.4, AC3.1.3"
  - id: BR5.4
    statement: "Submitting is one step: everything happens or nothing."
    category: constraint
    applies_to: "ContributorText, Article, ReviewRecord"
    trigger: "submitting"
    logic: "Copy the text to an article with the same id, set the state to waiting and add a record"
    violation: "Nothing is changed, and the text is still a draft"
    source: "FR6.1, FR7.9"
  - id: BR5.5
    statement: "The article gets the label for contributors, no byline yet, and an address made from the headline."
    category: policy
    applies_to: "Article"
    trigger: "the first submission"
    logic: "Format: the suggestion, OTHERWISE column. Section: the suggestion, OTHERWISE none. Address: as today, with a number if it is taken"
    violation: "None. It cannot be broken by the person"
    source: "FR7.4"
  - id: BR5.6
    statement: "A submission never touches an article that is not the contributor's own."
    category: authorization
    applies_to: "Article"
    trigger: "submitting"
    logic: "IF an article has the id and its from_contributor is another person or empty THEN refuse and record an error"
    violation: "Refused, and nothing is changed"
    source: "NFR1"
  - id: BR5.7
    statement: "A text that waits is in no public answer."
    category: constraint
    applies_to: "ContributorText, Article"
    trigger: "every public call"
    logic: "Nothing is written to the tables that readers use"
    violation: "None. It cannot be broken by the person"
    source: "NFR2, AC3.1.5"
  - id: BR6.1
    statement: "Editors see what waits, oldest first, and how many."
    category: policy
    applies_to: "Article, ReviewRecord"
    trigger: "opening the tool"
    logic: "Contributor, headline, language and time of submission. Order by time, then by id"
    violation: "\"Inget väntar på beslut.\""
    source: "FR7.1, AC4.1.1, AC4.1.3"
  - id: BR6.2
    statement: "An editor can open a submitted text and read all of it, but not change it yet."
    category: policy
    applies_to: "Article"
    trigger: "opening a text that waits"
    logic: "Show the article, the suggestions and the contributor. IF it does not wait any more THEN answer not_found"
    violation: "\"Texten väntar inte längre.\""
    source: "FR7.1, AC4.1.2"
  - id: BR6.3
    statement: "A contributor's article is closed to every function that editors have today."
    category: constraint
    applies_to: "Article"
    trigger: "every editorial function of today"
    logic: "IF from_contributor is set THEN answer as if the article does not exist, and leave it out of every list"
    violation: "not_found"
    source: "FR4.10, AC4.1.4"
  - id: BR6.4
    statement: "Editors see who has access, and only editors see the e-mail addresses."
    category: authorization
    applies_to: "Contributor"
    trigger: "opening Skribenter"
    logic: "Name, address, language, state, since when, and whether the e-mail was sent"
    violation: "None. It cannot be broken by the person"
    source: "FR1.4, FR10.4"
  - id: BR7.1
    statement: "Logs hold ids and codes only."
    category: policy
    applies_to: "everything"
    trigger: "logging"
    logic: "Never names, addresses, texts, passwords, links or codes from links"
    violation: "None. It cannot be broken by the person"
    source: "NFR4"
  - id: BR7.2
    statement: "A failure in another service is a normal answer."
    category: policy
    applies_to: "accounts, e-mail"
    trigger: "10 seconds without an answer, or an error"
    logic: "Say what did not work, and keep what was saved"
    violation: "None. It cannot be broken by the person"
    source: "NFR7"
```

## Summary

BR1 is inviting, BR2 the link and the password, BR3 signing in, BR4 writing, BR5 submitting, BR6 what editors see, and BR7 applies everywhere.

| Rule | In short | From |
|---|---|---|
| BR1.1 | Only an editor can invite, send again or see the list of access. | FR1.1, NFR1 |
| BR1.2 | An invitation needs a name, a valid e-mail address and a language. | FR1.1 |
| BR1.3 | An address belongs to at most one contributor, whatever the case of its letters. | FR1.5, AC1.1.2 |
| BR1.4 | An editor's address cannot be invited. | FR1.7 |
| BR1.5 | The same invitation sent twice invites once. | FR1.5, FR6.4 |
| BR1.6 | The person is saved before the e-mail is sent, and the editor sees whether it was sent. | AC1.1.5 |
| BR1.7 | Sending again makes a new link and stops the earlier one at once. | FR1.3, AC1.1.4 |
| BR1.8 | E-mails with a code have a limit for each 24 hours, of their own. | NFR9 |
| BR1.9 | The e-mail says what the person is invited to, that the link is valid for 7 days, where the terms are, and that it can be ignored. | FR1.2, AC1.2.4 |
| BR2.1 | A link works for 7 days, once, and only if it is the newest and the person still has the invitation. | FR1.3, AC1.2.3 |
| BR2.2 | Opening a link does not use it up. | AC1.2.1 |
| BR2.3 | A password has 12 to 72 characters. | AC1.2.1, AC1.2.2 |
| BR2.4 | Only one use of a link runs at a time. | AC1.2.2 |
| BR2.5 | An invitation never changes an account that somebody already has. | FR1.6, NFR3 |
| BR2.6 | An account made for Torgny carries the contributor's id from the moment it is made. | NFR3 |
| BR2.7 | A use that was interrupted can be finished with the same link. | AC1.2.2 |
| BR2.8 | The person gets access and the link is used up in one step, after a new check. | FR1.8, NFR3 |
| BR3.1 | The database says who a person is, at every call: editor, contributor or nobody. | FR2.1, NFR1 |
| BR3.2 | Contributors and editors never see each other's pages. | FR2.1, AC1.4.1 |
| BR3.3 | Signing in with a wrong address or a wrong password gives the same answer. | FR2.3, AC1.4.2 |
| BR3.4 | When the sign-in ends, the text stays behind a covering sign-in. It is kept only for the same person. | FR2.4, AC1.4.4 |
| BR3.5 | Signing out takes every text off the page before anything else. | AC1.4.5 |
| BR3.6 | When access is removed, the next call is refused, also for a person who is signed in. | FR1.8, NFR1 |
| BR4.1 | A contributor reads and changes only their own texts. | FR4.10, AC2.1.7 |
| BR4.2 | No function for editors reads a contributor's own copy. | FR4.10, AC2.1.7 |
| BR4.3 | A draft can be saved with nothing filled in. | FR4.4, AC2.1.2 |
| BR4.4 | A save never overwrites a version that the page has not seen. | FR4.6, AC2.1.5 |
| BR4.5 | Only a draft can be changed. | FR6.2, AC3.1.4 |
| BR4.6 | The id of a new text must be free, also among articles. | NFR1 |
| BR4.7 | The right to write is checked again after the contributor is locked. | FR1.8, NFR1 |
| BR4.8 | A failed or unanswered save changes nothing on the page. | FR4.4, NFR7, AC2.1.3 |
| BR4.9 | Leaving with unsaved text gives a warning. | FR4.5, AC2.1.4 |
| BR4.10 | The language of the tool and of a text have nothing to do with each other. | FR4.2, AC2.1.6 |
| BR4.11 | The list has only the person's own texts, last changed first. | FR4.8 |
| BR5.1 | A text can be submitted when it has language, headline, introduction and text. | FR6.1, AC3.1.2 |
| BR5.2 | A text cannot be submitted with a picture or a link that the site would refuse. | FR6.1, NFR2 |
| BR5.3 | A text is submitted once. | FR6.4, AC3.1.3 |
| BR5.4 | Submitting is one step: everything happens or nothing. | FR6.1, FR7.9 |
| BR5.5 | The article gets the label for contributors, no byline yet, and an address made from the headline. | FR7.4 |
| BR5.6 | A submission never touches an article that is not the contributor's own. | NFR1 |
| BR5.7 | A text that waits is in no public answer. | NFR2, AC3.1.5 |
| BR6.1 | Editors see what waits, oldest first, and how many. | FR7.1, AC4.1.1, AC4.1.3 |
| BR6.2 | An editor can open a submitted text and read all of it, but not change it yet. | FR7.1, AC4.1.2 |
| BR6.3 | A contributor's article is closed to every function that editors have today. | FR4.10, AC4.1.4 |
| BR6.4 | Editors see who has access, and only editors see the e-mail addresses. | FR1.4, FR10.4 |
| BR7.1 | Logs hold ids and codes only. | NFR4 |
| BR7.2 | A failure in another service is a normal answer. | NFR7 |
