# How It Copes with Faults: Writing and Pictures (U4)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.56 | One function in the database. Everything in it is undone if any step fails |
| NFR7.57 | Without an answer, the page asks for the text. Gone means deleted. Still there means that it says so and offers a new try. No answer to that either means that it says that it does not know |
| NFR7.58 | The address in the form changes only when the file is stored |
| NFR7.59 | See "Pictures in the Tool" |
| NFR7.60 | See "Pictures in the Tool" |
| NFR7.61 | The article view shows the name as plain text when the writer has no address. Public data always has one |
| NFR7.62 | The database marks a cleaning as successful only when the function says that the files are gone. A file that is already gone counts as deleted |
| NFR7.63 | The age is compared in the same question that lists the files |
| NFR5.6, NFR5.7 | Today's parts for fields, dialogs and messages |
| NFR6.6 | One file of words, with a test that compares the languages |

## Pictures in the Tool

The public parts that show pictures get one small addition: before a picture is shown, they ask "which address should I use?". On the site the answer is always the same address, and nothing is loaded. The tool gives another answer for addresses under /bilder/: a local copy, fetched with the sign-in (FD R-02).

- It covers the main picture and those in the text, for contributors and editors, because both previews use the same public parts.
- The check of addresses is made before this step, on the stored address, and does not have to know about local copies.
- While the copy is fetched, the place is empty and has its size. If it fails, the place says "Bilden kunde inte hämtas.", and the description is still there.
- The local copies are released when the person leaves the page.
- The answer is an ordinary React context with a default, so the public code has no knowledge of the tool.

## Trying Again

| What | By itself | By a person |
|---|---|---|
| An upload | No | Choose the file again. It gets a new name |
| Showing a picture in the tool | No | Open the page again |
| A deletion | No | The same button |
| The cleaning | The next night | An administrator can start it, as the instructions say |

## Going Back

The site is taken back first, then the functions. The new storage and its rules stay. If the older site is shown while a contributor's article is public, its pictures still have addresses under /bilder/, which the older site does not know. The instructions say that such an article then shows its descriptions until the site is corrected.

## Assumptions & Open Questions

None.
