# Where It Runs: Decisions (U3)

It builds on `performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`, `components.md`, `functional-spec.md` and `contract-summary.md`. ND R-01 to R-07 are the findings from the review of the NFR design, in the order they stand there.

**Nothing new is bought or set up.** This part adds one migration and changes pages in the tool. No server function gets a new action. Only the words in one e-mail change.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | The database and the browser | State, copy and record change in one step |
| Networking | The tool calls the database directly, as for all articles | Nothing new is open to visitors |
| Storage | The existing database, in the schemas `editorial` and `public` | |
| Environments | A fresh database in CI, and production | As the team has decided |
| How it is described | Migrations and `ci.yml` in the repository | As today |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Supabase database | Database | A migration of its own, `20261231110000_contributor_decisions.sql` | The files of the first two parts are tested and stay as they are |
| Edge function `access` | Server function | No change | Deployed again because of the words in the e-mail |
| Edge function `articles` | Server function | No change | It reads as a visitor, so the new rule for profiles applies to it |
| Netlify | Site | No change | |

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|---|---|---|---|
| Records of decisions | U3 | U5 (more kinds, and e-mails), U6 (deleting) | Only through functions in the database |
| The guard on contributors' articles | U3 | U4 and U5 open it for deleting, taking down and archiving | Triggers |
| The time of a profile | U3 | U5 (taking down), U6 (freeing a profile) | One function that works it out |
| The public rule for profiles | U3 | Every public page | Row security |

## What Happens While It Is Released

The database is changed before the site. During those minutes today's tool is still used:

- Every profile stays visible, and one that is added is visible (default time).
- Articles of Torgny's own are saved and published as before. The functions keep their names and what they take.
- There are no contributors yet, so nobody meets the new rules.

Adding the column rewrites nothing and locks the table for a moment only.

## Settings and Secrets

No new setting and no new secret.

## Corrections to the NFR Design

These apply instead of what the earlier documents say.

| Finding | Applies now |
|---|---|
| ND R-01 | The guard also lets the opposing view of an article be emptied, whoever holds it. The database does that by itself when the other article is deleted. A test deletes an article that a returned text is paired with |
| ND R-02 | A record given to an editor says whether it is their own. The page compares the newest record with the one it opened with. **Another editor or the contributor decided:** "Ditt beslut gäller inte". **The editor's own decision**, after a lost answer: the page loads the article and shows how it went, with no error. **Only submitted again:** the page says "Texten är inskickad igen" and offers to load it, as for a conflict |
| ND R-03 | The function that locks an article asks whether editors hold it. Dropping changes, and what is about corrections and dates, ask whether it is in the ordinary list. A report belongs to published articles and does the same. When editors do not hold a contributor's article, every function that changes it answers `state_changed` and those that read answer `not_found` |
| ND R-04 | The article page hides the panels for analyses for a contributor's text, and the panel for translations until it is accepted. It also hides taking down, cancelling, archiving and deleting until U5 |
| ND R-05 | The monitor opens one profile that has existed all along, `bart-ketling`, both as a page and from the function. That is what notices if the rule for profiles is too strict |
| ND R-06 | A database test lists every function that runs with the owner's rights and names the table of profiles, and compares it with a list in the test |
| ND R-07 | If the site alone is taken back, the older tool shows accepted texts by contributors in its list and can save them. The database still keeps the name and the label right. What the older tool cannot do is decide about texts that wait, so they wait |

## Assumptions & Open Questions

None.
