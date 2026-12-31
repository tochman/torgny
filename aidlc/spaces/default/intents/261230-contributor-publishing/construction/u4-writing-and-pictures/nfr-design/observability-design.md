# How We See That It Works: Writing and Pictures (U4)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 to R-07 are findings from the review of the functional design, and NR R-01 to R-07 from the review of the quality requirements, in the order they stand there.

## Solutions

| ID | Solution |
|---|---|
| NFR7.64 | The monitor asks for a made-up address under /bilder/ and expects 404 and a header that only the function sets, `X-Torgny-Pictures: none`. The site itself would answer 200 with a page |
| NFR7.65 | `pictures` answers the question "is the cleaning late?" with yes or no and nothing else. Anybody may ask. The database works it out from the last success |
| NFR7.66 | A row for each run, with when it began, when it succeeded and how many files. Rows older than 90 days are deleted by the next run |

**After a release** the headers of a refusal are checked through /bilder/ on the live site. The headers of a picture that is public are checked by hand when the first text with pictures is published, since there is none before that (NR R-07).

## Assumptions & Open Questions

None.
