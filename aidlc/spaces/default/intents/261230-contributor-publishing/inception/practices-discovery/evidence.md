# Evidence

The pipeline and deploy lead worked alone; there are no support reviews. The product owner answered six questions on 2026-12-30.

## Interview decisions

Answered 2026-12-30, in `practices-discovery-questions.md`. Every answer is A, the one the evidence suggested.

| Question | Decision |
|---|---|
| Q1. A thin end-to-end slice first | Yes, for contributor publishing: an invited person signs in, saves a draft and submits it, and an editor sees it |
| Q2. When tests are written | After each part |
| Q3. What the 80% covers | As today, `src/` only, and access tests are required for every new database function |
| Q4. How this work reaches the live site | One branch and one pull request when everything is ready |
| Q5. Trying out invitations and sign-in | Automatic tests on GitHub, then one invited test person on the live site |
| Q6. "Never start a production deploy that the change does not need" | A fixed rule |

Two things in `team-practices.md` are our reading of Q4, not the person's words. That later work built in parts also gathers them on its own branch follows from one pull request for each piece of work. That the pull request may be opened early as a draft follows from the database tests, which run in CI and so need a pull request.

## What was inspected

| Source | What it gave |
|---|---|
| Git history and branches, to commit `b983494` | Branching, merge style, commit wording |
| 39 pull requests on GitHub, and the settings of the repository | Checks, reviews, protection, time to merge |
| `.github/workflows/ci.yml`; the first 60 lines of `monitor.yml` | Checks, deploy, order of release, monitoring |
| `package.json`, `netlify.toml`, `.prettierrc`, and the settings for ESLint, TypeScript, Vitest, Cypress and Lighthouse | Tools and limits |
| `README.md`, `supabase/README.md` | Documented setup, release and rollback |
| 25 earlier pieces of work in `aidlc/spaces/default/intents/` | Test order, results, release decisions, the person's own answers. Searched as a whole; about ten documents were read closely. |
| The code knowledge base in `aidlc/spaces/default/codekb/torgny/` | See the next table |

| Knowledge base document | Used for |
|---|---|
| `code-structure.md` | Naming, layers, migration names, where tests stand |
| `technology-stack.md` | Tools, versions, secrets, what the local stack can and cannot show |
| `dependencies.md` | Rules for imports, and what is shared with Fulcrum |
| `code-quality-assessment.md` | Kinds of tests, gaps in them, that formatting is not checked |
| `architecture.md` | Order of release, no staging, who has accounts today |
| `business-overview.md` | What is decided for contributor publishing, and who the roles are |

No test, build or deploy was run. One read-only formatting check was run (`prettier --check`), which changes nothing.

## What the conclusions rest on

### Way of Working

- `main` is the only branch on GitHub. All 39 pull requests went to it, and 38 of them have a merge commit. The exception is #11.
- Half of the pull requests were merged within 18 minutes, and the longest was open for just under 12 hours. The time spent on a branch before that is not measured.
- None has a review. All were opened by the same account.
- Nobody but the owner has access to the repository. The two human names in the history, "tochman" and "Thomas Ochman", appear to be the same person.
- `main` has no protection and no rules, so a red pull request can be merged. #22 was merged as its last run of the checks began, and Lighthouse then failed in that run. The run on `main` straight afterwards passed.
- In many earlier pieces of work the person was asked, and chose to open a pull request. "Branch + PR" was the answer on 2026-12-14.
- The very first version was pushed straight to `main`, by choice. Since then, what was looked at there is documents, records and changes to the workflows, such as `4a6777d` (monitor only).
- `chore: sync .thadeus` commits go to `main` by themselves. The local `main` was 4 commits behind when this was written.

### Walking Skeleton

- For the first piece of work the person chose US-0101, offered as the "smallest slice that touches every layer".
- The later plans that were read are ordered by layer and end in one pull request. That fits their size. Contributor publishing is larger, and brings the first signed-in people who are not editors (`architecture.md`, "What Contributor Publishing Meets").
- The chosen way of working for this piece of work (`classic`) does not call for a thin slice by itself.

### Testing Posture

- All 25 code plans state test-after. All took it from the framework's default, and used the smallest test volume. This piece of work uses the standard volume, so it will have more tests than the earlier ones.
- The person's words on 2026-12-14: "Vitetest for unit testing and Cypress for e3e tests. Minimum 80% test coverage Typescript".
- The limit is set in `vitest.config.ts`, which counts `src/**` only. Recorded coverage lies between 95.79% and 99.41%.
- Database tests cannot run on this computer. In several earlier pieces of work the SQL ran for the first time in CI, and tests then had to be corrected (`282df01`, `b334c4c`).

### Deployment

- Answers from the person on 2026-12-14: production only, a merge to `main` is the approval, and a check of the live site after each deploy.
- All 25 earlier pieces of work have a record of their release. In those that were read, the person was asked when to merge and answered "Now".
- Two of the releases on `main` failed: #31 at the migrations, because of Fulcrum's, and #34 at the check of the live site. Both were put right with a new pull request, #33 and #35, within ten hours. No commit that takes back a release was found.
- Fulcrum: `ci.yml:169-189`, `supabase/README.md:201`, `dependencies.md`.
- The cost of deploys was stated by the person and passed on in the brief. `paths-ignore` in `ci.yml` confirms which folders are left out.

### Code Style

- `eslint.config.js`, `.prettierrc`, `tsconfig.app.json` and `src/architecture.test.ts`.
- 40 files do not follow Prettier's format today, so a check in CI would fail until they are formatted.

## Where the rules come from

| Rule | Source |
|---|---|
| 80% coverage of `src/` | The person's answer on 2026-12-14, quoted above; what it counts was confirmed in Q3 |
| Access tests for every new database function | Q3, 2026-12-30 |
| No component talks directly to Supabase | The same answer: "Use the resource pattern. no component talks directly to Supabase" |
| No needless deploy | Q6, 2026-12-30 |

Two candidates were left out:

- **The attitudes to the parties are never written in the repository.** `supabase/README.md:128` says so and a test guards it, and the product owner decided that they are internal. No statement of it as a rule in the person's own words was found.
- **Approved texts change only with the product owner's approval.** This is noted in the code and the knowledge base, but no such statement by the person was found.

Rules that are already in `project.md` (stories kept current, no Docker) are not repeated.

## What is uncertain

- **The live sign-in settings have not been seen.** Confirmation, redirect addresses, the sender of e-mail and the message limit are set by hand in Supabase, are shared with Fulcrum, and are not in the repository. The tests in CI use a local copy with settings of its own, so they cannot show that the live ones are right. The live settings in Netlify were not looked at either.
- **GitHub does not protect `main`.** Nothing stops a merge with a red check, or a push straight to `main`.
- **Formatting is not checked in CI**, and 40 files differ from Prettier's format.
- **AI-DLC's own defaults differ from Q4.** They squash each part into `main`, and `Integration branch` says `main`. The building stages must therefore use the work's own branch as start and target for its parts.
- **Merge commits** may be a choice or just GitHub's first button. The person has not been asked.
- **What the database tests need.** They run only on a pull request, so the thin slice cannot be fully tested before one is open. A draft pull request solves it without a deploy.
