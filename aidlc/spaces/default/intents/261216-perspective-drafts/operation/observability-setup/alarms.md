# Alarms

The alert "Production down" has one new condition: `write-draft` must answer a stranger with its own refusal (401), in one of three attempts. It costs nothing and starts no draft. If it fails, a GitHub issue is opened for the repository owner, and a passing run closes it. The monitor runs at 05:17 and 17:17 UTC, so an alert can come, or stay open, up to 12 hours late.

## What gives no alert

| Event | How it is noticed instead |
|---|---|
| A draft fails | The analysis's page says so, and why |
| The month's budget is used up | The tool says so when an editor asks for a draft. The cost is shown on the analysis's page |
| The AI key has stopped working | The attempt fails with that reason |
| **A published piece by Claude builds on an analysis that has been changed or withdrawn** | A flag in the tool. **It stays public until an editor takes it down** |

Nobody is told about these unless an editor opens the tool. The last one matters most: look on every working day once such pieces are published, or run the third query in `log-queries.md`.

## Known false alarm

Two of the latest 100 runs raised the alert, at 03:34 and 07:48 UTC on 2026-12-16, before this release. Both were a link preview that gave up waiting for the slow `articles` function. Readers could open the site all the time. It will happen again until that function is faster.

## Escalation

Repository owner, then `operation/deployment-pipeline/rollback-runbook.md` in this record, then the status pages of Supabase and Anthropic.
