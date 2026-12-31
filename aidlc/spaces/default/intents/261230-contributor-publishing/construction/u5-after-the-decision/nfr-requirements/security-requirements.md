# How It Is Protected: After the Decision (U5)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. Everything that was required of the first four parts still applies, and the numbers go on from there. FD R-01 to R-07 are the findings from the review of this part's functional design, in the order they stand in `reviews/review-01.md`. Where a requirement here says more than the functional design, this document decides.

## What Is New to Protect

| What | From whom |
|---|---|
| A text that the contributor is working with again | Editors, also those who could read it a moment before |
| A text that was taken down | Readers |
| Names, addresses and headlines in the queue for e-mails | Everybody, and being kept for longer than needed |
| The daily number of e-mails | Being used up, so that the contact form, invitations or Fulcrum cannot send |
| A text that has been public | Being deleted by its writer |

## Who May Do What

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.48 | Taking down, cancelling a time, archiving and restoring a contributor's text refuse a visitor, a contributor, an editor whose right has been removed and somebody with only a Fulcrum account. Deleting permanently also refuses an editor who is not an administrator | Database test for each function and each case |
| NFR1.49 | From the contributor's first saved change until the text is submitted, no function gives an editor any part of the text, its pictures or its kept versions. Only the headline that editors last had, the contributor's name and the records are given | Database test that calls every function for editors with such a text and looks for a rare word |
| NFR1.50 | While the editors hold a text that was taken down, they can save and publish it, but not change whose it is or its label, and not return or decline it | Database test for each |
| NFR1.51 | The guard in the database allows only the new steps: taking down, restoring, leaving the archive, and the two deletions in BR5.1 and BR5.2. Every other direct change is still refused | Database tests that try to change the tables directly, in each state |
| NFR1.52 | A contributor can mark only their own text as opened, and the call changes nothing else | Database test with another person's text |
| NFR1.53 | The tables for e-mails are closed to everybody. Only the server's own key can take e-mails from the queue and record how it went | Database test for a visitor, a contributor and an editor |
| NFR1.54 | Anybody may ask the function `mail` for `status` and `send`, as with the contact form. The first answers only yes or no. The second sends only what is due, so calling it many times sends nothing more | Test of the function, and a database test that takes the queue twice |
| NFR1.55 | The headline and the name are put in the e-mail as plain text on one line of their own, and never in its subject or its addresses | Unit test with line breaks and web addresses in both |

## Not Public by Mistake

| ID | Requirement | How it is checked |
|---|---|---|
| NFR2.13 | From the moment that a text is taken down or archived, no public page, list, search, link preview, feed or public answer from the server gives it. Copies near the readers follow the times of today's pages, and its pictures at most 5 minutes (NFR2.9) | Database test of each public function. The test of the whole chain |
| NFR2.14 | A text whose time is cancelled does not become public when that time comes | Database test with a time that passes |
| NFR2.15 | A profile that was to become visible at a cancelled time is hidden again if no other text of its contributor is public or has a time | Database test with one text and with two |

## Personal Data

| ID | Requirement | How it is checked |
|---|---|---|
| NFR4.18 | The name, the address, the headline and the article's address are gone from the queue in the same step as the e-mail is sent or given up. No e-mail waits for more than three days, so nothing is kept longer than that | Database test for sent, given up and replaced |
| NFR4.19 | Logs from sending have only ids and codes. What the mail service answers is never read or logged | Test that catches the log |
| NFR4.20 | When a contributor deletes a text, the headline and the address are also gone from the archive's records and from e-mails that wait (FD R-04). When an administrator deletes one, the archive's record is kept, as for every article | Database test that looks for a rare word in every table, for both |
| NFR4.21 | A picture file in Torgny's open storage that only a deleted text used is removed the next night. Before it is removed, the database looks again that nothing uses it (FD R-03) | Database test where another article starts to use the file in between |
| NFR4.22 | An e-mail that waits for a person whose access is removed is given up at the next attempt | Database test |

## Fulcrum

| ID | Requirement | How it is checked |
|---|---|---|
| NFR3.7 | No shared setting is changed. The e-mails use Torgny's own sender and never the sign-in service's templates | `ci.yml` as today. No step changes a setting |

## The E-mail Limit

| ID | Requirement | How it is checked |
|---|---|---|
| NFR9.8 | At most 20 e-mails about texts are sent in 24 hours, for the whole of Torgny. Those that were sent and those that are being sent count. An attempt that failed does not, since one e-mail that always fails would otherwise use up the day | Database test with the 20th and the 21st, and with one that fails every hour |
| NFR9.9 | The limits for invitations (20), passwords (10) and the contact form (50) are counted by themselves. None of them can use another's | Database test that fills one and tries the others |
| NFR9.10 | An e-mail that meets the limit waits for the next hour, and the oldest goes first | Database test |

## Assumptions & Open Questions

- [assumption] 20 a day is about four times what is expected (`scalability-requirements.md`). All of Torgny's limits together are then 100 a day. What Resend allows, and what Fulcrum uses of it, is still to be looked up before the release. The number is in one place and can be changed.
- [assumption] An editor who had the text open when the contributor saved a change can still see what is on their screen. The next thing they do is refused.
