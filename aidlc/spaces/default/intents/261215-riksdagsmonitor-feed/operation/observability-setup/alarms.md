# Alarms

The release added one condition to the alert "Production down": `feed` must answer and itself refuse a notification without a signature. The check makes three attempts per run. If it still fails, a GitHub issue is opened for the repository owner as for the other checks, and a passing run closes it. It has passed on the first attempt in all nine runs since the release.

## What gives no alert

| Event | How it is noticed instead |
|---|---|
| Riksdagsmonitor has not been read for three hours | A warning with the reason on the list of analyses |
| The hourly job has stopped, or its key or address is wrong | The same warning |
| An analysis cannot be fetched or has the wrong form | It is listed under failed fetches, with the reason. It is tried again every hour |
| Notifications are refused because the two secrets differ | Analyses still arrive, but within the hour instead of at once. Riksdagsmonitor's deploy log shows `answered 401` |
| An analysis that an article builds on is withdrawn | A flag on the article in the tool |

Nobody is told about these unless an editor opens the tool.

## Escalation

Repository owner, then `operation/deployment-pipeline/rollback-runbook.md` in this record, then the Supabase status page. If something wrong comes in, start with "Stop receiving at once" in the runbook.
