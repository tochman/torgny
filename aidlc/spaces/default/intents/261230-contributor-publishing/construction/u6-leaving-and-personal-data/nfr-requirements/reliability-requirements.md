# How It Must Cope with Faults: Leaving and Personal Data (U6)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. FD R-01 to R-12 are findings from the review of the functional design, in the order they stand there. Where this document says more than the functional design, it decides.

## Profiles When a Person Is Erased

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.93 | An erased person's row keeps the profile that readers have seen. When an editor chooses it for a new person, it moves to that person's row in the same step (FD R-01) | Database test |
| NFR7.94 | An article keeps the byline it has. The guard in the database asks whether a byline is the writer's own profile only when it changes. The articles of an erased person can therefore still be corrected, taken down, published again and deleted, before and after the profile has moved (FD R-01) | Database test of each, before and after |
| NFR7.95 | A profile that readers have seen is never hidden again by moving, by a text that is taken down or by an erased person | Database test |

## Deleting

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.96 | Each text and each person is deleted as a whole or not at all, in a step of its own. One that fails is noted, and the rest go on | Database test that makes one in the middle fail |
| NFR7.97 | Directly before each deletion the text or the person is locked and looked at again. Access that was given back, a text that was accepted and a new submission are seen | Test in CI with a deletion and each of these at the same moment |
| NFR7.98 | Nothing is deleted a day too early: 30 days and 12 months are counted from the exact time, and the day that the pages show is that day in Swedish time or the one after | Database test just before and just after, and with 29 February and the change to summer time |
| NFR7.99 | A night that is missed is made up for the next night, in the same order | Database test |
| NFR7.100 | An account that could not be deleted is tried again every night. If it is already gone, that counts as done | Test of the function with a stand-in that fails, and one that says "not found" |
| NFR7.101 | A text that has been public or accepted is never deleted by itself, but for a declined one that was never public (BR3.3) | Database test of every state with every combination of once public, accepted and removed |

## Removing and Giving Back

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.102 | A removal is done as a whole or not at all, with the texts, the links, the e-mails and the profile | Database test that makes the last step fail |
| NFR7.103 | The numbers in the question are true for the moment they are read. Each text is counted in exactly one line, as in the table below (FD R-09) | Database test with one text in each state |
| NFR7.104 | When no answer comes, the page reads the list again before the person can try once more | Component test |
| NFR7.105 | An editor who has a text of the person's open keeps what they wrote on the page and can copy it | Component test |

| The text | Line in the question |
|---|---|
| Never accepted: draft, returned, declined, or waiting | "[3 opublicerade texter] raderas [datum] …" |
| Waiting, in any of these | Also "[1 text] som väntar tas tillbaka." |
| Once public or accepted, not published or scheduled now | "[1 text] som har varit publicerad eller godkänd blir kvar hos redaktionen." |
| The same, held by the contributor or waiting, with something that is not in the last public or accepted version | Also "Ändringar som inte har godkänts i dem raderas [datum]." |
| Declined, accepted once but never public | "[1 avböjd text] raderas 12 månader efter beslutet, som förut." |
| Published, scheduled | "[1 publicerad] och [1 schemalagd] text påverkas inte …" |

## Words That Change

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.106 | The answer for the address of a removed person says whether they have accepted the terms, and until which day unpublished texts are kept. The words do not say whether there were any: "Opublicerade texter finns kvar till [datum]." or "Opublicerade texter raderades [datum]." (FD R-08) | Database test. Component test of both |
| NFR7.107 | Where editors see the name of a person who has been erased, they see the name on the profile, or "Tidigare skribent" if there is none. The database may answer without a name (FD R-10) | Database test, and component test of each page |

## Pages

| ID | Requirement | How it is checked |
|---|---|---|
| NFR5.10 | The new dialogs, the page for a declined text and the policy pass the same checks as before, in both languages | Cypress with axe, at 320 px and wider |
| NFR5.11 | When the numbers have come, and when a removal is done, that is read aloud, and the focus is never lost | Component test |
| NFR6.8 | Every new word in the tool and the whole policy exist in Swedish and English | The test that compares the languages |
| NFR7.108 | An editor tool that was open before the release keeps working, also with the new state and the new kind of record | Test of today's page with the new answers |

## The E-mail Limits

| ID | Requirement | How it is checked |
|---|---|---|
| NFR9.11 | An e-mail that got no answer counts for 24 hours, also when a later attempt is refused | Database test: no answer, then refused, then the limit |
| NFR9.12 | Giving access back sends an invitation within the same limit as today, 20 in 24 hours | Database test at the limit |

## When Something Is Down

| What is down | What happens |
|---|---|
| The nightly job | Everything waits for the next night. The monitor says so when it is a day late |
| The function `access` | Texts and people are deleted as usual. Accounts wait. Removing access works, but no invitations can be sent |
| The sign-in service | Accounts wait. Nobody can sign in, as today |
| Fulcrum's tables have changed | Accounts are kept, and the monitor says so |

## The Way Back

- A deletion cannot be undone from the tool. For the days that the provider keeps backups, a whole backup can be restored beside the live database, as `supabase/README.md` says today.
- The site and the functions can go back to the version before. The nightly deletion then goes on, since it is in the database. The steps say how to stop it with one statement.

## Assumptions & Open Questions

None.
