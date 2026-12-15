# Deployment pipeline: questions

No questions were asked. The strategy from the earlier releases stays, and the rest follows from approved requirements:

| Subject | Answer | From |
|---|---|---|
| Strategy and environments | Every merge to `main` goes straight to production. There is no test copy | `261214-app-setup-story` and `261214-design-implementation` |
| Approval for production | The product owner approves the merge | As in every release so far |
| Rollback | Site first. The database is corrected forward | Earlier runbooks, NFR7 |
| Feature flag | None. The tool does nothing until somebody is made an editor | FR1.4, FR1.5 |
| Open sign-up | Stops the release before anything changes | FR1.5, security review M1 |
| Who can read the secrets | Only the steps that need them | Security review L6 |
