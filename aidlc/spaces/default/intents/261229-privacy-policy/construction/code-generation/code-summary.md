# Code summary: a privacy policy (US-1002)

## Files

**Created**
- `src/domain/privacyPolicy.ts`: the text in both languages, version 1, applies from 2026-12-29
- `src/components/TextPage.tsx`: shows a text page; also used by the editorial line
- `src/pages/PrivacyPage.tsx`, `src/pages/PrivacyPage.test.tsx`, `cypress/e2e/privacy.cy.ts`

**Changed**
- Links and route: `src/app/App.tsx`, `src/app/navigation.ts`, `src/app/SiteFooter.tsx`, `src/app/SiteMenu.tsx`, `src/pages/ContributorsPage.tsx`, `src/pages/EditorialLinePage.tsx`, `src/domain/editorialLine.ts`, `src/i18n/dictionaries.ts`, `src/preview/linkPreview.ts`
- Error log: `supabase/functions/_shared/articleHandler.ts`, `supabase/README.md`
- Checks on the live site: `.github/workflows/ci.yml`, `.github/workflows/monitor.yml`
- Tests: `src/app/App.test.tsx`, `src/pages/ContributorsPage.test.tsx`, `src/preview/linkPreview.test.ts`, `supabase/functions/_shared/articleHandler.test.ts`, `cypress/e2e/shell.cy.ts`

## Key decisions

- `list` with search words, `search_contributors` and `saved` log only the error's code. Other requests log the whole error as before.
- Only the contact address and `imy.se` become links in the text.
- The invitation page's test required exactly one link. It now requires exactly two: the e-mail and the policy.

## Tests

235 tests in this work's 9 test files pass. Types and lint are clean.

**Written but not run in this stage:** `cypress/e2e/privacy.cy.ts` and the new line in `shell.cy.ts` (they run in Build and Test), and the checks on the live site (they need a deployment).

## Deviations from the plan

- **The text on Anthropic was corrected after the requirements were approved.** It named only the image suggestions, and Anthropic was missing among the recipients. The code also sends images for descriptions, and material for drafts. The product owner approves the new wording with this stage.
- `src/domain/editorialLine.ts` was not in the plan. It exports one more type, which the policy uses.

## Before the deployment

If the policy is not published on 2026-12-29, change `appliesFrom` in `src/domain/privacyPolicy.ts` and the two dates in `src/pages/PrivacyPage.test.tsx`.
