# Deployment strategy

## Strategy

Everything is replaced at once, straight to production, on the merge of pull request 14 to `main`. There is no test copy. Readers see no pause. The product owner approves the merge.

## Order

| Step | Works with what is live before |
|---|---|
| Database | Yes. Answers keep their fields and get new ones |
| Functions | Yes. The older site ignores the new fields |
| Site | Yes |

Nobody should publish an external analysis until the whole release is done. The older site cannot show one, and the older tool has no button for it.

## After the release

1. Read a list and an article on the live site.
2. Open an analysis in the tool and check that the decision and the references are shown.
3. Do not publish one until the product owner has confirmed that Riksdagsmonitor allows its texts to be published in full. The release itself publishes none.

## Tried with real analyses

Riksdagsmonitor's feed is live, and Torgny has received its first two analyses. Both were fetched on 2026-12-16 and taken through the new code in a local database: received, selected, prepared and published in Swedish and English. The text was unchanged and nothing in it was left unformatted.

| Analysis | Documents with a link | Sources behind findings, with a link | Without an address |
|---|---|---|---|
| `2026-12-15-committeeReports` | 11 | 11 | 4: votes, imf, riksbank, calendar |
| `2026-12-15-interpellations` | 18 | 16 | 2: imf, riksbank |

Readers see the names as Riksdagsmonitor writes them, for example "imf – källan har inte angett någon adress".

## When the release stops

A failed check, migration, deployment or live check stops everything after it. Use `rollback-runbook.md`.
