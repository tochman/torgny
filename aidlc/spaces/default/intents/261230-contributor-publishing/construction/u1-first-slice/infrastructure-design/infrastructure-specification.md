# Where It Runs: First Slice (U1)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 and so on are findings from the review of the NFR design.

**Nothing new is bought or set up.** The slice uses the services that Torgny already has, and adds one server function and one migration.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | One more Supabase edge function, `access`. The rest runs in the database and the browser | As for the five functions today |
| Networking | Open to calls from the site. `access` checks each caller itself, with `verify_jwt` off as for `write-draft` | A person with a link has no sign-in yet |
| Storage | The existing database, in the schema `editorial`. No files in U1 | Pictures come in U4 |
| Environments | A fresh database in CI for each pull request, and production | There is no staging, as the team has decided |
| How it is described | Migrations, `supabase/config.jsonc`, `netlify.toml` and `ci.yml`, all in the repository | As today |
| Size | The platform's own. At most 20 e-mails with a code in 24 hours | See `scalability-design.md` |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Supabase database | Database | One migration that sorts after `20261230090000`. Its indexes are listed in `performance-design.md` | It adds, and changes existing functions only so that they close contributors' articles |
| Supabase Auth | Accounts | No setting is changed | Shared with Fulcrum. Accounts are made with the server's key |
| Edge function `access` | Server function | `verify_jwt: false` in `config.jsonc`, and the same `deno.json` as `contact` | New. Must be added to the deploy by name |
| Resend | E-mail | The existing key `RESEND_API_KEY` | Shared with Fulcrum and the contact form. The daily limit is not known |
| Netlify | Site | The headers for `/redaktion` and `/redaktion/*` cover the new pages | Nothing is changed |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| `access` | U1 | U2 (password links), U6 (cleaning) | Each action checks its own caller |
| Tables for contributors, links, texts and records | U1 | U2 to U6 | Only through functions in the database |
| The code that sends e-mail | U1, taken out of the contact form | U2, U5 and the contact form | Imported by server functions only |

## Settings and Secrets

| Name | Where | Change |
|---|---|---|
| `RESEND_API_KEY` | Supabase | Already there. Used by one more function |
| Address and server key of Supabase | Given by the platform | None |
| A setting for the address of the mail service | | **Not made.** See `cicd-pipeline.md` |

## Corrections to the NFR Design

These apply instead of what the earlier documents say.

| Finding | Applies now |
|---|---|
| ND R-01 | `use` deletes an account only when the contributor's access has been removed, since no new link can be made then. Otherwise the account is left, and the next link finds it by its mark. A removal takes the same lock on the contributor as finishing does |
| ND R-04 | The limit of 15 seconds is new, and covers the calls for contributors and for `access`. The editor tool keeps its 60 seconds. In `access`, the check of the sign-in and the e-mail share 10 seconds |
| ND R-05 | The order of locks is: counter for e-mails, addresses (`editorial.slug`, as today), article, text, contributor, link. The person's state is read after the lock on the contributor, and never before |
| ND R-06 | A new try within 30 seconds of a link that has not been marked as sent or failed answers `busy`, and nothing is sent. Two first saves of the same text at once: the second is treated as a repeat |
| ND R-07 | The lock for addresses is held through the whole submission, which takes well under a second. NFR7.6 is eased to that |
| ND R-08 | NFR1.10: the code is read and removed from the address by the first part of the tool, before the password page is loaded and before any call. NFR4.4: the full list in `security-design.md` applies |

`busy` is a new answer to `invite` and `resend`, which changes C2 in `contract-summary.md`. The page shows it as "Inbjudan skickas redan".

## Assumptions & Open Questions

- [assumption] The tool can ask not to be indexed on the new addresses without any change in `netlify.toml`, since `/redaktion/*` covers them.
