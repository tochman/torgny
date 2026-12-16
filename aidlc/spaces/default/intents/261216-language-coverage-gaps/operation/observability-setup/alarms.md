# Alarms

No new alarm, and `monitor.yml` is unchanged. The alert "Production down" already covers the changed request: the monitor opens the newest article's link preview, which asks `articles` for that article. After three failed attempts a GitHub issue is opened for the repository owner. The monitor runs at 05:17 and 17:17 UTC, so an alert can come up to 12 hours late.

## What gives no alert

| Event | What readers see | How it is noticed |
|---|---|---|
| The lookup of the other language fails | That analysis cannot be opened. Other articles work | The log of `articles`. The monitor sees it only if the analysis is the newest article |
| The link is missing though both languages are published | The analysis without the link | The first query in `log-queries.md`, and then open the page |
| An article gets the wrong coverage area | It is listed on the wrong page, or on none | An editor sees it on the article |

## Known false alarm

Two of the latest 100 runs raised the alert, at 03:34 and 07:48 UTC on 2026-12-16, before this release. Both were a link preview that gave up waiting for the slow `articles` function. It can happen again until that function is faster.

## Escalation

Repository owner, then `operation/deployment-pipeline/rollback-runbook.md` in this record, then the status pages of Supabase and Netlify.
