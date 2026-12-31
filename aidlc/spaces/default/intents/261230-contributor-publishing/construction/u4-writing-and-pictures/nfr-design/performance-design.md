# How It Is Kept Fast: Writing and Pictures (U4)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.48 | The upload is stopped after 15 seconds, as every other call from the tool. The page then says that the picture was not uploaded. A file that arrived anyway is deleted a night later |
| NFR7.49 | Today's preparation, with 1 600 px |
| NFR7.50 | One call to the database that finds the row by its id, and one to the storage. The file is passed on as it comes, and is not held in memory. Most requests are answered by the saved copy |
| NFR7.51 | One call that finds everything by the text's id |
| NFR7.52 | Today's index on texts by contributor. The address, the day of deletion and once public come from the same row of the article |
| NFR8.7 | The pictures use today's part for pictures, which keeps their place. The address is on Torgny's own site, so no new connection is opened |

In the tool, each picture is fetched once for each page that is open, and then used wherever it is shown.

## Assumptions & Open Questions

None.
