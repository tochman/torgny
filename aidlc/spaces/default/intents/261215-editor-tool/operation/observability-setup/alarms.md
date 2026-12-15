# Alarms

The monitor is unchanged in this step [Q1]. A check that fails three times in a row opens a GitHub issue for the repository owner, and the first passing run closes it.

The release itself added one condition to "Production down": `/redaktion` must show the sign-in form in a real browser. It passed in both runs after the release (16:10 and 16:26 UTC, 2026-12-15).

## What gives no alert

| Event | How it is noticed instead |
|---|---|
| Supabase's sign-in service is down. The form still shows | An editor reports that they cannot sign in |
| Public sign-up is opened again | The next release stops. A stranger's account can do nothing in the tool |
| Saving, uploading or publishing fails | The editor sees a message in the tool, and the text stays on the page |
| The function is slower than its target | A warning on the run in GitHub, which sends no message. See `slo-config.md` |

The product owner chose on 2026-12-15 to leave the first two outside the monitor [Q1].

## Escalation

Repository owner, then `operation/deployment-pipeline/rollback-runbook.md` in this record, then the Netlify and Supabase status pages. If somebody has got into the tool who should not have, start with "Shut the tool at once" in the runbook.
