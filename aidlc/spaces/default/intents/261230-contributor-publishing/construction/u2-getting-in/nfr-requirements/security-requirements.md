# How It Is Protected: Getting In (U2)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. Everything that was required of the first slice still applies, and the numbers go on from there. FD R-01 and so on are the findings from the review of this part's functional design, `reviews/review-01.md`. Where a requirement here says more than the functional design, this document decides.

## What Is New to Protect

| What | From whom |
|---|---|
| The password of an account, which also applies in Fulcrum | Everybody except the person who reads the account's own mailbox today |
| Who has an account, and who has access | Somebody who asks for a new password, and editors who invite |
| An invitation to somebody who already has an account | Everybody else who has an account |
| The proof of what a contributor has accepted | Being changed afterwards |

## Whose Password a Link May Change

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.16 | The account is found by the address it has now in the account service, and only if that address is confirmed. Access is then checked from the id of that account. The e-mail goes to that same address, never to the one saved on the contributor (FD R-02) | Database test with an account whose address has been changed: the old address gives nothing, and the new one gets the e-mail |
| NFR1.17 | A link is made only for an editor, or for a contributor who is not removed and whose account is tied. An account that is deleted, blocked or only in Fulcrum, and an invited person whose account is not tied, get no link | Database test for each case |
| NFR1.18 | The link names one account. When it is used, the same checks as in NFR1.17 are made again on that account, and that its address is still the one the e-mail went to | Database tests where access is removed, the account is blocked and the address is changed between the e-mail and the use |
| NFR1.19 | Only one link for an account can be in use at a time, also when the person is an editor. The account is what is locked and compared, not the contributor (FD R-03) | Test in CI with two links for one editor used at the same moment: one password is set and the other call answers `busy` |
| NFR1.20 | Using a link for a password changes nothing about a contributor: not the state, the terms or what the account was made for (FD R-03) | Database test that compares the row before and after |
| NFR1.21 | The server ends all earlier sign-ins of the account before the link is used up. The page has no part in it (FD R-05) | Test in CI with a real account service: a sign-in from before the change cannot be renewed |
| NFR1.22 | A sign-in that is already given out works until it runs out, at most one hour. The page and the e-mail say "andra enheter loggas ut inom en timme" | Test of the words |

## Accounts That Already Exist

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.23 | An account gets an invitation only by its confirmed address, only while the person is invited and has no account tied, and only when the person accepts the terms | Database tests: an address that is not confirmed, another address, an active contributor and a removed one are all refused |
| NFR1.24 | An account that carries the mark of this contributor is saved as made for Torgny when it is tied. All others are saved as not made for Torgny (FD R-07) | Database test of both |
| NFR3.3 | Inviting, signing in and accepting change nothing in an account that exists | Test in CI: the same details and the same password before and after |
| NFR3.4 | What an editor sees is the same whether or not an address has an account: the answer, the list and the time it takes. Which of the two e-mails was sent is in no log | Test of the function with both kinds. The same steps are taken for both |
| NFR3.5 | No shared setting is changed. Three live settings must be looked up before the release, since the invitation relies on them: that sign-up is closed, that a new address must be confirmed, and which ways to sign in are on (FD R-04) | Sign-up is checked at every deploy, as today. The others are in the list for the release |

## The Terms

| ID | Requirement | How it is checked |
|---|---|---|
| NFR1.25 | The database decides whether the terms are missing, at every save and submission. A person who goes around the page is refused too | Database test for every function that writes |
| NFR1.26 | An invited person who has not accepted can read and write nothing. An active person who must accept a new version can read their texts through the database, but not save or submit. The page shows only the terms to both when they sign in (FD R-10) | Database tests of both, and a component test |
| NFR1.27 | No function in the tool can change or remove what somebody has accepted | A test that lists all grants |
| NFR2.2 | Before the terms are accepted, nothing about an invited person is in any public answer | The same rare word as in the first slice, now as the name |

## Personal Data

| ID | Requirement | How it is checked |
|---|---|---|
| NFR4.6 | `forgot` logs the action, the outcome and a code, and the id of the contributor or the editor only if an e-mail was made. It never logs the address | Test that catches the log |
| NFR4.7 | The table of what was accepted holds the id, the version and the time. Nothing about the device or the network | Listed for the privacy policy in U6 |
| NFR4.8 | The address is sent to `access` in the body of the call and never in an address | Component test |

## The Number of E-mails

| ID | Requirement | How it is checked |
|---|---|---|
| NFR9.4 | At most 3 e-mails for a new password to one account in 24 hours, and at most 10 for the whole of Torgny | Database tests at both limits |
| NFR9.5 | E-mails for passwords and for invitations are counted apart, so nobody can stop invitations by asking for passwords. The 20 a day for invitations stay (FD R-06) | Database test: 10 passwords, and the 20th invitation is still sent |
| NFR9.6 | A limit that is reached is not said on the page. It is in the log as an error | Test of the function |

## Assumptions & Open Questions

- [assumption] Together with the contact form's 50, Torgny can send at most 80 of these e-mails a day. That fits within 100, which Resend's free plan allowed when I last knew. What Fulcrum uses is not known, and the limit is looked up before the release.
- [assumption] Somebody who has been given an account in Fulcrum is the person whose address it has. How Fulcrum makes its accounts has not been looked at. If somebody there could make a confirmed account for another person's address, they could accept an invitation to that address. That belongs to the question about Fulcrum that must be settled before the release.
- There is no limit on how many times the page can be asked. A question that leads to no e-mail costs one look in the database.
