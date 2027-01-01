# Production plan: the guidebook and the films for writers (US-0214)

## Summary

- Builds: the PDF guidebook, four films with a Swedish voice-over and two languages of subtitles, their place on `/skribenter`, links in the tool and the invitation, and the small corrections of words and limits
- Touches: `docs/guide/` (sources), `public/guide/` (finished files), `/skribenter`, the writer's part of the tool, the e-mails about invitations and decisions, `src/preview/edge.ts` and `lighthouserc.json`
- Tests: about 14 new unit tests, 1 new browser test, and `/skribenter` added to the speed test

## Settled here

- **Order:** the corrections in the tool come first, because the pictures and films must show them. The voice-over comes after the pictures.
- **No new packages and no change in the database.** The PDF is printed with Chrome and the films are put together with ffmpeg. Both are on the computer already, and neither is needed by the site, the tests or CI.
- **The guidebook's source is one HTML page.** Each name of a button, field or state is marked with the key of the text in the code, and each limit with its name. A test compares them (FR5.2).
- **The voice-over is made in 23 short pieces,** one for each picture in the storyboard. Then the picture changes exactly when the voice does, and one piece can be made again without the others (FR5.1). It costs the same number of credits.
- **Each piece is made once.** If one sounds wrong, it is made again only while the total stays within the credits that are left. Nothing is bought.
- **Finished files are kept in the repository,** in `public/guide/`, and are served by the site itself.

## Steps

### Corrections on the site and in the tool

- [x] **Step 1. The e-mails** (FR3.2, FR4.2). `accessMail.ts`: one line with the link to `/skribenter` before the terms, in both invitations and both languages. `textMail.ts`: "Redaktionen har avböjt din text." and "Din text är schemalagd.", in English "The editors have declined your text." and "Your text is scheduled." The rest of each e-mail is unchanged.
- [x] **Step 2. Tests for the e-mails.** `accessMail.test.ts`, `textMail.test.ts`.
- [x] **Step 3. Limits in the tool** (FR4.3). `texts.ts`, `WriteTextPage.tsx`, `BodyField.tsx`, `ImageUpload.tsx`: 300, 2,000 and 200,000 characters under the headline, standfirst and text, and 50 pictures in a text and 100 in 24 hours under the picture fields. Only on the writer's page. The messages for a headline, standfirst or text that is too long give the number. The editors have the same limits, so theirs give it too.
- [x] **Step 4. Links to the guide in the tool** (FR3.3). `ContributorPages.tsx`: "Guide för skribenter" at the bottom of every page. `MyTextsPage.tsx`: "Ny här? Se filmerna och läs guiden". Both open a new tab and say so.
- [x] **Step 5. Tests for the tool.** `WriteTextPage.test.tsx`, `MyTextsPage.test.tsx`, `ContributorPages.test.tsx` or the test file where each is tested today.

### The guidebook and the films

- [x] **Step 6. Pictures.** `docs/guide/capture.cy.ts`, from the mockups: photographs the corrected tool with made-up people, in a browser set to Swedish. The pictures are kept as WebP in `docs/guide/shots/`.
- [x] **Step 7. The guidebook** (FR1, NFR1 to NFR4). `docs/guide/guide.html`, all eleven chapters, and `docs/guide/build.sh`, which prints it to `public/guide/skriva-for-torgny.pdf`. Checked: tagged headings, language, title, bookmarks, text alternatives, size, and every page looked at.
- [x] **Step 8. The test that ties the guidebook to the code** (FR5.2). `src/guide/guide.test.ts`: labels against `texts.ts` and `dictionaries.ts`, limits against the code and the migrations, and the e-mails against the two functions. Changing one label makes it fail.
- [x] **Step 9. The voice-over** (FR2.2, FR2.4, FR6.1, C1). First the terms shown for the voice Malin and the credits left are checked, and the cost is estimated for free. Then the 23 pieces of the approved script are made, in the same words. The sound files are kept in `docs/guide/voice/`.
- [x] **Step 10. The films** (FR2, NFR3, NFR4). `docs/guide/films.py`: still pictures, voice and subtitles become four MP4 files (H.264 and AAC, 1280 by 720), a still picture for each, and subtitles in `sv` and `en` as WebVTT, in `public/guide/`. Checked: length 40 to 75 seconds, at most 15 MB, sound in the right place, and pictures from each film looked at, also at 375 pixels.

### The page for writers

- [x] **Step 11. `/skribenter`** (FR2.3, FR2.5, FR2.6, FR3.1, FR3.5, FR3.6, FR4.1, FR4.4). `dictionaries.ts` with the approved wording, `ContributorsPage.tsx`, and a new component `src/components/GuideFilms.tsx` with the browser's own player: nothing loaded before play, subtitles in the page's language from the start, one film at a time, and a link to the guidebook if a film cannot be played.
- [x] **Step 12. Files in parts** (NFR6, C4). `/guide/*` is added to `excludedPath` in `src/preview/edge.ts`.
- [x] **Step 13. Tests for the page.** `ContributorsPage.test.tsx`, `GuideFilms.test.tsx`, `edge.test.ts` and `cypress/e2e/contributor.cy.ts`, which plays a film in the browser. `/skribenter` is added to `lighthouserc.json` with the present limits (NFR5).

### Finishing

- [x] **Step 14. Written record.** `docs/guide/README.md` says how one chapter, picture or film is made again. `code-summary.md` and `traceability.json`.

## Not proved before the release

- That Netlify answers with part of a film (NFR6). The same request is tested against the local server, and on the live site after the release.
- That the films play in Safari and Firefox on real devices. The format is one that both support.

## What the product owner still approves

The finished guidebook and films, before anything is published (FR6.2).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "Build each part first, one layer at a time from the database to the page, and write and run that layer's tests before the next layer begins, with tests that need a database run in CI on the pull request.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: chosen by the product owner on 2026-12-30. All 25 earlier code plans worked the same way.\n- **Ordering**: Build each part first, one layer at a time from the database to the page, and write and run that layer's tests before the next layer begins, with tests that need a database run in CI on the pull request.\n- At least 80% of the lines in `src/` are covered, and CI stops below that. The server functions and the database are not counted.\n- Every new database function has access tests that show who may call it and who is refused. We try it as a visitor, as a signed-in person without the right, and as somebody whose right has been removed (these three cases are inferred).\n- Unit and component tests are in Vitest, beside the code. Browser tests are in Cypress, with accessibility checks. Database tests are in pgTAP, one file for each feature.\n- The existing tests stay green. A test that describes the old behaviour is changed only when the approved requirements change that behaviour (inferred).\n- No automatic test calls an outside service such as Claude, Wikimedia or Resend (inferred).\n- Pages are tested in both languages, for accessibility and for sideways scrolling on narrow and wide screens (inferred). Lighthouse in CI holds loading at 2.5 seconds and layout shift at 0.1.\n- When a test fails on macOS but passes in CI, CI decides (inferred). On 2026-12-30 that applied to two older keyboard tests in the editor tool."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:a4b4aa4fdbbbfb96295cbacbdcbfe6f4de2376389f18eddd46b665c87a8c7f32",
  "contract_sha256": "sha256:cffa56a2d3aa4400722fea582eb11d5ecdf85437394bf3f0654daaa546b0fe26"
}
```
