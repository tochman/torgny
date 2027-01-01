# Build and Test Summary: changing a published text (US-0211)

## Status

The build works, and every test passes in CI, including the corrected database test and the tests of the whole chain.

## Tests

Minimal test strategy: no extra test instructions. The commands are in `build-instructions.md`, the results in `test-results.md`.

## Coverage

The floor is 80% of the lines in `src/`. The result is 95.6%.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | NFR1, NFR2, FR1 to FR4 | The database tests pass, old and new: who may call each function, and that readers see nothing before the decision | All 1085 tests in 25 files pass, in real Supabase | CI run 53188891104 | build-and-test | Met |
| T2 | NFR3 | No accessibility faults on the new pages, both languages | None found by axe | `published-changes.cy.ts`, in Electron (Chromium) | build-and-test | Met |
| T3 | NFR3 | The new pages can be used with the keyboard alone | Yes, both for the writer and the editor | `published-changes.cy.ts`, in Electron (Chromium) | build-and-test | Met |
| T4 | NFR4 | No sideways scrolling from 320 to 1,920 pixels | None | `published-changes.cy.ts`, in Electron (Chromium) | build-and-test | Met |
| T5 | NFR5 | Every new text in Swedish and English | All are in both | The type check, which requires each text in both | build-and-test | Met |
| T6 | NFR6 | Pictures of a deleted change are removed within two days | A deleted change's picture is put on the list that the nightly cleaning empties, and a picture still in use is kept | `published_changes.test.sql`, CI run 53188891104. The cleaning itself is older and has its own tests | build-and-test | Met |
| T7 | NFR7 | At least 80% of the lines in `src/` | 95.6% | `npm run test:coverage` | build-and-test | Met |
| T8 | FR6.1 | The guidebook has the same words and limits as the tool | They match | `src/guide/guide.test.ts` | build-and-test | Met |
| T9 | Testing contract | The existing tests stay green | All passed in CI: unit, browser and database tests, and the 89 tests of the whole chain | CI run 53188891104 | build-and-test | Met |
| T10 | Team rule | Largest element within 2.5 s, layout shift at most 0.1 | At most 2.33 s and 0.03 on this computer. CI passed with the same limits | `npm run lighthouse`, CI run 53188891104 | build-and-test | Met |

## Readiness

- Build-ready: yes.
- Test-ready: yes.
- Deployment-ready: yes. The release is a separate decision.

## Outstanding

- Not tried: real e-mails, two people who save or decide about a change at the same moment, a screen reader, Safari and Firefox.
