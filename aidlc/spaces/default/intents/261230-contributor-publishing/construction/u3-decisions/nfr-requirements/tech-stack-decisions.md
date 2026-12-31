# Technology: Decisions (U3)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. **No new package and no new service is needed.**

## Decisions

| What | Choice | Why | Not chosen |
|---|---|---|---|
| Decisions | Functions in the database, called directly by the page, as for all articles | State, copy and record change together | A server function: one more step that can fail |
| Publishing | Today's function, which also does what is special for a contributor's text | The same checks for everybody (FR7.3) | A function of its own: two sets of rules that drift apart |
| When a profile is seen | A time in the row, and the database's own rule for who reads what | The site's function already reads as a visitor, so every public page follows | A job that opens profiles: it can be late |
| The page for a submitted text | Today's article page with a panel | Editors know it, and there is one editor to maintain | The page from the first slice, which only reads. It is removed |
| Several people at once | Locks on rows, in one order, and the lock that saving takes today | It is how the tool works already | A queue |

## Versions

As in `technology-stack.md`.

## Assumptions & Open Questions

None.
