# Technology: First Slice (U1)

It builds on `functional-spec.md`, `rules.md`, `requirements.md`, `contract-summary.md` and `technology-stack.md`. **No new package and no new service is needed.**

## Decisions

| What | Choice | Why | Not chosen |
|---|---|---|---|
| Rules and data | Functions in PostgreSQL, as in the editor tool | The rules are where the data is, and nobody can go around them | Rules in a server function: two places to keep safe |
| Accounts and e-mail with a code | A new server function, `access`, in TypeScript | It needs the server's key and Resend, which the database must not have | Supabase's own invitations: the shared templates, limits and one-hour time |
| Which account was made for Torgny | A mark in the account's details that only the server can change | It is made in the same step as the account, so an interrupted try can be told from somebody else's account | A note in our own table: it can be missing after an interruption |
| Codes | Web Crypto: 32 random bytes, SHA-256 | Built in, and already in use for signatures | A slow fingerprint as for passwords: not needed for random codes |
| E-mail | Resend with `fetch`. The call is moved out of the contact form to shared code | Already in use | Resend's package |
| Address of an article | A small function in the database that gives the same result as `toSlug` in `src/editorial/slug.ts`. The same examples test both (FD R-03) | Submitting stays one step in the database, and the page cannot choose an address | The page sends an address: a new thing to check |
| Password rules | Length only, checked by a few lines of shared code | See `functional-spec.md` | A package that measures strength |
| Tests | Vitest, Cypress and pgTAP. The chain runs in the job "Database tests", with a small stand-in for Resend | As today | |

## Versions

As in `technology-stack.md`. `access` uses the same version of `@supabase/supabase-js` as the other functions.

## Alternatives Rejected

- **A ready-made service for accounts and invitations:** accounts are shared with Fulcrum and must stay in Supabase.
- **A form or editor package for writing:** the editor tool's own fields are used by both.

## Assumptions & Open Questions

- [assumption] An account can be made by the server while open sign-up is closed. It is tried in CI before the rest is built. If it does not work, ADR-003 is decided again.
