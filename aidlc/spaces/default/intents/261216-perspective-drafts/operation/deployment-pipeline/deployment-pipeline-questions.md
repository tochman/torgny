# Deployment pipeline: questions

No questions were asked. The strategy from the earlier releases stays, and the rest follows from approved requirements:

| Subject | Answer | From |
|---|---|---|
| Strategy and environments | Every merge to `main` goes straight to production. There is no test copy | The earlier releases |
| Approval for production | The product owner approves the merge | As in every release so far |
| Rollback | Stop the drafts by deleting the key. Site first, after pieces by Claude are taken down. The database is corrected forward | Earlier runbooks, NFR7 |
| Feature flag | The approval of the editorial line and the key. Without both, no draft can be started | FR1.1, NFR7 |
