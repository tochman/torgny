# Observability Setup: questions

No questions were asked. The subjects were already decided:

| Subject | Answer | From |
|---|---|---|
| What the monitor checks | That `feed` answers, and refuses a notification without a signature | NFR9 |
| Failed fetches and missed hourly reads | Shown to editors in the tool, not sent as alerts | NFR9, FR4.4, FR4.5 |
| Service levels and alerts | 99.5% of monitor runs over 30 days, p95 under 1,000 ms, alerts as GitHub issues | Earlier work |
| Tracking readers | No | Earlier work |
