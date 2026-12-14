# Build and Test Summary — Implement the Torgny design

## Build status

Build succeeds from a fresh install (Node 22). Lint and type check are clean. Prerequisites and commands are in `build-instructions.md`.

## Test types

| Type | Tool | Where it runs | Result |
|---|---|---|---|
| Unit and component | Vitest + Testing Library | Node with jsdom | 159 of 159 passed |
| Coverage | Vitest v8 | Node | 98.13% lines (floor 80%) |
| End to end, accessibility, responsive | Cypress + axe | Real browser engine (Electron 138, Chromium) | 44 of 44 passed |
| Loading speed | Lighthouse CI | Headless Chrome, mobile preset | all thresholds met |
| Visual comparison with mockups | Cypress screenshots, checked by eye | Real browser engine | matches |
| Database (row-level security, constraints) | pgTAP | Local Supabase stack (Docker) | not run: no Docker on this machine |

The Minimal test strategy adds no integration, performance or security instruction files. The commands are in `aidlc/spaces/default/intents/261214-design-implementation/construction/code-generation/unit-test-instructions.md`.

## Coverage expectations

Project-wide 80% line floor, measured on the full suite: met at 98.13%. This work has no Units.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| COV-LINES | `vitest.config.ts`; org Testing Posture; NFR7 | ≥ 80% lines | 98.13% | test-results.md command 5 | build-and-test | Met |
| NFR7-E2E | NFR7 | Happy path, empty state and error per page type | all page types covered | command 7 | build-and-test | Met |
| NFR1 | NFR1 | No serious/critical axe violations, mobile and desktop | 0 | command 7 (real browser) | build-and-test | Met |
| NFR2-SCROLL | NFR2 | No horizontal scrolling 320–1920 px | none | command 7 (real browser) | build-and-test | Met |
| NFR2-MOCKUP | NFR2 | Layouts match mockups at 390, 834, 1440 px | match | visual check (real browser) | build-and-test | Met |
| NFR3 | NFR3 | LCP ≤ 2.5 s, CLS ≤ 0.1 (home, article, section) | LCP ≤ 2.33 s, CLS ≤ 0.002 | command 8 | build-and-test | Met |
| NFR4 | NFR4 | Function p95 < 1,000 ms; 99.5% success over 30 days | not measurable before deployment | production monitor after deploy | observability-setup | Unverified |
| NFR5 | NFR5 | No text < 14 px or < weight 400; mobile body ≥ 17 px | as expected | source search; `src/styles/app.css` | build-and-test | Met |
| NFR6 | NFR6 | Only `src/resources` talks to Supabase | lint and architecture test pass | commands 2, 4 | build-and-test | Met |
| NFR6-RLS | NFR6, FR2.7 | Anon reads published rows only; no writes | suite written, not run | command 9 | build-and-test | Unverified |
| NFR8 | NFR8 | Only language stored; no tracking scripts | as expected | source and build check | build-and-test | Met |
| CI-BEFORE-MERGE | org Testing Posture | — | — | — | — | N/A — the plan runs no CI Pipeline |

## Readiness

- **Build-ready:** yes.
- **Test-ready:** yes, apart from the database suite, which needs Docker.
- **Deployment-ready:** conditional. Two targets are Unverified:
  - **NFR6-RLS:** the database suite has not run. The repository's CI `database` job runs it on every push, and the deploy job waits for it, so it runs before anything reaches production.
  - **NFR4:** measured in production by the existing monitor.

The person accepted both Unverified targets on 2026-12-14 ("Accept failure").

## Known limitations

- The first deploy drops `articles.author_name` before the new function is live; the old function can fail for about a minute in between.
- Headless Electron screenshots are capped at 1280 px wide, so the 1440 px visual check saw the left 1280 px; the 1440 and 1920 px overflow tests pass.
- `.lighthouseci/` is created by local Lighthouse runs and is not yet in `.gitignore`.
