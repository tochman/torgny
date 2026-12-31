# How Leaving and Personal Data Work (U6)

An editor can end a person's access and give it back, old data disappears by itself, and the privacy policy says so. It implements US6.1, US6.2, US6.3 and US6.4 in `stories.md`. It builds on `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md` and `contract-summary.md`.

What is stored, and for how long, is in `entities.md`, the rules in `rules.md` and the pages in `frontend-components.md`.

## What U6 Does Not Do

| Not here | Why |
|---|---|
| Deleting pictures | U4 built a nightly cleaning. When a text is gone, its pictures follow |
| Deleting old e-mails in the queue | U5 built it |
| A page where a contributor downloads or deletes their own data | A request is answered by an administrator (US6.4) |
| The lawyer's check | It comes after the release, as the product owner decided on 2026-12-31 |

## Workflows

### W1: Remove an active person's access (US6.1)

1. The editor presses "Ta bort tillgång" in the list. The question shows what happens to the texts, in numbers and with a date (BR1.2).
2. The editor confirms. The database locks the addresses, the person's articles, the texts and the person, and looks again (BR1.5).
3. In one step: the access ends, all links stop, waiting texts are taken back with a record, and e-mails that wait to the person are given up (BR1.3, BR1.4, BR1.6).
4. The person is in the list as "Borttagen", with the button "Ge tillbaka tillgång".

The numbers in the question can have changed when the editor confirms, for example if a text was submitted. The removal then follows the rules for what is there. It does not ask again, since the rules are the same and nothing is deleted for 30 days.

| What can go wrong | What happens |
|---|---|
| Another editor was first | The list shows how it is (BR1.9) |
| No answer came | The page reads the list again before a new try |
| The person submits at the same moment | The first counts, and the text never stays in Inkommet (BR1.5) |
| An editor has a waiting text of the person open | Their next save or decision says that the access was removed, by whom and when. What they had not saved can be copied |

### W2: The person tries to go on (US6.1)

1. The next thing the page asks the server for is refused (BR1.3).
2. All texts leave the screen, and the page says "Kontot har inte tillgång till redaktionen". Signing out works.
3. A new sign-in gives the same page. A link for a forgotten password is not sent, and the page gives its usual answer.

What was not saved is lost. The person can no longer save it, and the page does not keep a private text on a screen that nobody has access to.

### W3: Remove an invitation (US6.1)

1. The question says that the link stops working at once and that the person gets no e-mail.
2. As W1, without texts. The profile becomes free (BR1.8).
3. IF the person is choosing a password at the same moment THEN the page says that the link does not work, and an account that was just made is deleted, as U1 built it.

### W4: Give access back (US6.1)

1. An editor presses "Ge tillbaka tillgång", in the list or in the invitation dialog for a known address (BR2.4).
2. IF the person has accepted the terms THEN they are active at once (BR2.1). They get no e-mail, and the page says so, so that the editor can tell them. IF the terms have changed meanwhile THEN the person accepts them at the next sign-in, as before.
3. IF not THEN they are invited again and an invitation is sent (BR2.2).

| When | What is there |
|---|---|
| Within 30 days | All texts. Those that waited are drafts |
| From 30 days to 12 months | Published texts, and texts that once were public or accepted. The others are gone |
| After 12 months | The person is not in the list, and is invited as a new contributor. The old profile can be chosen |

### W5: Every night (US6.2)

1. **Texts:** declined ones after 12 months, and a removed person's after 30 days (BR3.1, BR3.2). Texts that have been public or accepted go to the editors instead (BR3.4).
2. **People:** personal data 12 months after a removal or after an unused invitation (BR3.5, BR3.6), with a profile that nobody has seen (BR3.7). Old links and free profiles go too.
3. **Accounts:** those that Torgny made and nobody else uses (BR3.8). This is done by the server function `access`, since the database cannot delete an account in the same step.
4. The cleaning of pictures takes the files whose texts are gone.

Each step notes that it is done. If something fails, the rest goes on, and the next night tries again (BR3.10). Everything that is a day late raises an alert (BR3.11).

### W6: Delete a text that has once been public (US6.2)

1. An administrator opens the text from the list of articles. The page depends on who has it.
2. "Radera permanent" asks today's question, and says that the text also disappears for the contributor, if they have access.
3. In one step the article, the contributor's copy, the records and the waiting e-mail are deleted, as U5 built it (BR4.1).

| The text is | The page | Button for an administrator |
|---|---|---|
| Published, scheduled | As today | None. It must be taken down first |
| Taken down, held by editors | The whole text | Yes, also when it is not archived |
| Held by the contributor, or returned | Headline, contributor and decisions | Yes |
| Held by a person without access | The same, with the day when it becomes the editors' | Yes |
| Waiting | The submitted text | Yes |
| Declined | The text as it was declined, to read | Yes |

IF the text has been accepted but never public THEN it is archived first, as other articles.

### W7: Read the policy (US6.3)

1. The page `/integritetspolicy` has version 3 in Swedish and English, with the day of the release.
2. A new section, "När du skriver för Torgny", says what is in BR5.2, with the times in a list.
3. The sections about the browser, about who receives the data and about rights are changed where contributors make them untrue. Among other things the browser now also keeps the sign-in.

### W8: Answer a request (US6.4)

1. A person writes to Torgny. An administrator checks that it is them, by an answer to the address that Torgny has.
2. The steps in `supabase/README.md` find everything for that address, also when it is an editor's or belongs to Fulcrum (BR5.5, BR5.6).
3. The administrator hands it over, corrects it or deletes it. Deleting begins with "Ta bort tillgång", and then does at once what the night would have done later.
4. An editor decides about published texts (BR5.7).

## States

### A person

```mermaid
stateDiagram-v2
  state "Invited" as I
  state "Active" as A
  state "Removed" as R
  state "Erased" as E
  [*] --> I : an editor invites
  I --> A : accepts the terms
  I --> R : an editor removes the invitation
  A --> R : an editor removes the access
  R --> A : given back, had accepted the terms
  R --> I : given back, had not
  I --> E : 12 months after the last invitation
  R --> E : 12 months after the removal
  E --> [*]
```

In text: an invited person becomes active by accepting the terms. Both can be removed, and get back to where they were. After 12 months a removed person, or an invited one who never came, is erased for good. For a removed person who never accepted the terms, the 12 months count from the last invitation.

### A text when its writer loses access

| The text | At once | After 30 days | After 12 months |
|---|---|---|---|
| Draft or returned, never accepted | Nothing | Deleted | |
| Waiting, never accepted | Draft again | Deleted | |
| Declined, never accepted | Nothing | Deleted | |
| Held by the contributor, once public or accepted | Nothing. Editors see the day | Editors' ordinary draft, as last public or accepted | Its records are deleted |
| Waiting, once public or accepted | Draft again, held by the contributor | As the row above | Its records are deleted |
| Declined, once public | Nothing | Nothing | Its records are deleted |
| Declined, accepted but never public | Nothing | Nothing | Deleted 12 months after the decision |
| Taken down, not changed by the contributor | Editors' ordinary draft | Nothing | Its records are deleted |
| Scheduled | Nothing. It is published as planned | Nothing | Its records are deleted |
| Published | Nothing | Nothing | Its records are deleted |

## Rules in Short

| Group | About |
|---|---|
| BR1 | Removing access: who, the question, at once, and texts that wait |
| BR2 | Giving it back, a known address, and the list |
| BR3 | What is deleted by itself: texts, people, profiles, accounts and links |
| BR4 | An administrator deletes a text that has once been public |
| BR5 | The policy, its approval, and requests from people |
| BR6 | Two faults in earlier parts |

## Findings That U6 Settles

| From | Finding | How |
|---|---|---|
| Domain Design R-01 | The editors' copy is deleted too | BR3.1, BR3.2 |
| Domain Design R-06 | The texts are told when access is removed | BR1.4 |
| Domain Design R-09 | What remains after 12 months | BR3.5, `entities.md` |
| Contract Design R-10 | A text submitted as access is removed | BR1.5 |
| Mockups R-14 | The question mentions changes that were not submitted | BR1.2 |
| Requirements, open question | Whether the submitted version is kept | It is not. See `entities.md` |
| After the decision, code review | A removed person is said to be working on a text | BR4.4 |
| After the decision, code review | The limits can be passed after a fault in the mail service | BR6.2 |
| After the decision, code review | The trial does not include publishing or taking down | The trial steps in `supabase/README.md` get both, and also removing access. The test text can now be deleted by an administrator (W6) |
| Getting in, found by a test | Older links for a password when several are sent at once | BR6.1 |

## Changes to the Contracts

- **C1:** a new state in the table, erased. No function answers it, since an erased person has no account in Torgny.
- **C5:** `record.kind` gets `access_removed`. `editorial_access` gives the day until which access can be given back, and leaves out erased people.
- **C5:** `contributor_state` gets `left`, with the day in `editors_from`. An open older page treats an unknown value as "the contributor has it".
- **C5:** a new way for editors to read a declined text that is in the list. `editorial_delete` no longer answers `not_archived` for a contributor's text that has once been public.
- **C9:** `editorial_removal_preview` also gives how many accepted texts have a time, how many go to the editors, and whether the person has accepted the terms. `editorial_restore_access` also answers `is_editor`.
- **C11:** `access` gets `status` and `clean`, as agreed.

## Alternatives Rejected

- **End the person's sign-in when access is removed.** It would also sign them out of Fulcrum, and Torgny asks the database at every call anyway.
- **Store a date for deletion on each text.** Easy to show, but it must be changed every time access is given back, and one that is forgotten deletes a text too early.
- **Delete at once instead of after 30 days.** Simpler, but a mistake could not be undone, and you chose 30 days.
- **Delete the whole row for a person after 12 months.** Published texts and accepted terms would point to nothing.
- **Send an e-mail about the removal.** The approved text says that the person gets none, and an editor can write themselves.

## Assumptions & Open Questions

- [assumption] The person gets no e-mail when access is given back either, if they had accepted the terms. The page tells the editor so.
- [assumption] A day in a question or on a page is the first day when something can be deleted, in Swedish time. The deletion itself comes in the following night.
- [assumption] Links are kept for 30 days after their last day, for finding faults. The requirements give no time for them.
- [assumption] A profile that became free is deleted after 12 months, as for the person. The requirements only name profiles that belong to somebody.
- [assumption] An accepted text that an editor declines later, and that was never public, is deleted after 12 months like other declined texts.
- [assumption] The answer to a request about a published text is kept in the mailbox with the request. No new page is made for it.
- When the nightly steps run, and how many are deleted each night, is settled in the next step, NFR Requirements.
