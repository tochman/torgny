# How Getting In Works (U2)

A person who comes in accepts the terms before they write. Somebody who already has an account uses the password they have. Somebody who has forgotten the password gets a link. It implements US1.3, US1.5 and US1.6 and the rest of US1.1 in `stories.md`, and builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`.

What is stored is in `entities.md`, the rules in `rules.md` and the pages in `frontend-components.md`. "First slice" is U1. Its workflows W1 to W7 still apply.

## What U2 Does Not Do

| Not here | Built in |
|---|---|
| Profiles in the invitation | U3 |
| Removing and giving back access with a button | U6 |
| The new privacy policy | U6 |
| Approving the terms | A lawyer and you, before the release |

## Workflows

### W1: Accept the terms (US1.6)

1. The person signs in. The page asks the database who it is, and also gets to know whether the terms are missing (BR1.2).
2. If they are, the page shows the terms and nothing else: no menu, no texts (BR1.6). The first time they are in the language that the editor chose for the person. The language can be changed at the top as everywhere.
3. "Jag godkänner villkoren" sends the version that the page shows (BR1.3).
4. The database locks the contributor, checks the access again and saves the version and the time. The first time the person also becomes active, and an account they had before is tied to them (BR1.4, BR2.3).
5. The page opens Mina texter.

"Logga ut" changes nothing (BR1.8).

**If the version is not the newest,** the page is older than the database. That happens for a few minutes in a release. The page says "Villkoren har ändrats. Ladda sidan igen." with a button.

**If no answer comes,** the page asks who the person is again. If the terms are accepted, it goes on.

### W2: New terms while somebody writes (AC1.6.4)

1. The person saves or submits. The database answers `terms_required` and changes nothing.
2. A dialog covers the page and shows the terms. The text is still there behind it (BR1.7).
3. After accepting, the dialog closes. The page says that the text is not saved yet, and the person saves again.
4. "Logga ut" in the dialog gives the usual warning, since the text is not saved.

The same dialog is shown when a sign-in has ended while somebody was writing and new terms have come before they signed in again.

### W3: Invite a person who has an account (US1.3, AC1.1.4)

1. As W1 and W2 in the first slice, up to the e-mail.
2. In the same step as the link is saved, the database decides which e-mail it is (BR2.2).
3. The e-mail that asks the person to sign in has the address of the tool and of the terms, but no link for a password. It says: use the password that you already have for this address, for example in Fulcrum.
4. The editor sees the same answer and the same row in the list as always (BR2.4).
5. The person signs in, and the database finds the invitation by the confirmed address (BR2.3). W1 follows.

**If the account appears after the invitation was sent,** the person has a link. When it is used the answer is `account_exists`, and the page asks them to sign in with the password they have. Step 5 follows.

**Why the address is enough:** only a confirmed address counts, and nobody can make an account in the shared project by themselves. Changing the address of an account also needs a confirmation from the new address.

### W4: A forgotten password (US1.5)

1. "Glömt lösenordet?" at sign-in opens the password page, which asks for an address.
2. The server checks only the form of the address and answers `received` (BR3.1).
3. After the answer it looks for a person with access (BR3.2), checks the limits (BR3.6), stops earlier links, saves a new one with the account and sends the e-mail. The e-mail is in the contributor's language, or for an editor in the language of the page.
4. The page says the same to everybody: if the address has access, an e-mail comes within a few minutes. It also says what to do if nothing comes (BR3.7).
5. The link opens the same password page as an invitation, with other words. Opening does not use it up.
6. The server reserves the link, checks that the person still has access, sets the password on the account that the link names (BR3.4), and uses up the link.
7. Every sign-in the account had is ended (BR3.5). The page signs in with the new password.

**If something is interrupted between 6 and 7,** the password may be changed while the link still works. The person can use the link again within the hour, or sign in. Both work.

**If the e-mail cannot be sent,** the log says so with a code. The person asks again, and the page tells them where to write.

### W5: Corrections of the first slice

| Finding | What changes |
|---|---|
| R-01: unsaved text in another tab disappears when somebody signs in from a link | The password page says so before it signs anybody out (BR4.1). The instructions for the test person say to use a private window |
| R-02: a save without an answer looks like somebody else's change | The page remembers what it sent and looks before it saves again (BR4.2) |
| R-04: three criteria were marked as done without saying which part finishes them | AC1.1.4 is finished here. AC3.1.1 is finished in U4, with the picture. AC4.1.2 is finished in U3, and its pictures in U4 |

R-03, about the words for a refused password, waits until the live rules have been looked up before the release.

## States

### The person's access

| State | How it is known | What the person can do | Next |
|---|---|---|---|
| Invited, no account tied | `account_id` and `accepted_at` are empty | Choose a password, or sign in if the address has an account | Invited with an account, or active |
| Invited, with an account | `account_id` is set, `accepted_at` is empty | Sign in, read the terms, ask for a new password | Active |
| Active | `accepted_at` is set | Everything | Active with terms missing. Removed (U6) |
| Active, terms missing | The newest version that must be accepted is not accepted | Read. Not save or submit | Active |
| Removed | `removed_at` is set | Nothing | U6 |

Editors see both kinds of invited as "Inbjuden".

```mermaid
stateDiagram-v2
  state "Invited, no account tied" as A
  state "Invited, with an account" as B
  state "Active" as C
  state "Active, terms missing" as D
  [*] --> A
  A --> B : chooses a password
  A --> C : signs in with an own account and accepts
  B --> C : accepts the terms
  C --> D : a new version must be accepted
  D --> C : accepts it
```

In text: an invited person either chooses a password and then accepts the terms, or signs in with an account they had and accepts. An active person goes back and forth when important new terms come.

### The link for a password

As the link in the first slice: open, reserved for at most 60 seconds, then used, stopped or too old. It is valid for one hour.

## The Terms

The text is a proposal for the lawyer, in Swedish and English. It has these sections, and each point of FR3.5 is in one of them.

| Section | Says |
|---|---|
| En redaktör bestämmer | An editor decides what is published, and may change anything in the text, the headline and the pictures without asking first |
| Ditt riktiga namn | The text is published under the real name, with a public profile that an editor writes |
| Ditt eget arbete | The person has written the text and has the right to use the pictures |
| Så får Torgny använda texten | A proposal: the person keeps the copyright, and Torgny may publish the text and pictures on its site, edit and translate them, and keep them there. The lawyer decides |
| Ingen ersättning | Torgny does not pay for texts today |
| Så länge sparas texterna | Declined texts 12 months. Drafts as long as the person has access |
| Om du slutar | Published texts stay, with name and profile. Unpublished texts are deleted after 30 days. A text that has once been public is kept until an administrator deletes it |
| Ändringar av villkoren | An important change must be accepted. Smaller ones do not ask |
| Version och frågor | Version, date and the address to Torgny |

The version is the date the terms apply from. It is set to the day of the release when the text is approved, in the page and in the database at the same time. A test compares them (BR1.1).

## Findings That U2 Settles

| From | Finding | How |
|---|---|---|
| Contract Design R-02 | How an account that exists is tied to the invitation | By its confirmed address, when the terms are accepted (BR2.3). The e-mail has no code |
| Contract Design, open question | Does a new password end other sign-ins? | It must (BR3.5). Supabase's documentation does not say what happens when the server sets a password. The first test in this part finds out. If they are not ended, the page ends them itself right after signing in |
| Domain Design R-02 | Who gets a link for a password | BR3.2, checked when asking and when using |
| Units Generation R-02 | One helper makes a contributor in tests | It also accepts the terms, in one place |
| Units Generation R-05 | The link at sign-in and at the foot of the pages | In `frontend-components.md` |

## Changes to the Contracts

- `tool_me` answers `role: contributor` also for an invited person who has not accepted. `terms` has a third field, `first`, which is true until the person has accepted for the first time. The page then uses other words.
- `contributor_accept_terms` answers 403 when the access has been removed.
- `terms_required` is an outcome of `contributor_save` and `contributor_submit` now, and of every later function that changes a text. Functions that only read do not have it.
- The kind of e-mail is decided by the database, together with the link.
- `forgot` is also for a person who has chosen a password but not accepted the terms. Otherwise they could not get in. It is not for an invited person whose own account is not tied yet.

## Assumptions & Open Questions

- [assumption] An invited person who has forgotten the password of an account from Fulcrum is helped by Fulcrum, or writes to Torgny. When they have accepted the terms, Torgny's link works for them too.
- [assumption] Ending all sign-ins, in Fulcrum too, is what somebody expects who changes a password because it may have leaked.
- How many e-mails for passwords may be sent is decided in the next step, NFR Requirements.
- How Torgny may use a text is a proposal until the lawyer has answered. It does not stop the building.
