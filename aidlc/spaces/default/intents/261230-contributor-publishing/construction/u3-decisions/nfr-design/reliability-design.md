# How It Copes with Faults: Decisions (U3)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 to R-06 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.37 | Each decision is one function in the database, and everything in it is undone if any step fails |
| NFR7.38 | The newest record is compared with the call: kind, person and comment |
| NFR7.39 | The comment is kept by the article page and not by the dialog. After "somebody was first" the fields are closed but still show what was written, with a button that copies it |
| NFR7.40 | The answer with an article gets a part for contributors' texts: whose it is, name, state, suggestions, whether the profile is missing, whether anything would go along, and the records. It is empty for Torgny's own |
| NFR7.41 | Connecting writes only the byline, not the revision. The page takes away the message when the profile is saved, and does not load the article again |
| NFR7.42 | Submitting again accepts the picture addresses that the article has in its text and as its main picture. The database compares them with the article before it is overwritten |
| NFR7.43 | Submitting again keeps the source address of the main picture only if the picture is the same |
| NFR7.44 | Inviting and saving the profile are two calls. The second is made for each answer that saves the person. If it fails, the form for the profile opens with what was written |
| NFR7.45 | The answers with profiles get "hidden" and whose it is. Those with contributors get the profile's id |
| NFR5.4, NFR5.5 | Today's parts for dialogs, fields and messages. The page that takes over focuses the message |
| NFR6.4, NFR6.5 | One file of words with a test that compares the languages. U5 gets a line in its plan |

## Trying Again

| What | By itself | By a person |
|---|---|---|
| A decision or a take-back without an answer | No | The same button. The database answers as the first time |
| The profile after an invitation | No | The form that opens |

## Going Back

The site is taken back first, as always. The new columns and rules can stay: the older site adds visible profiles and cannot open contributors' articles. All six parts are released together, so there is no earlier site that knows contributors.

## Assumptions & Open Questions

None.
