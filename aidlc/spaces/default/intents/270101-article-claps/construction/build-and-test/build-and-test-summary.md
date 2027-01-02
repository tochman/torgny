# Build and Test Summary: clapping for an article (US-0311)

## Status

The build works, and every test passes in CI.

## Tests

Minimal test strategy: no extra test instructions. The commands are in `build-instructions.md`, the results in `test-results.md`.

## Coverage

The floor is 80% of the lines in `src/`. The result is 95.8%.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | NFR1 | Each new database function is tested as a visitor, without the right and with the right removed | All 1127 database tests pass, in real Supabase | `article_claps.test.sql`, CI run 53269700323 | build-and-test | Met |
| T2 | NFR2 | An article with claps: largest element within 2.5 s, layout shift at most 0.1 | At most 2.41 s and 0 | `npm run lighthouse`, in Chrome, CI run 53269700323 | build-and-test | Met |
| T3 | NFR3 | The whole article is shown when the call for claps fails or never answers | It is | `article-claps.cy.ts`, in Electron (Chromium), CI run 53269700323 | build-and-test | Met |
| T4 | NFR4 | Works with the keyboard alone, at least 44 pixels, no faults found by axe | All three hold | `article-claps.cy.ts`, in Electron (Chromium), CI run 53269700323 | build-and-test | Met |
| T5 | NFR4 | The reader's own number is announced once after a series of claps | The text for screen readers changes once, after the series | `ArticleClaps.test.tsx`, in jsdom. Not heard in a real screen reader | build-and-test | Met |
| T6 | NFR4 | Movement is left out for readers who have asked for less | The site's general rule cuts every animation to 0.01 ms, the clap included | Read in `src/styles/app.css`. No automatic test | build-and-test | Met |
| T7 | NFR5 | Every new text in both languages, no sideways scrolling from 320 to 1920 pixels | Both hold | The type check, and `article-claps.cy.ts` in Electron (Chromium) | build-and-test | Met |
| T8 | NFR6 | Every clap is counted when several come at once | 30 calls at once gave exactly the right sum | A temporary local PostgreSQL 17, see `test-results.md`. The pgTAP tests cannot make calls at once | build-and-test | Met |
| T9 | NFR7 | At least 80% of the lines in `src/` | 95.79% | `npm run test:coverage` | build-and-test | Met |
| T10 | NFR7 | The existing tests stay green | All passed | CI run 53269700323 | build-and-test | Met |
| T11 | NFR7 | No check of the live site leaves claps behind | None of them saves a clap | Read in `ci.yml` and `monitor.yml`: they only ask for the status, or are refused | build-and-test | Met |

## Readiness

- Build-ready: yes.
- Test-ready: yes.
- Deployment-ready: yes. The release is a separate decision. The privacy policy is approved and the key is set.

## Outstanding

- Whether the live server sees readers' addresses. If not, the release stops before the site is changed, and the limit against mass clapping must be rethought.
- Not tried: a screen reader, Safari and Firefox.
