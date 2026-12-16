# Deployment strategy

## Strategy

Everything is replaced at once, straight to production, on the merge of pull request 24 to `main`. There is no test copy. Readers see no pause. The product owner approves the merge.

One merge is one release. The records of this work go in before the merge, so that they do not cause another one.

## Order

| Step | Works with what is live before |
|---|---|
| Database | Yes. Published analyses get a new field that the live site does not read. New articles from Riksdagsmonitor get the coverage area at once |
| Functions | Yes. The answer gets one more field, which the live site does not read |
| Site | Yes. It shows the link when the field is there |

The migration locks the table of published articles for changes while it runs. Reading is not affected.

## Before the merge

1. CI on pull request 24 is green on the last commit.
2. The pull request is no longer a draft.
3. The product owner has approved the merge.

## After the release

1. The live check in the job passes.
2. Open the homepage, `/sverige` and an article.
3. When an analysis is published in both languages for the first time, open both and follow the link each way. There may be none to try with at the release.
4. The next monitoring run (05:17 and 17:17 UTC) is green.

## When the release stops

- **The speed check fails on `/eu`:** nothing has been deployed. This happens now and then, and not because of this work. Run the failed job again.
- **Anything else:** it stops everything after it. Use `rollback-runbook.md`.
