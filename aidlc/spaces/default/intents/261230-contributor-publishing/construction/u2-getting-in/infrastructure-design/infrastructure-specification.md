# Where It Runs: Getting In (U2)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 and so on are findings from the review of the NFR design.

**Nothing new is bought or set up.** This part adds one migration, one more action in `access` and one public page.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | The same function `access`, the database and the browser | A forgotten password uses the same links as an invitation |
| Networking | As in the first slice. `forgot` is open to everybody, like `open` and `use` | Somebody who has forgotten the password has no sign-in |
| Work after the answer | `EdgeRuntime.waitUntil`, as in the contact form | The platform keeps the function going until the e-mail has been sent |
| Storage | The existing database, in the schema `editorial`. The text of the terms is in the code | |
| Environments | A fresh database in CI, and production | As the team has decided |
| How it is described | Migrations, `netlify.toml`, `ci.yml` and `monitor.yml` in the repository | As today |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Supabase database | Database | A migration of its own, after the first slice's `20261231090000` | The first slice's file is tested and stays as it is. Functions that change are replaced in the new one |
| Supabase Auth | Accounts | No setting is changed | Shared with Fulcrum. Passwords are set with the server's key |
| Edge function `access` | Server function | `verify_jwt: false`, as today | Already in the deploy |
| Resend | E-mail | The existing key | At most 10 more e-mails in 24 hours |
| Netlify | Site | No change. `/skribentvillkor` gets the site's ordinary headers and may be indexed. `/redaktion/*` already covers the page for passwords | |
| The function for shared links | Site | Gets the title and description of the terms | It is built from the same code as the site |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Versions and accepted versions | U2 | U6 (deleting), and every function that lets a contributor write | Only through functions in the database |
| The check that the terms are accepted | U2 | U3, U4 and U5, in each new function that writes | One function in the closed schema |
| The helper that makes a contributor in tests | U1 | U2 changes it once. U3 to U6 use it | Tests only |

## Settings and Secrets

No new setting and no new secret.

## Corrections to the NFR Design

These apply instead of what the earlier documents say.

| Finding | Applies now |
|---|---|
| ND R-01 | A link that is in use is never stopped by a newer e-mail. If the account service does not end earlier sign-ins by itself, the server does it directly after the password has been set, in a call of its own that needs no working link. If the function dies between the two, the person has not got an answer, and the page asks them to try the link again. Then both steps are done again |
| ND R-02 | An account that is tied to a contributor belongs to that one and to nobody else, also when the access is removed. It can then not accept an invitation to another contributor. The answer is `none`, and never an error from the database |
| ND R-03 | `access_forgot` also answers with the id of the contributor or the editor, for the log |
| ND R-04 | When the versions differ, the page shows both at once: "Ladda sidan igen", and where to write if that does not help. It does not have to know whether it has been loaded again |
| ND R-05 | The terms are not changed when the site is taken back. The old site has no pages for contributors, so nobody needs them |
| ND R-06 | NFR4.9 and NFR7.27 to NFR7.29 are covered in `observability-design.md` and `security-design.md`, and are listed in this step's `traceability.json` |

## Assumptions & Open Questions

None.
