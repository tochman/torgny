# How It Handles Many at Once: Decisions (U3)

It builds on `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` and `contract-summary.md`. FD R-01 and so on are findings from the review of the functional design, and NR R-01 to R-06 from the review of the quality requirements, in the order they stand there.

## The Order of Locks

It is the order from the first slice: counter for e-mails, addresses, article, text, contributor, account, link. The public row of an article is locked with the article, and a profile after its contributor.

| Step | Takes |
|---|---|
| Save | Addresses, article |
| Submit | Addresses, article, text, contributor |
| Return, decline, take back | Article, text, contributor |
| Publish, set or change a time | Article, text, contributor, profile |
| Connect a profile, or write one for a contributor | Addresses, the contributor's articles by id, contributor, profile |

## Solutions

| ID | Solution |
|---|---|
| NFR7.33, NFR7.34 | The second call waits for the article, and then sees the state that the first one left |
| NFR7.35 | Publishing locks the contributor so that nobody else can hold it, before the time is worked out. The second call then sees the first one's time |
| NFR7.36 | Connecting takes the lock for addresses, so no new text can be submitted in between. It never waits for an article while it holds the contributor |

Submitting also takes the contributor for itself alone, since it now reads which profile the byline is.

## When to Think Again

- More than 50 contributors, or more than 5 editors who decide at the same time.

## Assumptions & Open Questions

None.
