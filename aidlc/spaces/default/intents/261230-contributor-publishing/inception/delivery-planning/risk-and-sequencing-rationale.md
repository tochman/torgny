# Why This Order, and What Can Go Wrong (US-0201)

The reasons behind the order in `bolt-plan.md`, where a Bolt is one round of design, building and testing of one unit. It builds on `requirements.md`, `stories.md`, `mockups.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md` and `team-practices.md`.

## The Order

| Order | Unit | Why here |
|---|---|---|
| 1 | U1 First slice | You chose it. Everything else builds on it, and it tries what is least certain: accounts shared with Fulcrum, links by e-mail, and two kinds of people in one tool |
| 2 | U2 Getting in | It is small, and the lawyer can begin with the terms while the rest is built |
| 3 | U3 Decisions | The largest risk after U1. U4 and U5 need it |
| 4 | U4 Writing and pictures | Before U5, so that a text that was taken down can be tested with its pictures |
| 5 | U5 After the decision | Needs decisions, and is tested with pictures from U4 |
| 6 | U6 Leaving and personal data | Deletes what all the others store |

The order follows every dependency in `unit-of-work-dependency.md`. There is no deviation.

**Method.** Thin slice first, then risk. No scoring model, such as value divided by size, is used. All six go live together, so none gives value before the others, and the dependencies leave only two real choices: U2 or U3 as the second, and U4 or U5 as the fourth.

**Alternatives Rejected**

- **U3 before U2:** the larger risk would come earlier, but the lawyer would get the terms much later.
- **Two units at once:** U2 and U3 could be built side by side, but both change the same functions and pages, and you have one draft pull request to follow.
- **U5 before U4:** nobody could then test that pictures follow a text that is taken down.

## Risks

| Risk | Likelihood | Impact | What we do |
|---|---|---|---|
| Something changes for Fulcrum's readers | Low | Critical | No shared setting is changed. An account is deleted only when it is certain that Fulcrum does not use it. Tested in U1, U2 and U6 |
| A draft or a picture is seen by the wrong person | Medium | High | Drafts are kept where editors' functions do not look. Access tests for every new function |
| Findings from the reviews are forgotten | Medium | High | Each is listed below with the unit that settles it. The code plan says how |
| The database behaves differently in CI than expected, and this is found late | Medium | Medium | Pushes to the draft pull request in every Bolt |
| The lawyer wants changes in the terms that change how the tool works | Medium | Medium | The terms are sent after Bolt 2. Editing without asking and the right to use texts are the sensitive points |
| A large release at once is hard to correct | Medium | Medium | One test person first. Nobody can write before they are invited |
| E-mails end up as spam, or the shared limit is reached | Low | Medium | An address already in use, limits of Torgny's own, and an alert |
| `main` changes a lot while the work goes on | Medium | Low | `main` is merged into the branch before each Bolt |

## Findings You Accepted, and Where They Are Settled

| From | Finding | Settled in |
|---|---|---|
| Domain Design | R-01 the editors' copy is deleted too | U4, U6 |
| Domain Design | R-02 whose password a code may change | Settled in C2 of `contract-summary.md`, built in U1 and U2 |
| Domain Design | R-03, R-04, R-07 profile, byline, once public | U3 |
| Domain Design | R-05, R-08 archived texts, the name in the e-mail | U5 |
| Domain Design | R-06, R-09 removal, what remains | U6, with the invitation that was not sent in U1 |
| Units Generation | R-01 pictures of a text that was taken down | U5, built after U4 |
| Units Generation | R-02, R-03, R-04 shared test contributor, removed access, test of the whole chain | U1 |
| Units Generation | R-05 "Glömt lösenordet?" and the foot of the page | U2 |
| Units Generation | R-06 new server functions in the deploy | Every unit that makes one: U1, U4, U5 |
| Contract Design | R-01, R-06 an interrupted password, rules that disagree | U1 |
| Contract Design | R-02 a person who already has an account | U2 |
| Contract Design | R-03, R-04 a hidden profile, the page for a closed text | U3 |
| Contract Design | R-05 deleting picture files | U4 |
| Contract Design | R-07 data that screens lack | U1, U4, U5 |
| Contract Design | R-08 events and e-mails | U3, U5 |
| Contract Design | R-09 when Fulcrum's tables cannot be found | U6 |
| Contract Design | R-10 a text submitted as access is removed | U1, U6 |
| Refined Mockups | R-14 unsubmitted changes in the question about access | U6 |

## Assumptions & Open Questions

None.
