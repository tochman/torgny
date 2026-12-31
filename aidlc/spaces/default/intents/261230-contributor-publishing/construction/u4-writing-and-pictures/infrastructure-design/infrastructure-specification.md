# Where It Runs: Writing and Pictures (U4)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-04 are the findings from the review of the NFR design, in the order they stand there.

**Nothing new is bought.** This part adds one storage, one server function, one nightly job and one address on the site. All of them are described in the repository.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | The database, the browser and one new server function | Only a server function can show a file to a reader after asking, and delete files |
| Networking | Readers use Torgny's own address, which Netlify passes on. The tool calls the storage directly | One address that does not change. The sign-in never passes through Netlify |
| Storage | A new storage, `contributor-pictures`, in the Supabase project that exists | ADR-004 |
| Environments | A fresh local Supabase in CI, and production | As the team has decided |
| How it is described | Migration, `netlify.toml`, `supabase/config.jsonc` and `ci.yml` | As today |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Supabase database | Database | The migration `20261231120000_contributor_pictures.sql` | Earlier files stay as they are |
| Supabase Storage | Files | `contributor-pictures`: not open, at most 5 MB, JPEG and WebP | Made by the migration, as `images` was |
| Edge function `pictures` | Server function | `verify_jwt` is false, since readers have no key | Deployed by name in `ci.yml` |
| Edge function `articles` | Server function | No change | It gives the addresses as they are |
| Netlify | Site | `/bilder/*` is passed on to `pictures`, before the rule that sends everything to the page | `ci.yml` already writes the project's id in `netlify.toml` |
| Edge function `link-preview` | Netlify | Does not run for `/bilder/*`. A picture from there is linked to directly | ND R-02 |
| pg_cron and pg_net | Nightly job | `pictures-clean`, 03:41 UTC | It finds the address from that of `feed`, as the job for the contact form does |

## The Function `pictures`

| Call | Who | Answer |
|---|---|---|
| `GET /{text}/{picture}` | Anybody | The picture, or 404 |
| `POST {"action":"clean"}` | Anybody | 202. The work is done after the answer |
| `POST {"action":"late"}` | Anybody | `{"late": true}` or `{"late": false}` |

| Header | A picture | A refusal |
|---|---|---|
| `Cache-Control` | `public, max-age=180` | `no-store` |
| `Netlify-CDN-Cache-Control` | `public, max-age=120` | `no-store` |
| `Content-Type` | From the name's ending | None |
| `X-Content-Type-Options` | `nosniff` | `nosniff` |
| `Content-Security-Policy` | `default-src 'none'; sandbox` | The same |
| `X-Torgny-Pictures` | `shown` | `none` |

A fault in the database or the storage gives 502 with the headers of a refusal, except that `X-Torgny-Pictures` is `failed`. Nothing is saved.

## The Rules for the Storage

| Rule | Who | Says |
|---|---|---|
| Read | Signed in | The storage is `contributor-pictures`, and the function for opening says yes |
| Add | Signed in | The same, with the function for adding |
| Limit on reading and adding | Signed in | `case when` it is another storage `then true else` the same function. `case` makes sure that the function is not asked about other files |
| Limit on reading and adding | Visitors | It is another storage. No function is called |
| Limit on changing and deleting | Visitors and signed in | It is another storage |

Both functions run with the owner's rights, may be run by people who are signed in, and answer no for a name of the wrong form. They never raise an error (ND R-01).

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| The storage `contributor-pictures` | U4 | U5 (what is public), U6 (deleting texts) | The rules above. U5 and U6 never touch files: when a text or a version is gone, the cleaning follows |
| Once public | U4 | U5 (fills in the time before it takes anything down), U6 (what is kept) | One function |
| Deleting a text with its article | U4 | U6 (declined after 12 months, and after a removal) | One closed function that both use. Each decides for itself what may be deleted |
| Supabase Storage | Torgny | Fulcrum | The limiting rules let every other storage through |

## What Happens While It Is Released

The database goes first, then the functions, then the site.

- Today's tool does not know the new storage. Its own uploads go to `images` as before.
- The job for cleaning finds nothing. If it runs before the function is there, it tries again the next night.
- No contributor exists yet, so nobody meets a picture whose address does not work.

## Settings and Secrets

No new secret, and no setting that is made by hand. The room in the shared storage is looked up before the release.

## Corrections to the NFR Design

These apply instead of what the earlier documents say.

| Finding | Applies now |
|---|---|
| ND R-01 | "The Rules for the Storage" above. The test adds a wide rule and tries it as a visitor and as a signed-in person, in this storage and in another |
| ND R-02 | The headers above. They replace `max-age=300` in contract C8 |
| ND R-03 | The local copy's address is used only to show the file. The colour, the shape and what is remembered about the picture's style follow the stored address |
| ND R-04 | A run is refused if another began in the last hour, whether it succeeded or not. Before the first success, "late" is counted from when the migration was run |

## Assumptions & Open Questions

- [assumption] Netlify's image service is not used for these pictures. Somebody could ask it for one by hand while it is public, and that copy can then live until the next release. It is the same as saving the picture.
