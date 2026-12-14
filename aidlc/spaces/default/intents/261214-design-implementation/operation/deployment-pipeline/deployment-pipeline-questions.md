# Deployment Pipeline — Questions

The existing pipeline (`.github/workflows/ci.yml`) stays as set up for the first story: production deploys on every merge to `main`, no manual approval, followed by a smoke check. This work adds a `lighthouse` job the deploy waits for. Three questions remain about deploying this change.

## Question 1
The content-model migration drops `articles.author_name`, and the pipeline applies migrations before it deploys the new function. Between those two steps (about a minute), the live `articles` function still asks for `author_name` and returns errors. How should this first deploy handle it?

A) Expand, then contract: this migration only makes `author_name` optional (no longer required) and keeps it; a later migration drops it once the new function is live. No error window.
B) Accept the window: production has one article and no audience yet, so about a minute of errors is acceptable.
C) Add a manual step: pause deploys, apply the migration and the function by hand together, then resume.
X) Other (please specify)

[Answer]: A

## Question 2
The smoke check today loads the home page, one article route and calls the function's `list` action. What should it check after this change?

A) Add the new parts: also call the `home` action, load `/eu` and a contributor page, and check that the homepage slots answer with HTTP 200.
B) Keep the current checks unchanged.
X) Other (please specify)

[Answer]: A

## Question 3
Running the speed check locally creates a `.lighthouseci/` folder. `.gitignore` is your file, so it was not changed. Should it be added?

A) Yes, add `.lighthouseci/` to `.gitignore`.
B) No, leave `.gitignore` as it is.
X) Other (please specify)

[Answer]: A
