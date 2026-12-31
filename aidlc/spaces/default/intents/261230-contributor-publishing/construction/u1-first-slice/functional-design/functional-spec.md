# How the First Slice Works (U1)

An editor invites a person, who chooses a password, signs in, saves a draft and submits it. An editor then reads it under "Inkommet". It implements US1.1, US1.2, US1.4, US2.1, US3.1 and US4.1 in `stories.md`, and builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`. "Unit" is one of the six parts of the work, U1 to U6.

What is stored is in `entities.md`, the rules in `rules.md` and the pages in `frontend-components.md`. This document decides the order of the steps and the states.

## What U1 Does Not Do

| Not here | Until then | Built in |
|---|---|---|
| Accepting the terms | Choosing a password makes the person active | U2 |
| A person who already has an account | The page says that the address has an account. Nothing is changed | U2 |
| "Glömt lösenordet?", and the foot of the pages | Not shown | U2 |
| Profiles, changing and deciding about a text | A submitted text can only be read | U3 |
| Taking back a text | It waits | U3 |
| Pictures, preview, deleting | A text with a picture in it cannot be submitted | U4 |
| Removing access with a button | Checked everywhere, and tested by setting the date | U6 |

Nothing is released before all six are ready, so no real person meets these gaps.

## First of All: Prove the Account

Before anything else is built, a test in CI shows that an account can be made by the server and used to sign in while open sign-up is closed, as on the live project. If it does not work, the work stops and ADR-003 is decided again.

## Workflows

### W1: Invite a contributor (US1.1)

1. The editor fills in name, address and language. The page chooses the id.
2. The server checks that the caller is an editor (BR1.1) and that the fields are valid (BR1.2).
3. The database looks at the address: an editor (BR1.4), or a contributor with another id (BR1.3), ends here with an answer.
4. If the same id and address are already saved and the e-mail was sent, the answer is `sent` and nothing more happens (BR1.5).
5. The contributor and a link are saved together. If the contributor was saved by an earlier try, only the link is new, since the earlier code is not stored anywhere (BR1.7).
6. The limit is checked and counted (BR1.8). If it is reached, the answer is `limit`.
7. The e-mail is sent, with at most 10 seconds to wait (BR1.9).
8. If it was taken, the time is saved and the answer is `sent`. Otherwise the answer is `not_sent`.
9. The list is fetched again.

**If the mail service takes the e-mail but its answer is lost,** the person may have the e-mail while the list says "Inbjudan är inte skickad". The editor can then send again, and only the newest link works. Nobody is invited twice.

### W2: Send again (US1.1)

The open links are stopped and a new one is made (BR1.7). The rest is W1 from step 6. "Försök igen" and "Skicka igen" do the same thing.

### W3: Choose a password (US1.2)

1. The page reads the code after `#` and removes it from the address at once.
2. It asks whether the link works (BR2.1). Opening uses nothing up (BR2.2).
3. The person writes a password. The page checks the length first, and the server checks again (BR2.3).
4. The server reserves the link for 60 seconds (BR2.4).
5. It looks for an account with the address:
   - **None:** it makes one, with the contributor's mark in the same step (BR2.6).
   - **One with this contributor's mark, and the contributor has no account yet:** an earlier try was interrupted. The password is set to the one given now (BR2.7).
   - **Any other:** nothing is changed. The link is released and the answer is `account_exists` (BR2.5).
6. If the password is refused, the link is released and the person tries again.
7. The database locks the contributor, checks the link again, and records everything in one step (BR2.8).
8. The page signs in with the address in the answer and the password, and opens Mina texter.

**If something is interrupted**

| When | What the person meets | What happens next |
|---|---|---|
| Before step 5 | "Det gick inte just nu" | The same link works again after at most a minute |
| Between 5 and 7 | The same, or no answer | After at most a minute the same link works, and step 5 finds the mark |
| After 7, and the answer is lost | No answer | The page does not know the address, so it opens the link once more. It answers that the link no longer works, and the page then says "Lösenordet kan redan vara sparat. Försök logga in." |
| Signing in fails in step 8 | "Lösenordet är sparat. Logga in." | The sign-in page |

### W4: Sign in and out (US1.4)

1. Sign-in is as today, with the same message for a wrong address and a wrong password (BR3.3).
2. The page asks the database who the person is (BR3.1), and opens the pages for that role alone (BR3.2).
3. When the sign-in ends while somebody is writing, a dialog covers the page. The same account uncovers it. Another account does not (BR3.4).
4. Signing out empties the page first (BR3.5).

An address in the tool that was opened before signing in is opened afterwards, if the role may see it.

### W5: Write and save a draft (US2.1)

1. "Ny text" chooses an id. Nothing is stored until the first save.
2. The page sends the whole content and the revision it began from, which is empty the first time.
3. The database locks the text and then the contributor, and checks the right to write (BR4.7).
4. A new text needs an id that is free (BR4.6). An existing one must be the person's own (BR4.1), a draft (BR4.5), and have the same revision (BR4.4).
5. Lengths and choices are checked (BR4.3). Then it is saved, and the revision goes up by one.
6. The page says "Sparad [tid]". After the first save the address changes from `ny` to the id, without loading again.

**If the versions differ,** the person has three choices: copy their own text, load the newer version, or keep what is on the page. Keeping asks first, and then saves again from the newer revision. If the text has changed yet again in the meantime, the question comes back.

**If no answer comes within 15 seconds,** the page reads the text (BR4.8) and either says that it was saved or offers to try again.

### W6: Submit (US3.1)

1. The page saves first (W5), if anything has changed. A save that fails ends here.
2. It asks to submit the revision that was just saved.
3. The database takes its locks in the agreed order: the lock for addresses, the article, the text, the contributor.
4. It checks the right to write (BR4.7), whose text it is (BR4.1), whether it is submitted already (BR5.3), and that the revision is the newest (BR4.4).
5. It finds everything that is missing or wrong at once (BR5.1, BR5.2).
6. In one step (BR5.4) it copies the text to the article (BR5.5, BR5.6), sets the state to waiting, and adds the record.
7. The page changes to reading, with "Texten är inskickad".

If no answer comes, the page reads the text. If it is waiting, it was submitted.

### W7: See what waits (US4.1)

1. Every page in the editor tool fetches how many wait when it opens. If that fails, the menu has no number and everything else works.
2. "Inkommet" shows the list, oldest first (BR6.1).
3. A text opens for reading, with the suggestions and the contributor's name (BR6.2). There are no buttons yet.

Every function that editors have today answers as if the article did not exist (BR6.3). In the contracts the word `closed` is used for this. U1 uses `not_found`, which the tool already understands. U3 opens waiting texts for editing, and starts to use `closed`.

## States

### The person's access

| State | How it is known | Next |
|---|---|---|
| Invited | `accepted_at` and `removed_at` are empty | Active, when a password is chosen (from U2, when the terms are accepted). Removed (U6) |
| Active | `accepted_at` is set, `removed_at` is empty | Removed (U6) |
| Removed | `removed_at` is set | Active or invited (U6) |

An invited person cannot do anything in the tool.

### The link

| State | Next |
|---|---|
| Open | Reserved, stopped, or too old |
| Reserved, at most 60 seconds | Used, stopped, or open again |
| Used, stopped or too old | None |

### The text

| State | Next in U1 | Later |
|---|---|---|
| Draft | Waiting, when it is submitted | Deleted (U4) |
| Waiting | None | Draft, returned, declined, accepted (U3) |

## What Is Stored and How It Belongs Together

This picture is made from `entities.md`, which decides.

```mermaid
erDiagram
  CONTRIBUTOR ||--o{ ACCESS_LINK : "is let in by"
  CONTRIBUTOR ||--o{ CONTRIBUTOR_TEXT : writes
  CONTRIBUTOR_TEXT ||--o| ARTICLE : "is copied to"
  CONTRIBUTOR_TEXT ||--o{ REVIEW_RECORD : "has a history in"
  CONTRIBUTOR |o--o{ ARTICLE : "is marked on"
  CODE_MAIL_COUNT {
    time at
  }
```

In text: a contributor has links and texts. A submitted text has one article with the same id, and a record for each submission. The counter for e-mails stands by itself.

## Rules in Short

This list is made from `rules.md`, which decides.

| Rule | In short |
|---|---|
| BR1.1 | Only an editor can invite, send again or see the list of access. |
| BR1.2 | An invitation needs a name, a valid e-mail address and a language. |
| BR1.3 | An address belongs to at most one contributor, whatever the case of its letters. |
| BR1.4 | An editor's address cannot be invited. |
| BR1.5 | The same invitation sent twice invites once. |
| BR1.6 | The person is saved before the e-mail is sent, and the editor sees whether it was sent. |
| BR1.7 | Sending again makes a new link and stops the earlier one at once. |
| BR1.8 | E-mails with a code have a limit for each 24 hours, of their own. |
| BR1.9 | The e-mail says what the person is invited to, that the link is valid for 7 days, where the terms are, and that it can be ignored. |
| BR2.1 | A link works for 7 days, once, and only if it is the newest and the person still has the invitation. |
| BR2.2 | Opening a link does not use it up. |
| BR2.3 | A password has 12 to 72 characters. |
| BR2.4 | Only one use of a link runs at a time. |
| BR2.5 | An invitation never changes an account that somebody already has. |
| BR2.6 | An account made for Torgny carries the contributor's id from the moment it is made. |
| BR2.7 | A use that was interrupted can be finished with the same link. |
| BR2.8 | The person gets access and the link is used up in one step, after a new check. |
| BR3.1 | The database says who a person is, at every call: editor, contributor or nobody. |
| BR3.2 | Contributors and editors never see each other's pages. |
| BR3.3 | Signing in with a wrong address or a wrong password gives the same answer. |
| BR3.4 | When the sign-in ends, the text stays behind a covering sign-in. It is kept only for the same person. |
| BR3.5 | Signing out takes every text off the page before anything else. |
| BR3.6 | When access is removed, the next call is refused, also for a person who is signed in. |
| BR4.1 | A contributor reads and changes only their own texts. |
| BR4.2 | No function for editors reads a contributor's own copy. |
| BR4.3 | A draft can be saved with nothing filled in. |
| BR4.4 | A save never overwrites a version that the page has not seen. |
| BR4.5 | Only a draft can be changed. |
| BR4.6 | The id of a new text must be free, also among articles. |
| BR4.7 | The right to write is checked again after the contributor is locked. |
| BR4.8 | A failed or unanswered save changes nothing on the page. |
| BR4.9 | Leaving with unsaved text gives a warning. |
| BR4.10 | The language of the tool and of a text have nothing to do with each other. |
| BR4.11 | The list has only the person's own texts, last changed first. |
| BR5.1 | A text can be submitted when it has language, headline, introduction and text. |
| BR5.2 | A text cannot be submitted with a picture or a link that the site would refuse. |
| BR5.3 | A text is submitted once. |
| BR5.4 | Submitting is one step: everything happens or nothing. |
| BR5.5 | The article gets the label for contributors, no byline yet, and an address made from the headline. |
| BR5.6 | A submission never touches an article that is not the contributor's own. |
| BR5.7 | A text that waits is in no public answer. |
| BR6.1 | Editors see what waits, oldest first, and how many. |
| BR6.2 | An editor can open a submitted text and read all of it, but not change it yet. |
| BR6.3 | A contributor's article is closed to every function that editors have today. |
| BR6.4 | Editors see who has access, and only editors see the e-mail addresses. |
| BR7.1 | Logs hold ids and codes only. |
| BR7.2 | A failure in another service is a normal answer. |

## Findings That U1 Settles

| From | Finding | How |
|---|---|---|
| Contract Design R-01 | An interrupted choice of password | The mark on the account, a reservation of 60 seconds, and the table in W3 |
| Contract Design R-06 | Rules that disagree | `tool_me` is opened to signed-in people. No other new function outside `contributor_*` and `editorial_*` is |
| Contract Design R-07 | Missing data about a known address | BR1.3 lists the fields |
| Contract Design R-10 | A text submitted as access is removed | BR4.7 checks again after the lock. U6 does the rest |
| Domain Design R-02 | Whose password a code may change | BR2.5 to BR2.7 |
| Domain Design R-09 | An invitation that was not sent | BR1.6 |
| Units Generation R-02 | One way to make a contributor in tests | One shared helper, which U2 changes |
| Units Generation R-03 | Removed access | BR3.6, tested for every function |
| Units Generation R-04 | A test of the whole chain | W1 to W7 in one test in CI, with a stand-in for the mail service |

## Changes to the Contracts

- `use` also answers `busy` when the link is being used by another call, and `password_refused` can also have the reason `too_long`.
- `already_invited`, `already_active` and `was_removed` come with `contributor_id`, `name` and `since`.
- `closed` starts to be used in U3. Until then the answer is `not_found`.
- The rest of C1 to C5 is as agreed.

## Assumptions & Open Questions

- [assumption] A password needs at least 12 characters and no special signs. Length protects better than rules about signs, and the tool gives access to unpublished texts.
- [assumption] A text without a suggested format becomes a column, since that is one person's own view. An editor can change it from U3.
- [assumption] The shared Supabase project may have stricter rules for passwords. The page then says that the password was refused as too common or too simple.
- How many e-mails may be sent in 24 hours is decided in the next step, NFR Requirements.
