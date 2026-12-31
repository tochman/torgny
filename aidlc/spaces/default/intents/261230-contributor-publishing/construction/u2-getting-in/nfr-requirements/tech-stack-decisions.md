# Technology: Getting In (U2)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. **No new package and no new service is needed.**

## Decisions

| What | Choice | Why | Not chosen |
|---|---|---|---|
| A forgotten password | The same function, the same kind of link and the same page as for an invitation | One place to keep safe, and no shared setting is changed | Supabase's own e-mail for a new password: its text, sender and time are shared with Fulcrum |
| Work after the answer | The platform's own way to go on after an answer, `EdgeRuntime.waitUntil` | It is built in, and nothing has to be stored | A queue: an e-mail with a code may never be stored |
| One use at a time for an account | A lock in the database on the account's id | It works for editors, who are not contributors | A lock on the contributor |
| Ending sign-ins | By the server, in the same call that sets the password. A test shows whether the account service already does it. If not, `access` ends them itself | It must not depend on a page that somebody may close | Ending them from the page |
| The text of the terms | In the code, in the same form as the privacy policy | Changes are reviewed and have a history, and the page needs no database | In the database: the page could then be empty |
| The version of the terms | A date, in the code and in the database, with a test that compares them | The database must know it to refuse | Only in the code |

## Versions

As in `technology-stack.md`.

## Assumptions & Open Questions

- [assumption] The account service ends earlier sign-ins when the server sets a password. It is the first thing that is tested. Either answer works with the design.
