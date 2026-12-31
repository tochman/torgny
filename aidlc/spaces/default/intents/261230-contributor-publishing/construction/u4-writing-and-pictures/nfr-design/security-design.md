# How It Is Kept Safe: Writing and Pictures (U4)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

**Where this document and the functional design or the requirements differ, this one applies.** The differences are listed under "What Is Changed Here".

## Who May Open a Picture

One function in the closed schema knows which pictures a version uses: the main picture, and pictures in the text. An address in an ordinary link does not count. Everything below asks it.

| Who asks | Where | Rule |
|---|---|---|
| A contributor | The storage, with the sign-in | The text in the picture's name is their own, and they have access now. It does not matter whether new terms wait to be accepted, as when they read their texts |
| An editor | The storage, with the sign-in | Editors hold the article with that id, and the picture is used in the working version, the public version, a kept version, or the contributor's copy. While editors hold the text, that copy is what was submitted or accepted |
| Anybody | The function `pictures`, without a sign-in | The public row with that id is published, its time has passed, and it uses the picture |

| ID | Solution |
|---|---|
| NFR1.37, NFR1.38 | The storage's rule for reading calls a function with the picture's name. The rule names only `contributor-pictures` |
| NFR1.39 | The rule for adding calls another function, with the name and the person. The storage itself refuses other types and more than 5 MB. There is no rule for changing, moving or deleting, so nobody can do it, also not the person who added the file (NR R-01) |
| NFR1.40 | See "Limits" |
| NFR1.41 | `pictures` takes the kind from the name's ending, never from the file. It adds `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'; sandbox` |
| NFR1.42 | One answer, made in one place: 404, no text, `no-store`. The form of the address is checked first |
| NFR1.43 | Replaced. See "The Cleaning" |
| NFR1.44 | Submitting lists the addresses in the text, and compares each with the files of the text and with the article before it is overwritten |

## Other Rules in the Same Storage Service

Rules in the storage add to each other: one wide rule would open everything. Fulcrum uses the same service, and its rules are not in our tests (NR R-04). Therefore the new storage also gets **limiting rules**. They apply on top of all others, whoever made them:

| For | The limiting rule |
|---|---|
| Reading and listing | It is another storage, or the function above says yes |
| Adding | It is another storage, or the function for adding says yes |
| Changing, moving, deleting | It is another storage |

| ID | Solution |
|---|---|
| NFR3.6 | Each limiting rule begins with "it is another storage", so nothing changes there. A test adds a wide rule and shows that contributors' pictures stay closed and that a file in another storage follows the wide rule |

## Limits

The storage can only say no. The page therefore asks the database first whether there is room (NR R-02).

- `contributor_picture_room` takes the contributor and the text, and answers `ok`, `text_full`, `day_full`, `state_changed`, `terms_required` or `not_found`.
- The rule for adding asks the same questions again, since somebody can go around the page.
- The day is counted by the account that added the file, which the storage remembers, over the last 24 hours. Deleting a draft does not start the count again. The files are gone after the night's cleaning, so a person can reach at most 200 in a day. That is accepted.
- Words: "Texten har redan 50 bilder. Ta bort någon som inte används, eller vänta till i morgon." and "Du har laddat upp 100 bilder det senaste dygnet. Försök igen i morgon."

## Not Public by Mistake

| ID | Solution |
|---|---|
| NFR2.8 | The function `pictures` asks the database at every request that is not answered from a saved copy. Nothing about being public is stored with the picture |
| NFR2.9 | A picture that may be shown is saved for 2 minutes near the reader and 3 minutes in the browser, together at most 5. Link previews lead straight to /bilder/ and not to the image service, whose copies we cannot limit (NR R-06). The preview then has the picture in its own shape, and says nothing about size and kind |
| NFR2.10 | `no-store` in both headers of a refusal |
| NFR2.11 | The tool downloads the file and makes a local address that lives as long as the page |
| NFR2.12 | Today's check of an article gets the article's id, and refuses /bilder/ with another id. The check of a profile, and of an advertisement if there is one, refuses /bilder/ altogether |

A social network that has fetched a picture for a shared link can keep it. Torgny cannot call that back, as for all pictures that have been public.

## Deleting

| ID | Solution |
|---|---|
| NFR1.45 | `editorial.once_public(article)`: `first_published_at` is filled, or the public row is published and its time has passed. The list, the page, the deletion and the guard all ask it |
| NFR1.46 | The guard lets a deletion of the article and of its public row through when `held_by` is the contributor, the text is a draft or returned, and it has never been public. A cancelled time in U5 can leave a public row, so that row is covered already |
| NFR1.47 | `contributor_delete` takes the contributor that the page was opened for, as saving does. It checks the access before and after the locks |

The function deletes in this order, in one step: the links to other articles, the kept versions, the public row, the records, the article, and the contributor's text. The guard reads the text, so that is last.

## The Cleaning

The cleaning only does what is due anyway. So anybody may start it, as with the e-mails of the contact form, and there is no secret that somebody must set (NR R-03). It does nothing if it has succeeded in the last 20 hours. A caller learns only that it was received.

The function asks the database for at most 1 000 names, deletes those files, and says how it went. The database gives a name only if the text is gone, or if the file is more than 24 hours old and its name is nowhere in the text, the article, the public row or a kept version. It looks for the name in any form, also as a link, so it keeps a file too much rather than too little.

## Personal Data

| ID | Solution |
|---|---|
| NFR4.13 | Today's preparation is used as it is |
| NFR4.14 | `pictures` logs a code and never the address. The cleaning logs a number |
| NFR4.15 | The deletion leaves no row. Nothing is written to the list of removed articles, which keeps a headline |
| NFR4.16 | The function that gives search words their article asks whether the article is Torgny's own |
| NFR2.5 | Still applies to everybody else. Contributors now get the name in their own hidden profile, as NFR4.17 says |
| NFR4.17 | `tool_me` also gives a contributor their `byline`: the name in the profile, or the one in the invitation if there is no profile. Address, role and portrait come along only when the profile is visible |

## What Is Changed Here

| Before | Applies now |
|---|---|
| NFR1.37: a person who has not accepted the terms is refused | It concerns pictures that are not public. An invited person who has never accepted any terms is refused. A contributor with a new version to accept can open, but not add (NR R-05). The tests also try a former editor |
| NFR1.39: "that are not theirs" | Nobody can replace, rename, move or delete a file, whoever added it. Listing gives only names that the person may open. The tests try each of them as the owner, also after submission and publication (NR R-01) |
| NFR1.43: only the site's own job can start the cleaning | Anybody can, without effect if nothing is due (NR R-03) |
| NFR2.9: a copy outside Torgny's storage | Copies that Torgny's own services keep. Link previews use the picture itself (NR R-06) |
| Functional design BR2.3: the "submitted version" | The contributor's copy, while editors hold the text (FD R-05) |
| Functional design BR6.2 | The public row is also deleted (FD R-04) |

## Assumptions & Open Questions

None.
