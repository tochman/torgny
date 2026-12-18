# Cross-Unit Traceability: Commons image search (US-0614)

**Verdict: pass.** All 26 requirements (FR1.1–FR5.2, NFR1–NFR7) are built, and none are uncovered or handed off. This is zero-Unit express work, so every ID is owned by the stage-level Code Generation.

| ID | Owning stage | Built in |
|---|---|---|
| FR1.1 | code-generation | src/editorial/CommonsSearch.tsx |
| FR1.2 | code-generation | supabase/functions/_shared/commons.ts |
| FR1.3 | code-generation | supabase/functions/_shared/commons.ts |
| FR1.4 | code-generation | supabase/functions/_shared/commons.ts |
| FR1.5 | code-generation | src/editorial/CommonsSearch.tsx |
| FR2.1 | code-generation | supabase/functions/_shared/commonsHandler.ts |
| FR2.2 | code-generation | src/editorial/ArticleFields.tsx |
| FR2.3 | code-generation | src/editorial/BodyField.tsx |
| FR2.4 | code-generation | src/editorial/CommonsSearch.test.tsx |
| FR3.1 | code-generation | supabase/functions/_shared/commons.ts |
| FR3.2 | code-generation | supabase/migrations/20261224090000_commons_images.sql |
| FR3.3 | code-generation | src/components/ArticleView.tsx |
| FR3.4 | code-generation | src/editorial/formatting.ts |
| FR4.1 | code-generation | supabase/functions/_shared/imageHelp.ts |
| FR4.2 | code-generation | supabase/functions/_shared/imageHelp.ts |
| FR4.3 | code-generation | supabase/functions/_shared/commonsHandler.ts |
| FR4.4 | code-generation | supabase/functions/_shared/imageHelp.test.ts |
| FR5.1 | code-generation | supabase/functions/_shared/commons.ts |
| FR5.2 | code-generation | src/editorial/CommonsSearch.tsx |
| NFR1 | code-generation | supabase/functions/_shared/commonsHandler.ts |
| NFR2 | code-generation | supabase/functions/_shared/commons.ts |
| NFR3 | code-generation | supabase/functions/_shared/commons.ts |
| NFR4 | code-generation | supabase/migrations/20261224090000_commons_images.sql |
| NFR5 | code-generation | src/editorial/CommonsSearch.tsx |
| NFR6 | code-generation | src/editorial/texts.ts |
| NFR7 | code-generation | src/editorial/formatting.test.ts |

Notes:
- NFR5 (keyboard use, screen-reader labels, focus returning to where it was) was checked in jsdom, a DOM emulator, not in a real browser.
- The database side of FR3.2 and NFR4 is tested by pgTAP, which passes in CI run 50291474967 on PR #29.
