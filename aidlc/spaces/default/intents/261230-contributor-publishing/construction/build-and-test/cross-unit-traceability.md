# Cross-Unit Traceability: contributor publishing (US-0201)

**Verdict: PASS.** All 203 requirements and acceptance criteria are built. None is uncovered, and none was handed from one part to another without being built.

This says that each one is built and has a test. Whether the measurable targets are met is in `build-and-test-summary.md`.

## Uncovered

None.

## Where It Was Tested

Files that end in `.cy.ts` ran in a real browser (Electron). Files that end in `.test.tsx` ran in jsdom, which is not a browser. Files in `supabase/tests/` ran against a real database in CI.

## Coverage of Each One

| ID | Covered | Owning Stage | Part and file, or what it is covered through |
|---|---|---|---|
| FR1.1 | yes | code-generation | AC1.1.1; AC1.1.2; AC1.1.3; AC1.1.4; AC1.1.5; AC1.1.6 |
| FR1.2 | yes | code-generation | AC1.1.1; AC1.1.2; AC1.1.3; AC1.1.4; AC1.1.5; AC1.1.6; AC1.2.1; AC1.2.2; and 2 more |
| FR1.3 | yes | code-generation | AC1.1.1; AC1.1.2; AC1.1.3; AC1.1.4; AC1.1.5; AC1.1.6; AC1.2.1; AC1.2.2; and 2 more |
| FR1.4 | yes | code-generation | AC6.1.1; AC6.1.2; AC6.1.3; AC6.1.4; AC6.1.5; AC6.1.6; AC6.1.7; AC6.1.8; and 1 more |
| FR1.5 | yes | code-generation | AC1.1.1; AC1.1.2; AC1.1.3; AC1.1.4; AC1.1.5; AC1.1.6 |
| FR1.6 | yes | code-generation | AC1.3.1; AC1.3.2; AC1.3.3; AC1.3.4 |
| FR1.7 | yes | code-generation | AC1.1.1; AC1.1.2; AC1.1.3; AC1.1.4; AC1.1.5; AC1.1.6 |
| FR1.8 | yes | code-generation | AC6.1.1; AC6.1.2; AC6.1.3; AC6.1.4; AC6.1.5; AC6.1.6; AC6.1.7; AC6.1.8; and 1 more |
| FR2.1 | yes | code-generation | AC1.4.1; AC1.4.2; AC1.4.3; AC1.4.4; AC1.4.5 |
| FR2.2 | yes | code-generation | AC1.5.1; AC1.5.2; AC1.5.3; AC1.5.4; AC1.5.5 |
| FR2.3 | yes | code-generation | AC1.5.1; AC1.5.2; AC1.5.3; AC1.5.4; AC1.5.5 |
| FR2.4 | yes | code-generation | AC1.4.1; AC1.4.2; AC1.4.3; AC1.4.4; AC1.4.5 |
| FR3.1 | yes | code-generation | AC1.6.1; AC1.6.2; AC1.6.3; AC1.6.4; AC1.6.5; AC1.6.6 |
| FR3.2 | yes | code-generation | AC1.6.1; AC1.6.2; AC1.6.3; AC1.6.4; AC1.6.5; AC1.6.6 |
| FR3.3 | yes | code-generation | AC1.6.1; AC1.6.2; AC1.6.3; AC1.6.4; AC1.6.5; AC1.6.6 |
| FR3.4 | yes | code-generation | AC1.6.1; AC1.6.2; AC1.6.3; AC1.6.4; AC1.6.5; AC1.6.6 |
| FR3.5 | yes | code-generation | AC1.6.1; AC1.6.2; AC1.6.3; AC1.6.4; AC1.6.5; AC1.6.6 |
| FR4.1 | yes | code-generation | AC2.1.1; AC2.1.2; AC2.1.3; AC2.1.4; AC2.1.5; AC2.1.6; AC2.1.7; AC2.3.1; and 5 more |
| FR4.2 | yes | code-generation | AC2.1.1; AC2.1.2; AC2.1.3; AC2.1.4; AC2.1.5; AC2.1.6; AC2.1.7 |
| FR4.3 | yes | code-generation | AC2.1.1; AC2.1.2; AC2.1.3; AC2.1.4; AC2.1.5; AC2.1.6; AC2.1.7; AC4.2.1; and 6 more |
| FR4.4 | yes | code-generation | AC2.1.1; AC2.1.2; AC2.1.3; AC2.1.4; AC2.1.5; AC2.1.6; AC2.1.7 |
| FR4.5 | yes | code-generation | AC2.1.1; AC2.1.2; AC2.1.3; AC2.1.4; AC2.1.5; AC2.1.6; AC2.1.7 |
| FR4.6 | yes | code-generation | AC2.1.1; AC2.1.2; AC2.1.3; AC2.1.4; AC2.1.5; AC2.1.6; AC2.1.7 |
| FR4.7 | yes | code-generation | AC2.4.1; AC2.4.2; AC2.4.3 |
| FR4.8 | yes | code-generation | AC2.2.1; AC2.2.2; AC2.2.3; AC2.2.4; AC2.2.5; AC2.2.6 |
| FR4.9 | yes | code-generation | AC2.5.1; AC2.5.2; AC2.5.3 |
| FR4.10 | yes | code-generation | AC2.1.1; AC2.1.2; AC2.1.3; AC2.1.4; AC2.1.5; AC2.1.6; AC2.1.7; AC2.2.1; and 9 more |
| FR5.1 | yes | code-generation | AC2.3.1; AC2.3.2; AC2.3.3; AC2.3.4; AC2.3.5; AC2.3.6 |
| FR5.2 | yes | code-generation | AC2.3.1; AC2.3.2; AC2.3.3; AC2.3.4; AC2.3.5; AC2.3.6; AC3.1.1; AC3.1.2; and 3 more |
| FR5.3 | yes | code-generation | AC2.3.1; AC2.3.2; AC2.3.3; AC2.3.4; AC2.3.5; AC2.3.6 |
| FR5.4 | yes | code-generation | AC2.3.1; AC2.3.2; AC2.3.3; AC2.3.4; AC2.3.5; AC2.3.6 |
| FR5.5 | yes | code-generation | AC2.5.1; AC2.5.2; AC2.5.3; AC6.2.1; AC6.2.2; AC6.2.3; AC6.2.4; AC6.2.5; and 2 more |
| FR6.1 | yes | code-generation | AC3.1.1; AC3.1.2; AC3.1.3; AC3.1.4; AC3.1.5 |
| FR6.2 | yes | code-generation | AC3.1.1; AC3.1.2; AC3.1.3; AC3.1.4; AC3.1.5; AC3.2.1; AC3.2.2; AC3.2.3; and 1 more |
| FR6.3 | yes | code-generation | AC3.2.1; AC3.2.2; AC3.2.3; AC3.2.4; AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; and 3 more |
| FR6.4 | yes | code-generation | AC3.1.1; AC3.1.2; AC3.1.3; AC3.1.4; AC3.1.5 |
| FR7.1 | yes | code-generation | AC4.1.1; AC4.1.2; AC4.1.3; AC4.1.4 |
| FR7.2 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7 |
| FR7.3 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7 |
| FR7.4 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7; AC5.1.1; and 2 more |
| FR7.5 | yes | code-generation | AC4.3.1; AC4.3.2; AC4.3.3; AC4.3.4; AC4.4.1; AC4.4.2; AC4.4.3 |
| FR7.6 | yes | code-generation | AC3.2.1; AC3.2.2; AC3.2.3; AC3.2.4; AC4.3.1; AC4.3.2; AC4.3.3; AC4.3.4 |
| FR7.7 | yes | code-generation | AC4.4.1; AC4.4.2; AC4.4.3 |
| FR7.8 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7 |
| FR7.9 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7 |
| FR7.10 | yes | code-generation | AC2.2.1; AC2.2.2; AC2.2.3; AC2.2.4; AC2.2.5; AC2.2.6 |
| FR8.1 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7; AC5.2.1; and 4 more |
| FR8.2 | yes | code-generation | AC2.2.1; AC2.2.2; AC2.2.3; AC2.2.4; AC2.2.5; AC2.2.6 |
| FR8.3 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7 |
| FR8.4 | yes | code-generation | AC5.4.1; AC5.4.2; AC5.4.3; AC5.4.4; AC5.4.5; AC5.4.6 |
| FR9.1 | yes | code-generation | AC5.3.1; AC5.3.2; AC5.3.3; AC5.3.4; AC5.3.5 |
| FR9.2 | yes | code-generation | AC4.5.1; AC4.5.2; AC4.5.3 |
| FR9.3 | yes | code-generation | AC4.5.1; AC4.5.2; AC4.5.3; AC5.3.1; AC5.3.2; AC5.3.3; AC5.3.4; AC5.3.5 |
| FR9.4 | yes | code-generation | AC4.5.1; AC4.5.2; AC4.5.3; AC5.3.1; AC5.3.2; AC5.3.3; AC5.3.4; AC5.3.5 |
| FR10.1 | yes | code-generation | AC5.2.1; AC5.2.2; AC5.2.3; AC5.2.4; AC5.2.5 |
| FR10.2 | yes | code-generation | AC5.2.1; AC5.2.2; AC5.2.3; AC5.2.4; AC5.2.5 |
| FR10.3 | yes | code-generation | AC4.2.1; AC4.2.2; AC4.2.3; AC4.2.4; AC4.2.5; AC4.2.6; AC4.2.7 |
| FR10.4 | yes | code-generation | AC5.2.1; AC5.2.2; AC5.2.3; AC5.2.4; AC5.2.5 |
| FR11.1 | yes | code-generation | AC6.2.1; AC6.2.2; AC6.2.3; AC6.2.4; AC6.2.5; AC6.2.6; AC6.2.7 |
| FR11.2 | yes | code-generation | AC6.2.1; AC6.2.2; AC6.2.3; AC6.2.4; AC6.2.5; AC6.2.6; AC6.2.7 |
| FR11.3 | yes | code-generation | AC6.1.1; AC6.1.2; AC6.1.3; AC6.1.4; AC6.1.5; AC6.1.6; AC6.1.7; AC6.1.8; and 14 more |
| FR11.4 | yes | code-generation | AC6.2.1; AC6.2.2; AC6.2.3; AC6.2.4; AC6.2.5; AC6.2.6; AC6.2.7; AC6.4.1; and 2 more |
| FR11.5 | yes | code-generation | AC6.1.1; AC6.1.2; AC6.1.3; AC6.1.4; AC6.1.5; AC6.1.6; AC6.1.7; AC6.1.8; and 8 more |
| FR11.6 | yes | code-generation | AC6.4.1; AC6.4.2; AC6.4.3 |
| FR11.7 | yes | code-generation | AC2.5.1; AC2.5.2; AC2.5.3; AC6.2.1; AC6.2.2; AC6.2.3; AC6.2.4; AC6.2.5; and 2 more |
| FR12.1 | yes | code-generation | AC6.3.1; AC6.3.2; AC6.3.3; AC6.3.4 |
| FR12.2 | yes | code-generation | AC6.3.1; AC6.3.2; AC6.3.3; AC6.3.4 |
| NFR1 | yes | code-generation | u1-first-slice: NFR1.1; u1-first-slice: NFR1.2; u1-first-slice: NFR1.3; u1-first-slice: NFR1.4; u1-first-slice: NFR1.5; u1-first-slice: NFR1.6; u1-first-slice: NFR1.7; u1-first-slice: NFR1.8; and 54 more. Not applicable: u4-writing-and-pictures: NFR1.43: Replaced in the NFR design (security-design.md, The Cleaning; ND R-04): anybody may ask for a cleaning, which does nothing if one succeeded in the last 20 hours or began in the last hour |
| NFR2 | yes | code-generation | u1-first-slice: NFR2.1; u2-getting-in: NFR2.2; u3-decisions: NFR2.3; u3-decisions: NFR2.4; u3-decisions: NFR2.5; u3-decisions: NFR2.6; u3-decisions: NFR2.7; u4-writing-and-pictures: NFR2.8; and 11 more |
| NFR3 | yes | code-generation | u1-first-slice: NFR3.1; u1-first-slice: NFR3.2; u2-getting-in: NFR3.3; u2-getting-in: NFR3.4; u2-getting-in: NFR3.5; u4-writing-and-pictures: NFR3.6; u5-after-the-decision: NFR3.7; u6-leaving-and-personal-data: NFR3.8; and 3 more. Not applicable: u2-getting-in: NFR3.5: No shared setting is changed, so there is nothing to test. The live settings are looked up before the release, see code-summary.md |
| NFR4 | yes | code-generation | u1-first-slice: NFR4.1; u1-first-slice: NFR4.2; u1-first-slice: NFR4.3; u1-first-slice: NFR4.4; u2-getting-in: NFR4.6; u2-getting-in: NFR4.7; u2-getting-in: NFR4.8; u3-decisions: NFR4.10; and 21 more |
| NFR5 | yes | code-generation | u1-first-slice: NFR5.1; u1-first-slice: NFR5.2; u2-getting-in: NFR5.3; u3-decisions: NFR5.4; u3-decisions: NFR5.5; u4-writing-and-pictures: NFR5.6; u4-writing-and-pictures: NFR5.7; u5-after-the-decision: NFR5.8; and 3 more |
| NFR6 | yes | code-generation | u1-first-slice: NFR6.1; u2-getting-in: NFR6.2; u2-getting-in: NFR6.3; u3-decisions: NFR6.4; u3-decisions: NFR6.5; u4-writing-and-pictures: NFR6.6; u5-after-the-decision: NFR6.7; u6-leaving-and-personal-data: NFR6.8 |
| NFR7 | yes | code-generation | u1-first-slice: NFR7.1; u1-first-slice: NFR7.2; u1-first-slice: NFR7.3; u1-first-slice: NFR7.4; u1-first-slice: NFR7.5; u1-first-slice: NFR7.6; u1-first-slice: NFR7.7; u1-first-slice: NFR7.8; and 91 more. Not applicable: u6-leaving-and-personal-data: NFR7.108: Nothing of contributor publishing is live, so no page from before the release can get the new state or the new kind of record. Everything is released at once. |
| NFR8 | yes | code-generation | u1-first-slice: NFR8.1; u1-first-slice: NFR8.2; u1-first-slice: NFR8.3; u2-getting-in: NFR8.4; u2-getting-in: NFR8.5; u3-decisions: NFR8.6; u4-writing-and-pictures: NFR8.7; u5-after-the-decision: NFR8.8; and 1 more |
| NFR9 | yes | code-generation | u1-first-slice: NFR9.1; u1-first-slice: NFR9.2; u1-first-slice: NFR9.3; u2-getting-in: NFR9.4; u2-getting-in: NFR9.5; u2-getting-in: NFR9.6; u2-getting-in: NFR9.7; u5-after-the-decision: NFR9.8; and 4 more |
| AC1.1.1 | yes | code-generation | u1-first-slice: supabase/tests/contributorWriting.integration.test.ts; u2-getting-in: supabase/tests/contributorWriting.integration.test.ts |
| AC1.1.2 | yes | code-generation | u1-first-slice: src/editorial/InviteDialog.test.tsx; u2-getting-in: src/editorial/InviteDialog.test.tsx |
| AC1.1.3 | yes | code-generation | u1-first-slice: src/editorial/InviteDialog.test.tsx; u2-getting-in: src/editorial/InviteDialog.test.tsx |
| AC1.1.4 | yes | code-generation | u1-first-slice: supabase/tests/contributorWriting.integration.test.ts; u2-getting-in: supabase/tests/contributor_entry.test.sql |
| AC1.1.5 | yes | code-generation | u1-first-slice: src/editorial/AccessSection.test.tsx; u2-getting-in: src/editorial/AccessSection.test.tsx |
| AC1.1.6 | yes | code-generation | u1-first-slice: supabase/functions/_shared/accessHandler.test.ts; u2-getting-in: supabase/functions/_shared/accessHandler.test.ts |
| AC1.2.1 | yes | code-generation | u1-first-slice: src/editorial/PasswordPage.test.tsx |
| AC1.2.2 | yes | code-generation | u1-first-slice: src/editorial/PasswordPage.test.tsx |
| AC1.2.3 | yes | code-generation | u1-first-slice: src/editorial/PasswordPage.test.tsx |
| AC1.2.4 | yes | code-generation | u1-first-slice: supabase/functions/_shared/accessMail.test.ts |
| AC1.3.1 | yes | code-generation | u2-getting-in: supabase/functions/_shared/accessMail.test.ts |
| AC1.3.2 | yes | code-generation | u2-getting-in: supabase/tests/contributorWriting.integration.test.ts |
| AC1.3.3 | yes | code-generation | u2-getting-in: supabase/tests/contributorWriting.integration.test.ts |
| AC1.3.4 | yes | code-generation | u2-getting-in: supabase/tests/contributor_entry.test.sql |
| AC1.4.1 | yes | code-generation | u1-first-slice: src/editorial/session.test.tsx |
| AC1.4.2 | yes | code-generation | u1-first-slice: src/editorial/session.test.tsx |
| AC1.4.3 | yes | code-generation | u1-first-slice: src/editorial/session.test.tsx |
| AC1.4.4 | yes | code-generation | u1-first-slice: src/editorial/session.test.tsx |
| AC1.4.5 | yes | code-generation | u1-first-slice: src/editorial/session.test.tsx |
| AC1.5.1 | yes | code-generation | u2-getting-in: supabase/tests/contributorWriting.integration.test.ts |
| AC1.5.2 | yes | code-generation | u2-getting-in: supabase/functions/_shared/accessHandler.test.ts |
| AC1.5.3 | yes | code-generation | u2-getting-in: src/editorial/PasswordPage.test.tsx |
| AC1.5.4 | yes | code-generation | u2-getting-in: src/editorial/PasswordPage.test.tsx |
| AC1.5.5 | yes | code-generation | u2-getting-in: src/editorial/PasswordPage.test.tsx |
| AC1.6.1 | yes | code-generation | u2-getting-in: src/editorial/session.test.tsx |
| AC1.6.2 | yes | code-generation | u2-getting-in: src/editorial/session.test.tsx |
| AC1.6.3 | yes | code-generation | u2-getting-in: src/editorial/session.test.tsx |
| AC1.6.4 | yes | code-generation | u2-getting-in: src/editorial/session.test.tsx |
| AC1.6.5 | yes | code-generation | u2-getting-in: src/pages/ContributorTermsPage.test.tsx |
| AC1.6.6 | yes | code-generation | u2-getting-in: src/pages/ContributorTermsPage.test.tsx |
| AC2.1.1 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx |
| AC2.1.2 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx |
| AC2.1.3 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx |
| AC2.1.4 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx |
| AC2.1.5 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx |
| AC2.1.6 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx |
| AC2.1.7 | yes | code-generation | u1-first-slice: supabase/tests/contributor_writing.test.sql |
| AC2.2.1 | yes | code-generation | u4-writing-and-pictures: src/editorial/MyTextsPage.test.tsx |
| AC2.2.2 | yes | code-generation | u4-writing-and-pictures: src/editorial/MyTextsPage.test.tsx |
| AC2.2.3 | yes | code-generation | u4-writing-and-pictures: src/editorial/MyTextsPage.test.tsx |
| AC2.2.4 | yes | code-generation | u4-writing-and-pictures: supabase/tests/contributor_writing.test.sql |
| AC2.2.5 | yes | code-generation | u4-writing-and-pictures: src/editorial/MyTextsPage.test.tsx |
| AC2.2.6 | yes | code-generation | u4-writing-and-pictures: src/editorial/WriteTextPage.test.tsx |
| AC2.3.1 | yes | code-generation | u4-writing-and-pictures: src/editorial/WriteTextPage.test.tsx |
| AC2.3.2 | yes | code-generation | u4-writing-and-pictures: cypress/e2e/contributor-pictures.cy.ts |
| AC2.3.3 | yes | code-generation | u4-writing-and-pictures: cypress/e2e/contributor-pictures.cy.ts |
| AC2.3.4 | yes | code-generation | u4-writing-and-pictures: src/editorial/WriteTextPage.test.tsx |
| AC2.3.5 | yes | code-generation | u4-writing-and-pictures: supabase/tests/contributor_pictures.test.sql |
| AC2.3.6 | yes | code-generation | u4-writing-and-pictures: supabase/tests/contributorWriting.integration.test.ts |
| AC2.4.1 | yes | code-generation | u4-writing-and-pictures: src/editorial/WriteTextPage.test.tsx |
| AC2.4.2 | yes | code-generation | u4-writing-and-pictures: src/editorial/WriteTextPage.test.tsx |
| AC2.4.3 | yes | code-generation | u4-writing-and-pictures: src/editorial/WriteTextPage.test.tsx |
| AC2.5.1 | yes | code-generation | u4-writing-and-pictures: supabase/tests/contributorWriting.integration.test.ts |
| AC2.5.2 | yes | code-generation | u4-writing-and-pictures: src/editorial/DeleteTextDialog.test.tsx |
| AC2.5.3 | yes | code-generation | u4-writing-and-pictures: supabase/tests/contributor_pictures.test.sql |
| AC3.1.1 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx; u4-writing-and-pictures: supabase/tests/contributor_pictures.test.sql |
| AC3.1.2 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx; u4-writing-and-pictures: cypress/e2e/contributor-pictures.cy.ts |
| AC3.1.3 | yes | code-generation | u1-first-slice: supabase/tests/contributor_writing.test.sql; u4-writing-and-pictures: supabase/tests/contributor_writing.test.sql |
| AC3.1.4 | yes | code-generation | u1-first-slice: src/editorial/WriteTextPage.test.tsx; u4-writing-and-pictures: src/editorial/WriteTextPage.test.tsx |
| AC3.1.5 | yes | code-generation | u1-first-slice: supabase/tests/contributor_writing.test.sql; u4-writing-and-pictures: supabase/tests/contributor_writing.test.sql |
| AC3.2.1 | yes | code-generation | u3-decisions: supabase/tests/contributorWriting.integration.test.ts |
| AC3.2.2 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC3.2.3 | yes | code-generation | u3-decisions: src/editorial/WriteTextPage.test.tsx |
| AC3.2.4 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.1.1 | yes | code-generation | u1-first-slice: src/editorial/session.test.tsx; u3-decisions: src/editorial/InboxPage.test.tsx; u4-writing-and-pictures: src/editorial/InboxPage.test.tsx |
| AC4.1.2 | yes | code-generation | u3-decisions: src/editorial/SubmissionPanel.tsx; u4-writing-and-pictures: supabase/tests/contributorWriting.integration.test.ts |
| AC4.1.3 | yes | code-generation | u1-first-slice: src/editorial/InboxPage.test.tsx; u3-decisions: src/editorial/InboxPage.test.tsx; u4-writing-and-pictures: src/editorial/InboxPage.test.tsx |
| AC4.1.4 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql; u4-writing-and-pictures: supabase/tests/contributor_decisions.test.sql |
| AC4.2.1 | yes | code-generation | u3-decisions: src/editorial/ArticleEditPage.test.tsx |
| AC4.2.2 | yes | code-generation | u3-decisions: supabase/tests/contributorWriting.integration.test.ts |
| AC4.2.3 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.2.4 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.2.5 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.2.6 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.2.7 | yes | code-generation | u3-decisions: src/editorial/ArticleEditPage.test.tsx |
| AC4.3.1 | yes | code-generation | u3-decisions: supabase/tests/contributorWriting.integration.test.ts |
| AC4.3.2 | yes | code-generation | u3-decisions: src/editorial/DecisionDialog.test.tsx |
| AC4.3.3 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.3.4 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.4.1 | yes | code-generation | u3-decisions: cypress/e2e/contributor-decisions.cy.ts |
| AC4.4.2 | yes | code-generation | u3-decisions: src/editorial/DecisionDialog.test.tsx |
| AC4.4.3 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC4.5.1 | yes | code-generation | u5-after-the-decision: supabase/functions/_shared/textMail.test.ts |
| AC4.5.2 | yes | code-generation | u5-after-the-decision: supabase/tests/after_the_decision.test.sql |
| AC4.5.3 | yes | code-generation | u5-after-the-decision: .github/workflows/monitor.yml |
| AC5.1.1 | yes | code-generation | u3-decisions: supabase/tests/contributorWriting.integration.test.ts |
| AC5.1.2 | yes | code-generation | u3-decisions: supabase/migrations/20261231110000_contributor_decisions.sql |
| AC5.1.3 | yes | code-generation | u3-decisions: src/architecture.test.ts |
| AC5.2.1 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC5.2.2 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC5.2.3 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC5.2.4 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC5.2.5 | yes | code-generation | u3-decisions: supabase/tests/contributor_decisions.test.sql |
| AC5.3.1 | yes | code-generation | u5-after-the-decision: supabase/functions/_shared/textMail.test.ts |
| AC5.3.2 | yes | code-generation | u5-after-the-decision: supabase/functions/_shared/textMail.test.ts |
| AC5.3.3 | yes | code-generation | u5-after-the-decision: supabase/functions/_shared/textMail.test.ts |
| AC5.3.4 | yes | code-generation | u5-after-the-decision: supabase/tests/contributorWriting.integration.test.ts |
| AC5.3.5 | yes | code-generation | u5-after-the-decision: supabase/functions/_shared/textMail.test.ts |
| AC5.4.1 | yes | code-generation | u5-after-the-decision: supabase/tests/contributorWriting.integration.test.ts |
| AC5.4.2 | yes | code-generation | u5-after-the-decision: supabase/tests/after_the_decision.test.sql |
| AC5.4.3 | yes | code-generation | u5-after-the-decision: supabase/tests/after_the_decision.test.sql |
| AC5.4.4 | yes | code-generation | u5-after-the-decision: supabase/tests/after_the_decision.test.sql |
| AC5.4.5 | yes | code-generation | u5-after-the-decision: supabase/tests/after_the_decision.test.sql |
| AC5.4.6 | yes | code-generation | u5-after-the-decision: supabase/tests/contributorWriting.integration.test.ts |
| AC6.1.1 | yes | code-generation | u6-leaving-and-personal-data: src/editorial/RemoveAccessDialog.test.tsx |
| AC6.1.2 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.1.3 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.1.4 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.1.5 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.1.6 | yes | code-generation | u6-leaving-and-personal-data: src/editorial/AccessSection.test.tsx |
| AC6.1.7 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/leaving.test.sql |
| AC6.1.8 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/leaving.test.sql |
| AC6.1.9 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/leaving.test.sql |
| AC6.2.1 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/leaving.test.sql |
| AC6.2.2 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.2.3 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.2.4 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.2.5 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.2.6 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/leaving.test.sql |
| AC6.2.7 | yes | code-generation | u6-leaving-and-personal-data: supabase/tests/contributorWriting.integration.test.ts |
| AC6.3.1 | yes | code-generation | u6-leaving-and-personal-data: src/pages/PrivacyPage.test.tsx |
| AC6.3.2 | yes | code-generation | u6-leaving-and-personal-data: src/pages/PrivacyPage.test.tsx |
| AC6.3.3 | yes | code-generation | u6-leaving-and-personal-data: src/pages/PrivacyPage.test.tsx |
| AC6.3.4 | yes | code-generation | u6-leaving-and-personal-data: .github/workflows/ci.yml |
| AC6.4.1 | yes | code-generation | u6-leaving-and-personal-data: supabase/README.md |
| AC6.4.2 | yes | code-generation | u6-leaving-and-personal-data: supabase/README.md |
| AC6.4.3 | yes | code-generation | u6-leaving-and-personal-data: supabase/README.md |
