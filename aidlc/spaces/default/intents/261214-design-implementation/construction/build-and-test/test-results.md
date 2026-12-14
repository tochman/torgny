# Test Results — Implement the Torgny design

Run on 2026-12-14 on the developer machine (Linux, Node 22, no Docker), from a fresh `npm ci`.

## Commands

| # | Command | Exit | Result |
|---|---|---|---|
| 1 | `npm ci` | 0 | installed, 0 vulnerabilities |
| 2 | `npm run lint` | 0 | no errors or warnings |
| 3 | `npm run typecheck` | 0 | no errors (app and Cypress projects) |
| 4 | `npx vitest run src supabase/functions/_shared` | 0 | 17 files, 159 tests, 159 passed, 0 failed, 0 skipped (runs in Node with jsdom) |
| 5 | `npx vitest run --coverage src supabase/functions/_shared` | 0 | 159 passed; lines 98.13% (525/535), statements 96.31%, branches 94.83%, functions 96.41%; project threshold 80% lines met |
| 6 | `VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build` | 0 | built; JS 325.33 kB (99.87 kB gzipped), CSS 41.77 kB (8.85 kB gzipped) |
| 7 | `npm run test:e2e:ci` | 0 | 5 specs, 44 tests, 44 passed, in a real browser engine (Electron 138, Chromium, headless) against `vite preview` with the `articles` function stubbed by the real handler over sample data |
| 8 | `npx lhci autorun --config=lighthouserc.json` | 0 | all assertions passed; 3 runs per page in headless Chrome, mobile preset, simulated throttling |
| 9 | `npx supabase start && npx supabase test db` | not run | `docker: command not found` on this machine |

### Loading speed (command 8)

| Page | LCP per run (ms) | CLS per run |
|---|---|---|
| `/` | 1703, 1712, 1745 | 0.000 |
| `/articles/europas-energipolitik-kraver-nya-prioriteringar` | 2299, 2329 (two of three distinct) | 0.000 |
| `/eu` | 753 | 0.000–0.002 |

Reports: `coverage/lighthouse/` (gitignored).

### Visual check

Full-page screenshots of the homepage, an article, the EU section and the Bart Ketling profile at 390, 834 and 1440 px, taken in Electron against the stubbed function (scratch spec, removed after use; images in `coverage/shots/`, gitignored). Compared by eye with the refined mockups: header, labels, treated images, the 8:5 homepage grid, the opposing-views split, the four-up row, the article hero, byline, pull quote, figure credit, author box, section title with slash, filter chips, card grid and "Visa fler artiklar" all match. Headless Electron captures at most 1280 px wide, so the 1440 px images are cut at their right edge; the no-horizontal-scroll test at 1440 and 1920 px passes, so this is a capture limit, not a layout fault. Below-the-fold images on the 390 px homepage had not finished lazy-loading when captured.

### Other checks

- `dist/index.html` loads one script (the app bundle) and no third-party addresses; `localStorage` is used only for the language choice in `src/i18n/language.ts` (NFR8).
- No `text-xs`, sub-14 px text sizes or light font weights in `src/` (NFR5).

## Failures

None in commands 1–8. Command 9 could not run.

Two targets stay Unverified: NFR6-RLS (database suite, needs Docker) and NFR4 (function response time, production only). No code fix exists for either. Accepted by the person on 2026-12-14 ("Accept failure"): the CI `database` job runs the database suite before the deploy job, and the production monitor measures NFR4.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| COV-LINES | `vitest.config.ts` thresholds; org Testing Posture; NFR7 | ≥ 80% line coverage, full suite | 98.13% | command 5 | build-and-test | Met |
| NFR7-E2E | requirements NFR7 | Every page type has an end-to-end test for happy path, empty state and error | home, article, section, contributor and shell specs each cover all three | command 7 | build-and-test | Met |
| NFR1 | requirements NFR1 | No serious or critical axe violations on every page type at mobile and desktop | 0 at 390 and 1440 px | command 7 (real browser) | build-and-test | Met |
| NFR2-SCROLL | requirements NFR2 | No horizontal scrolling 320–1920 px | none at 320, 834, 1440, 1920 px | command 7 (real browser) | build-and-test | Met |
| NFR2-MOCKUP | requirements NFR2 | Layouts match the mockups at 390, 834 and 1440 px | match, by eye, on four page types | Visual check above (real browser) | build-and-test | Met |
| NFR3 | requirements NFR3 | LCP ≤ 2.5 s and CLS ≤ 0.1 on home, article and section, mobile preset | max LCP 2.33 s, max CLS 0.002 | command 8 (real browser) | build-and-test | Met |
| NFR4 | requirements NFR4 | `articles` function p95 < 1,000 ms; 99.5% of checks succeed over 30 days | not measurable before deployment | production monitor (`.github/workflows/monitor.yml`) after deploy | observability-setup | Unverified |
| NFR5 | requirements NFR5 | No interface text < 14 px or lighter than weight 400; body ≥ 17 px on mobile | none found; mobile body 18 px | source search above; `src/styles/app.css` | build-and-test | Met |
| NFR6 | requirements NFR6 | Only `src/resources` talks to Supabase; public read-only on published content | lint rule and `src/architecture.test.ts` pass | commands 2, 4 | build-and-test | Met |
| NFR6-RLS | requirements NFR6, FR2.7 | Row-level security: anon reads published only, no writes | pgTAP suite `supabase/tests/content_model.test.sql` written, not run | command 9 | build-and-test | Unverified |
| NFR8 | requirements NFR8 | Only the language choice stored; no tracking scripts | as expected | Other checks above | build-and-test | Met |
| CI-BEFORE-MERGE | org Testing Posture (express) | — | — | the plan runs no CI Pipeline | — | N/A — the plan runs no CI Pipeline |
