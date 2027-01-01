# Questions before the release: changing a published text (US-0211)

Three questions could be answered from the project itself:

- **Are the checks passing?** Yes. CI run 53188891104 on commit `474698d` passed every job.
- **Is there a database migration?** Yes, one: `20270101090000_published_changes.sql`. It adds tables and functions and removes no data. The site that is live before the release keeps working with it. It is tested in CI against real Supabase.
- **Are the services that the release needs working?** The latest monitor run, 2027-01-01 17:19 UTC, passed, and no alert is open.

## Q1. When should changes to published texts be released?

Merging pull request #47 to `main` starts the release. GitHub runs every test once more and then publishes the database change, the functions and the site. The new guidebook and film 4 go out at the same time.

- A. Now
- B. Later: the pull request stays open until you say so
- X. Other (please specify)

[Answer]: A
