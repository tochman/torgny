# Technology: Leaving and Personal Data (U6)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. **No new package, service, server function or key is needed.**

## Decisions

| What | Choice | Why | Not chosen |
|---|---|---|---|
| Deleting texts and people | A nightly job in the database | It is where the data is, and each deletion is one step. Old contact messages are deleted the same way | A server function: one more thing that can be down, and it would need the right to delete everything |
| Deleting accounts | The function `access`, asked by the database every night | Accounts are deleted through the sign-in service, which the function already uses. Decided in C11 | Deleting the account's row from the database: the service does not promise that this works |
| Knowing when something is due | Worked out from the dates that exist | Nothing to keep in step when access is given back | A stored date for each text |
| Seeing that it works | The monitor that runs twice a day | Exists | A new service |
| Pictures | The nightly job that exists | The files' texts are gone, so it finds them by itself | |
| The policy | The same file and page as today | Only the words change | |
| Answering a request | Written steps with statements for the SQL editor | A few times a year at most | A page in the tool |

## Versions

As in `technology-stack.md`.

## Assumptions & Open Questions

None.
