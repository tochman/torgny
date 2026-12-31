# Rules: Getting In (U2)

What this part decides, and what happens when a rule is broken. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. The rules of the first slice still apply. Where one is changed, it says so here.

```yaml
rules:
  - id: BR1.1
    statement: "The terms have versions, and a version is the date from which it applies."
    category: constraint
    applies_to: "TermsVersion"
    trigger: "a new version is written"
    logic: "The version has the form YYYY-MM-DD and is unique. It says whether it must be accepted. The page and the database have the same newest version"
    violation: "A test fails, and nothing is released"
    source: "FR3.3, FR3.4"
  - id: BR1.2
    statement: "A contributor must have accepted the newest version that must be accepted, or a later one."
    category: authorization
    applies_to: "Contributor, TermsAcceptance"
    trigger: "every sign-in and every change of a text"
    logic: "Take the newest version where must_be_accepted is true. IF the person has no acceptance of it or of a later version THEN the terms are missing"
    violation: "terms_required. Nothing is changed"
    source: "FR3.1, FR3.3, AC1.6.1, AC1.6.4"
  - id: BR1.3
    statement: "Only the version that the person was shown can be accepted, and only if it is the newest."
    category: validation
    applies_to: "TermsAcceptance"
    trigger: "accepting"
    logic: "IF the version sent is not the newest one THEN save nothing"
    violation: "newer_version. The page asks the person to load it again"
    source: "FR3.2, AC1.6.2"
  - id: BR1.4
    statement: "Accepting saves the version and the time, once for each version."
    category: state-transition
    applies_to: "TermsAcceptance, Contributor"
    trigger: "accepting"
    logic: "Lock the contributor and check the access again. Add a row with version and time. IF accepted_at is empty THEN set it, and tie the account to the contributor (BR2.3). Everything happens in one step"
    violation: "The same call again answers accepted and keeps the first time"
    source: "FR3.2, FR1.4, AC1.6.2"
  - id: BR1.5
    statement: "Choosing a password no longer makes a person active."
    category: state-transition
    applies_to: "Contributor"
    trigger: "a link in an invitation is used"
    logic: "Tie the account to the contributor and use up the link. Leave accepted_at empty"
    violation: "None"
    source: "FR1.4"
  - id: BR1.6
    statement: "Until the terms are accepted the first time, the person can only read them, accept them or sign out."
    category: authorization
    applies_to: "Contributor"
    trigger: "every call"
    logic: "IF accepted_at is empty THEN refuse every function for texts"
    violation: "403"
    source: "FR3.1, AC1.6.1, AC1.6.3"
  - id: BR1.7
    statement: "New terms never cost anybody what they have written."
    category: constraint
    applies_to: "ContributorText"
    trigger: "terms_required while the page is open"
    logic: "Keep the pages as they are and cover them with the terms. After accepting, uncover them. The person saves again"
    violation: "None"
    source: "FR3.3, AC1.6.4"
  - id: BR1.8
    statement: "Saying no changes nothing."
    category: constraint
    applies_to: "Contributor"
    trigger: "signing out without accepting"
    logic: "Save nothing. The person is still invited, and nothing about them is public"
    violation: "None"
    source: "FR3.1, AC1.6.3"
  - id: BR1.9
    statement: "The terms can be read by everybody, in both languages, with version and date."
    category: constraint
    applies_to: "TermsText"
    trigger: "opening the page"
    logic: "Show the text that is in the page itself, without a sign-in and without fetching anything"
    violation: "None"
    source: "FR3.4, AC1.6.5"
  - id: BR1.10
    statement: "The terms say everything that FR3.5 lists."
    category: constraint
    applies_to: "TermsText"
    trigger: "every change of the text"
    logic: "Each point in FR3.5 has a section in both languages, and the times are those of the requirements"
    violation: "A test fails"
    source: "FR3.5, AC1.6.6"
  - id: BR2.1
    statement: "An invitation never changes an account that somebody already has."
    category: constraint
    applies_to: "account, Contributor"
    trigger: "inviting, sending again and using a link"
    logic: "As in the first slice. Now the person signs in with the password they have instead of being stopped"
    violation: "None"
    source: "FR1.6, AC1.3.2"
  - id: BR2.2
    statement: "The e-mail depends on whether the person has a password already."
    category: calculation
    applies_to: "AccessLink"
    trigger: "inviting and sending again"
    logic: "IF the contributor has an account tied to them, or the address has an account that Torgny did not make for this invitation, THEN send the e-mail that asks the person to sign in, without a link for a password. ELSE send the link. An account from an interrupted try gets the link, since the person may not know the password"
    violation: "None"
    source: "FR1.6, AC1.1.4, AC1.3.1"
  - id: BR2.3
    statement: "An account that exists is tied to the invitation when the person accepts the terms, and not before."
    category: state-transition
    applies_to: "Contributor"
    trigger: "signing in and accepting"
    logic: "The signed-in account belongs to a contributor IF it is tied to one. ELSE IF its address is confirmed and is the address of an invited person without an account THEN it belongs to that person, and accepting ties it. account_made_for_torgny stays false"
    violation: "Role none: no access"
    source: "FR1.6, AC1.3.1, AC1.3.3"
  - id: BR2.4
    statement: "Nobody at Torgny is told that an address has an account."
    category: constraint
    applies_to: "AccessLink"
    trigger: "inviting, sending again and the list of access"
    logic: "The answer, the list and the counted e-mails are the same for both kinds of e-mail. The log does not say which kind it was"
    violation: "None"
    source: "FR2.3, AC1.3.4"
  - id: BR2.5
    statement: "Without an invitation, an account from Fulcrum has no access."
    category: authorization
    applies_to: "account"
    trigger: "signing in"
    logic: "IF the account is not an editor and belongs to no contributor (BR2.3), or the access is removed, THEN the role is none"
    violation: "The page says only that the account has no access"
    source: "FR2.1, AC1.3.3"
  - id: BR3.1
    statement: "Asking for a new password gives the same answer for every address."
    category: constraint
    applies_to: "AccessLink"
    trigger: "asking"
    logic: "Answer received before anything is looked up. Look up, make the link and send the e-mail afterwards. An address in the wrong form is refused by its form alone"
    violation: "None"
    source: "FR2.3, AC1.5.2"
  - id: BR3.2
    statement: "Only a person with access gets a link, and it is about their own account."
    category: authorization
    applies_to: "AccessLink"
    trigger: "asking, and again when the link is used"
    logic: "The account is an editor's now, or is tied to a contributor who is not removed. That includes a person who has chosen a password but not accepted the terms. An account that is deleted or blocked, an account only in Fulcrum, and an invited person whose account is not tied yet get nothing"
    violation: "No e-mail. The answer is still received"
    source: "FR2.2, AC1.5.1"
  - id: BR3.3
    statement: "A link for a new password works for one hour, once, and only if it is the newest."
    category: constraint
    applies_to: "AccessLink"
    trigger: "opening and using"
    logic: "As for an invitation in the first slice, with one hour. A new link stops the earlier one. Removed access stops all of them"
    violation: "invalid"
    source: "FR2.2, AC1.5.1, AC1.5.4"
  - id: BR3.4
    statement: "A link for a new password changes the password of exactly one account, and nothing else."
    category: constraint
    applies_to: "account"
    trigger: "using"
    logic: "The account is saved with the link when it is made. The address is never looked up again. The rules for a password, and for one use at a time, are those of the first slice"
    violation: "password_refused or busy. The link still works"
    source: "FR2.2, NFR3"
  - id: BR3.5
    statement: "A new password ends every sign-in that the account had."
    category: state-transition
    applies_to: "account"
    trigger: "a new password is saved"
    logic: "All other devices must sign in again, in Fulcrum too. The page and the e-mail say so. A page that is open elsewhere can work until its sign-in runs out, at most one hour"
    violation: "None"
    source: "NFR1, NFR3"
  - id: BR3.6
    statement: "Nobody can fill another person's mailbox, or use up the e-mails for invitations, by asking for passwords."
    category: constraint
    applies_to: "CodeMailCount"
    trigger: "asking"
    logic: "Count e-mails for passwords for each account and for all of Torgny. IF a limit is reached THEN send nothing. The numbers are set in NFR Requirements"
    violation: "No e-mail. The answer is still received"
    source: "NFR9"
  - id: BR3.7
    statement: "The page and the e-mail say that the password also applies in Fulcrum, and what to do if no e-mail comes."
    category: constraint
    applies_to: "page, e-mail"
    trigger: "always"
    logic: "The same words for everybody, so they say nothing about anybody"
    violation: "None"
    source: "AC1.5.3, AC1.5.5"
  - id: BR4.1
    statement: "Choosing a password from a link warns that unsaved text in another tab will be lost."
    category: constraint
    applies_to: "page"
    trigger: "somebody is signed in when the link is opened"
    logic: "Before anybody is signed out, say who it is and that text that is not saved in another tab disappears. Nothing happens until the person continues"
    violation: "None"
    source: "FR4.5, first slice review R-01"
  - id: BR4.2
    statement: "A save without an answer is not taken for somebody else's change."
    category: constraint
    applies_to: "ContributorText"
    trigger: "saving after a save that got no answer"
    logic: "Remember what was sent. Before the next save, read the stored text. IF it is what was sent THEN go on from its revision. IF there is none THEN save as the first time. ELSE it is a real conflict"
    violation: "conflict, only when somebody else has changed the text"
    source: "FR4.6, first slice review R-02"
  - id: BR5.1
    statement: "Logs hold ids and codes only."
    category: constraint
    applies_to: "everything"
    trigger: "every call"
    logic: "As in the first slice. A request for a password is logged without the address. If an e-mail is sent, only the id of the contributor or the editor is logged"
    violation: "None"
    source: "NFR4"
```

## Summary

BR1 is the terms, BR2 people who already have an account, BR3 a forgotten password, BR4 two corrections of the first slice, and BR5 applies everywhere.

| Rule | In short | From |
|---|---|---|
| BR1.1 | The terms have versions, and a version is the date from which it applies. | FR3.3, FR3.4 |
| BR1.2 | A contributor must have accepted the newest version that must be accepted, or a later one. | FR3.1, FR3.3, AC1.6.1, AC1.6.4 |
| BR1.3 | Only the version that the person was shown can be accepted, and only if it is the newest. | FR3.2, AC1.6.2 |
| BR1.4 | Accepting saves the version and the time, once for each version. | FR3.2, FR1.4, AC1.6.2 |
| BR1.5 | Choosing a password no longer makes a person active. | FR1.4 |
| BR1.6 | Until the terms are accepted the first time, the person can only read them, accept them or sign out. | FR3.1, AC1.6.1, AC1.6.3 |
| BR1.7 | New terms never cost anybody what they have written. | FR3.3, AC1.6.4 |
| BR1.8 | Saying no changes nothing. | FR3.1, AC1.6.3 |
| BR1.9 | The terms can be read by everybody, in both languages, with version and date. | FR3.4, AC1.6.5 |
| BR1.10 | The terms say everything that FR3.5 lists. | FR3.5, AC1.6.6 |
| BR2.1 | An invitation never changes an account that somebody already has. | FR1.6, AC1.3.2 |
| BR2.2 | The e-mail depends on whether the person has a password already. | FR1.6, AC1.1.4, AC1.3.1 |
| BR2.3 | An account that exists is tied to the invitation when the person accepts the terms, and not before. | FR1.6, AC1.3.1, AC1.3.3 |
| BR2.4 | Nobody at Torgny is told that an address has an account. | FR2.3, AC1.3.4 |
| BR2.5 | Without an invitation, an account from Fulcrum has no access. | FR2.1, AC1.3.3 |
| BR3.1 | Asking for a new password gives the same answer for every address. | FR2.3, AC1.5.2 |
| BR3.2 | Only a person with access gets a link, and it is about their own account. | FR2.2, AC1.5.1 |
| BR3.3 | A link for a new password works for one hour, once, and only if it is the newest. | FR2.2, AC1.5.1, AC1.5.4 |
| BR3.4 | A link for a new password changes the password of exactly one account, and nothing else. | FR2.2, NFR3 |
| BR3.5 | A new password ends every sign-in that the account had. | NFR1, NFR3 |
| BR3.6 | Nobody can fill another person's mailbox, or use up the e-mails for invitations, by asking for passwords. | NFR9 |
| BR3.7 | The page and the e-mail say that the password also applies in Fulcrum, and what to do if no e-mail comes. | AC1.5.3, AC1.5.5 |
| BR4.1 | Choosing a password from a link warns that unsaved text in another tab will be lost. | FR4.5, first slice review R-01 |
| BR4.2 | A save without an answer is not taken for somebody else's change. | FR4.6, first slice review R-02 |
| BR5.1 | Logs hold ids and codes only. | NFR4 |

**Changed from the first slice:** choosing a password no longer gives access (BR1.5). An account that somebody already has is still never changed, but the person now has a way on (BR2.1).
