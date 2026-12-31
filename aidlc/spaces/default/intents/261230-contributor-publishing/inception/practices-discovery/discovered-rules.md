# Discovered rules

## Mandated

- ALWAYS keep at least 80% of the lines in `src/` covered by tests.
- ALWAYS write access tests for every new database function.

## Forbidden

- NEVER let a component talk directly to Supabase; it goes through the resource layer in `src/resources/`.
- NEVER start a production deploy that the change does not need.
