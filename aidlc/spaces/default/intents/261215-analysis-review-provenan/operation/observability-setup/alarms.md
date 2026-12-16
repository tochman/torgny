# Alarms

No new alert. "Production down" already covers the changed parts: if the lists, an article's related content or the homepage fail in three attempts, a GitHub issue is opened for the repository owner, and a passing run closes it.

## What gives no alert

| Event | How it is noticed instead |
|---|---|
| A published analysis is withdrawn by Riksdagsmonitor | A flag on the article in the tool. **It stays public until an editor takes it down** |
| A published analysis gets a new version | The analysis's page says that the article has another version |
| A new analysis waits for a decision | It is listed as undecided ("Obeslutad") |
| The sources of a published article have changed | The article's page says so, and the list shows that it has changes |
| A link in an analysis stops working | Not at all. Torgny does not try the addresses. An editor marks it |

Nobody is told about these unless an editor opens the tool. The first one matters most once analyses are published: look at least on every working day, or run the first query in `log-queries.md`.

## Escalation

Repository owner, then `operation/deployment-pipeline/rollback-runbook.md` in this record, then the Supabase status page.
