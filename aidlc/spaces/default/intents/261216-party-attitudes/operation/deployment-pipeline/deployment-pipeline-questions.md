# Deployment pipeline: questions

No questions were asked. The strategy from the earlier releases stays, and the rest follows from approved requirements:

| Subject | Answer | From |
|---|---|---|
| Strategy and environments | Every merge to `main` goes straight to production. There is no test copy | The earlier releases |
| Approval for production | The product owner approves the merge | As in every release so far |
| Rollback | A wrong attitude is changed in the tool. The site is rolled back in Netlify. The writer and the database are corrected forward | Earlier runbooks, FR5.3, NFR5 |
| Feature flag | None. No draft can be started until the attitudes are saved | FR3.3 |
| Who gets the right to change the attitudes | Only the product owner | Requirements, Q1 |
