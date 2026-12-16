# Deployment pipeline: questions

No questions were asked. The strategy from the earlier releases stays, and the rest follows from approved requirements:

| Subject | Answer | From |
|---|---|---|
| Strategy and environments | Every merge to `main` goes straight to production. There is no test copy | The earlier releases |
| Approval for production | The product owner approves the merge | As in every release so far |
| Rollback | The site first, then the function. The database stays and is corrected forward | Earlier runbooks, NFR3 |
| Feature flag | None. The link shows only when both languages of an analysis are published | FR1.1, FR1.3 |
