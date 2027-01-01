# Questions before the release: the guidebook and the films (US-0214)

Three questions could be answered from the project itself:

- **Are the checks passing?** Yes. CI run 53132890316 on commit `785b3df` passed every job.
- **Is there a database migration?** No.
- **Are the services that the release needs working?** The latest monitor run passed, and no alert is open.

## Q1. When should the guidebook and the films be released?

Merging pull request #46 to `main` starts the release. GitHub runs every test once more and then publishes the functions and the site.

- A. Now
- B. Later: the pull request stays open until you say so
- X. Other (please specify)

[Answer]: A
