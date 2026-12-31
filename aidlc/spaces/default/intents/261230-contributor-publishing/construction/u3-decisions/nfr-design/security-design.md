# How It Is Kept Safe: Decisions (U3)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 to R-06 from the review of the quality requirements, in the order they stand there.

**Where this document and the functional design or the requirements differ, this one applies.** The differences are listed under "What Is Changed Here".

## Three Questions About an Article

Each function asks one of these. They are three small functions in the closed schema, so each rule is in one place.

| Question | True when | Used by |
|---|---|---|
| Do editors hold it? | It is Torgny's own, or it waits, or it is accepted | Reading and saving an article, publishing, versions, pictures from Commons |
| Is it in the ordinary list? | It is Torgny's own, or it is accepted | The list, choosing an opposing view, translations, corrections |
| Is it Torgny's own? | No contributor submitted it | Links to analyses, and until U5 taking down, archiving and deleting |

| ID | Solution |
|---|---|
| NFR1.28 | Every function for editors begins with today's check of the editor |
| NFR1.29 | `contributor_take_back` takes the contributor that the page was opened for, as saving does. It checks the access before and after the locks, and answers `not_found` for another person's text |
| NFR1.30 | One function reads and locks the article, the text and the contributor. Return, decline and take-back then go through the same steps: the same call again, the state, the revision |
| NFR1.31 | Reading uses the first question and answers nothing when it is false. Functions that change look for the article itself, and answer `state_changed` with the newest record when editors do not hold it |
| NFR1.33 | Translations use the second question, analyses the third |
| NFR1.34 | Saving replaces the byline and the label with the contributor's own before anything is compared or stored |
| NFR1.35 | The functions for taking down, archiving and deleting ask the third question first |
| NFR1.36 | The records have two readers. The one for contributors has no column for a name, and gives `changed_by_editor` only when the contributor holds the text |

## When Somebody Else Decided First

An accepted text is still held by editors, so a second editor would only be told that there is a newer version (NR R-03). Therefore:

- The article page is given the newest record when it opens a contributor's text.
- `conflict` and `state_changed` for a contributor's article always carry the newest record, with name, time, what was done and the time of publication.
- If that record is not the one the page opened with, the page says "Ditt beslut gäller inte" and what was done. If it is the same, somebody has only saved, and today's conflict message is right.

## The Guard in the Database

Triggers on the tables check every write, whoever makes it (NFR1.32, NR R-01).

| Write to a contributor's article | Editors hold it | The contributor holds it, or it is declined |
|---|---|---|
| Whose it is, or the label | Refused | Refused |
| The byline | Only empty or the contributor's own profile | The same. This is what connecting a profile does |
| Everything else in it | Allowed | Refused, except in the write that also hands it to the editors. That is what submitting again does |
| Who holds it | Allowed | Allowed |
| Publishing, or changing what is public | Allowed | Refused |
| Deleting | Refused until U4 and U5 | Refused until U4 and U5 |
| A link to an analysis | Refused | Refused |
| A mark as a translation | Only when accepted | Refused |

An article can never become a contributor's afterwards. Only an insert can say whose it is.

## Profiles

| ID | Solution |
|---|---|
| NFR2.3 | The policy for `public.contributors` becomes: `visible_from` is not empty and has passed. The public function reads as a visitor, and the two search functions run with the reader's own rights, so all of them follow. The functions with the owner's rights are the editors' own, and the one that finishes drafts, which uses only the editorial desk |
| NFR2.4 | A test makes a hidden profile with a rare word and asks each public answer for it. Articles whose writer cannot be read do not occur, see below |
| NFR2.5 | The same policy applies to everybody who is signed in. Editors read profiles through their own function |
| NFR2.6 | Comments and records are in the closed schema, which no role can read. Texts become public only through `public.articles`, as today |
| NFR2.7 | Nothing changes for pictures |

**The time is set in one place.** After every change in `public.articles` of a contributor's article, a trigger locks the contributor and works out the time again: the earliest among their articles that are public or have a time. It changes nothing if the profile's time has passed. Connecting a profile calls the same function. So nobody can forget it, also not in U5, and a contributor's text cannot be public while its profile is hidden (NR R-02).

**Other articles.** Saving, setting a time and publishing refuse a hidden profile as the byline of an article that is Torgny's own. The answer is `problems`, at the byline. A profile whose time has not come counts as hidden (NR R-02, BR4.6).

**Profiles that exist.** The new column has the current time as its default. So everybody who exists is visible the moment the column is there, and so is somebody who is added by today's tool before the new site is out. Only the new function for a contributor's profile writes an empty time (NR R-05).

**The form for a profile** compares when it was last changed. That mark is no longer moved when only the visible time is set, so nobody gets a false conflict (NR R-04).

## Personal Data

| ID | Solution |
|---|---|
| NFR4.10 | The errors have a fixed sentence and the id of the article. Pages log only codes |
| NFR4.11 | The columns are in `entities.md`. U6 deletes them |
| NFR4.12 | "Kommentar till [namn]" and "Skribenten läser det här" at the field |

## What Is Changed Here

| Before | Applies now |
|---|---|
| Functional design BR2.1 and the contracts: another byline or label gives `contributor_protected` | It is not used, and the save goes through (NFR1.34) |
| Functional design, contracts: `visible_from` for existing profiles is when they were made | The moment of the release. Nobody sees a difference, since they are visible in both cases |
| Functional design BR4.3: worked out when accepting, changing a time and connecting | In a trigger, so that it always happens |
| NFR1.32 | The table above |
| NFR2.4 | Not "the feed". Torgny has none (NR R-06). The start page is meant |
| NFR2.5: a visitor cannot ask for the column | A visitor can see the time of a profile that is visible. It says nothing that the first article does not say. Hidden profiles are not given at all |
| NFR7.33 | Also publish against publish, and publish against setting a time |

## Assumptions & Open Questions

None.
