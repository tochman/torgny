# Observability Setup: questions

The service level (99.5% of checks over 30 days), the response time limit (p95 under 1,000 ms), alerts as GitHub issues and the choice not to track readers were decided in the earlier work. They stay as they are.

## Question 1

The production monitor runs every 15 minutes. It does not check what this release added: the Sverige page and the function's `filters` action, which fills the filter choices. Should it?

A) Add both: the page `/sverige` and the `filters` action
B) Keep the monitor as it is
X) Other (please specify)

[Answer]: A
