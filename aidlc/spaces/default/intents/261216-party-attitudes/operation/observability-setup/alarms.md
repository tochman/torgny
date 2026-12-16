# Alarms

No new alert. The monitor already checks that the tool shows its sign-in form and that `write-draft` refuses a stranger. A failure opens a GitHub issue for the repository owner, and a passing run closes it. The monitor runs at 05:17 and 17:17 UTC, so an alert can come up to 12 hours late.

## What gives no alert

| Event | How it is noticed instead |
|---|---|
| No attitudes are saved, so no draft can be written | The tool says so when an editor asks for a draft, with a link to the page |
| Somebody changes the attitudes | The page shows who and when. Nobody is told |
| The page for the attitudes fails | The page says so. The monitor cannot sign in, so it does not see it |
| A visitor could read the attitudes | The database tests stop it before a release. It was also tried live after this release, and refused |

With one editor, who is also the only one to have the right, this is enough. If more people get the right, a message about each change could be worth building.

## Escalation

Repository owner, then `operation/deployment-pipeline/rollback-runbook.md` in this record, then Supabase's status page.
