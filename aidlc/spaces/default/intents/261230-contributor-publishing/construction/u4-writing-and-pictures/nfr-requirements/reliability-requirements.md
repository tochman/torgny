# How It Must Cope with Faults: Writing and Pictures (U4)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. FD R-01 to R-07 are findings from the review of the functional design, in the order they stand there.

## Requirements

| ID | Requirement | How it is checked |
|---|---|---|
| NFR7.56 | A deletion is done as a whole or not at all: the contributor's copy, the working article, its public row, kept versions, links to other articles and the records (FD R-04) | Database test that makes the last step fail |
| NFR7.57 | When a deletion gets no answer, the page finds out whether the text is still there before it says anything | Component test for both cases |
| NFR7.58 | When a picture cannot be added, the picture that was there and all that is written stay | Component and browser test |
| NFR7.59 | A picture that cannot be shown in the tool leaves a message in its place. The rest of the page works | Component test |
| NFR7.60 | The preview shows the contributor's pictures, both the main picture and those in the text, for contributors and for editors. The public article view is told how to show a picture, and does not itself load anything of the tool (FD R-02) | Component tests of both previews. The test that public pages load no code from the tool |
| NFR7.61 | A name without a public profile is shown without a link in the preview. For readers this never happens (FD R-01) | Component test |
| NFR7.62 | The cleaning deletes a file only when the database has said which. If the question or a deletion fails, the file stays, and the next night tries again | Test of the function with each step failing |
| NFR7.63 | A file that is younger than 24 hours is never deleted while its text exists | Database test |
| NFR5.6 | The upload, the preview, the question and the list pass the same checks as before, in both languages | Cypress with axe, at 320 px and wider |
| NFR5.7 | The results of an upload and of a deletion are read aloud, and focus goes where the functional design says | Component test |
| NFR6.6 | Every new word exists in Swedish and English | The test that compares the languages |

## When Something Is Down

| What is down | What happens |
|---|---|
| The storage | Pictures cannot be added or shown. Text can still be written, saved and submitted |
| The function for pictures | Readers see the article without the contributor's pictures. The description is shown or read aloud |
| The database | "Det gick inte just nu". What is written stays on the page |
| The nightly cleaning | Files remain, closed. The monitor says so |

## Assumptions & Open Questions

None.
