# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- **Integration branch**: main
- In these sections, "(inferred)" marks what we have done so far without anybody having said that it is a rule.
- One product owner decides, and AI agents do most of the building. `main` is the only long-lived branch.
- Each piece of work gets a branch of its own from `main` and one pull request back to it. The branch is named after the story, such as `us-1013-contact-form` (inferred), or `fix-…` for a correction without a story.
- Work that is built in parts gathers them on that work's own branch, and reaches `main` through one pull request when everything is ready. Parts are never merged or pushed straight to `main`. A worktree for a part starts from the work's branch and goes back to it.
- For contributor publishing (US-0201), the product owner chose one branch, one pull request and one deploy on 2026-12-30.
- The pull request may be opened early as a draft, so that CI can run the database tests while the work goes on (inferred). That deploys nothing. It is merged only when everything is ready.
- A pull request is merged with a merge commit, not squashed (inferred).
- The product owner says when a branch is pushed as a pull request, and when it is merged. No second person reviews the pull request (inferred).
- Every check is green before the merge (inferred). GitHub does not enforce this, so whoever merges looks first.
- Commit messages say what changed for the user, start with `feat:`, `fix:`, `docs:`, `test:` or `chore:`, and name the story (inferred).
- Records, stories and usage statistics may go straight to `main`. So may a change to the monitor alone, with `[skip ci]` (inferred). Application code, functions and migrations go through a pull request (inferred).

## Walking Skeleton

- For contributor publishing (US-0201), a thin end-to-end slice is built first: an invited person signs in, saves a draft and submits it, and an editor sees it. The rest is built when the slice works.
- The slice stays on the work's own branch. It is not released by itself.
- For other work we decide each time. Torgny itself began with a thin slice, US-0101. Later, smaller pieces of work were built layer by layer without one (inferred).

## Testing Posture

- **Methodology**: test-after
- **Methodology evidence**: chosen by the product owner on 2026-12-30. All 25 earlier code plans worked the same way.
- **Ordering**: Build each part first, one layer at a time from the database to the page, and write and run that layer's tests before the next layer begins, with tests that need a database run in CI on the pull request.
- At least 80% of the lines in `src/` are covered, and CI stops below that. The server functions and the database are not counted.
- Every new database function has access tests that show who may call it and who is refused. We try it as a visitor, as a signed-in person without the right, and as somebody whose right has been removed (these three cases are inferred).
- Unit and component tests are in Vitest, beside the code. Browser tests are in Cypress, with accessibility checks. Database tests are in pgTAP, one file for each feature.
- The existing tests stay green. A test that describes the old behaviour is changed only when the approved requirements change that behaviour (inferred).
- No automatic test calls an outside service such as Claude, Wikimedia or Resend (inferred).
- Pages are tested in both languages, for accessibility and for sideways scrolling on narrow and wide screens (inferred). Lighthouse in CI holds loading at 2.5 seconds and layout shift at 0.1.
- When a test fails on macOS but passes in CI, CI decides (inferred). On 2026-12-30 that applied to two older keyboard tests in the editor tool.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- A merge to `main` is the approval for production. GitHub Actions then runs every check again and deploys the database, the functions and the site, in that order. There is no staging environment and no second approval.
- Each deploy costs time and credits, so a deploy is never started when the change does not need it. A push that touches only `.thadeus/`, `docs/` or `aidlc/` deploys nothing, and neither does one whose latest commit says `[skip ci]`.
- For contributor publishing (US-0201), invitations and sign-in are first tested automatically in CI. After the deploy, one invited test person tries them on the live site. Real contributors are invited only after that, and when the new privacy policy and the terms for contributors are in place.
- Each step must work with the version of the next step that is still live. Migrations therefore add first and remove later, and stay in place after a rollback.
- The deploy ends with a check of the live site. A monitor then checks twice a day and opens a GitHub issue when something is wrong.
- Rollback: take back the site first, then the functions. Faults in the database are corrected with a new migration.
- The database, the accounts and the e-mail key are shared with another product, Fulcrum. A setting changed there affects both.
- Secrets are set by hand in Supabase and GitHub, never in a file. We confirm that a new secret exists before the merge (inferred).
- There are no feature flags. Unfinished work stays on its branch. Finished work can be live but unreachable until somebody is given the right to use it (inferred).

## Code Style

- The project's own tools decide: ESLint, TypeScript in strict mode, and Prettier (single quotes, semicolons, trailing commas, 100 characters). CI stops on lint and type errors, but does not check formatting.
- Only `src/resources/` talks to Supabase. Pages and components use its hooks. ESLint and `src/architecture.test.ts` enforce it.
- Public pages never load the editor tool or its sign-in code. `src/architecture.test.ts` enforces it.
- Components are PascalCase files. Data is snake_case in the database and the API, and camelCase in the browser. Addresses are Swedish; code and comments are English (inferred).
- Calls that can fail return a typed success or error, and log the cause without personal data or article text (inferred).
- Every text for readers and editors exists in Swedish and English.
- Migrations are named `YYYYMMDDHHMMSS_snake_name.sql` and sort after the newest one (inferred).
- We add a package only when the approved plan names it (inferred).
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
