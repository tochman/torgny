# Questions before the release: clapping for an article (US-0311)

Three questions could be answered from the project itself:

- **Are the checks passing?** Yes. CI run 53269700323 on commit `8f88148` passed every job.
- **Is there a database migration?** Yes, one: `20270102090000_article_claps.sql`. It adds tables and functions and removes no data. The site that is live before the release keeps working with it. It is tested in CI against real Supabase.
- **Is what the release needs in place?** The key `CLAP_ADDRESS_KEY` is set, and the product owner has approved version 4 of the privacy policy.

## Q1. When should claps be released?

Merging pull request #48 to `main` starts the release. GitHub runs every test once more and then publishes the database change, the functions and the site. Before the site is changed, the release checks that the server sees readers' addresses. If it does not, the release stops there and the live site stays as it is.

- A. Now
- B. Later: the pull request stays open until you say so
- X. Other (please specify)

[Answer]: A
