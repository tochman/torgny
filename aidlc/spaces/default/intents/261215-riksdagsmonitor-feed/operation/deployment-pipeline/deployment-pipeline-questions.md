# Deployment pipeline: questions

No questions were asked. The strategy from the earlier releases stays, and the rest follows from approved requirements:

| Subject | Answer | From |
|---|---|---|
| Strategy and environments | Every merge to `main` goes straight to production. There is no test copy | The earlier releases |
| Approval for production | The product owner approves the merge | As in every release so far |
| Rollback | Site first. The database is corrected forward | Earlier runbooks, NFR7 |
| Feature flag | None. Without a secret, notifications are refused. Without the feed, the list is empty | NFR7 |
| Wait for Riksdagsmonitor's feed | Not needed. The hourly read starts to find analyses when the feed is live | NFR7 |
