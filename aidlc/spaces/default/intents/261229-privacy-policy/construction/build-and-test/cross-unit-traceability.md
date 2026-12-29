# Requirement coverage: a privacy policy (US-1002)

**Verdict: pass.** All 11 requirements are built, none is uncovered. The work has no Units; everything was built in Code Generation.

| Requirement | Built in | Checked by |
|---|---|---|
| FR1.1, NFR1 | `src/domain/privacyPolicy.ts` | `PrivacyPage.test.tsx` in jsdom |
| FR1.2 | `src/pages/PrivacyPage.tsx` | `PrivacyPage.test.tsx` in jsdom |
| FR1.3 | `src/components/TextPage.tsx` | `PrivacyPage.test.tsx` in jsdom |
| FR1.4 | `src/pages/PrivacyPage.tsx` | `privacy.cy.ts` in Electron |
| FR2.1 | `src/app/SiteFooter.tsx`, `src/app/SiteMenu.tsx` | `App.test.tsx` in jsdom, `privacy.cy.ts` in Electron |
| FR2.2 | `src/pages/ContributorsPage.tsx` | `ContributorsPage.test.tsx` in jsdom, `privacy.cy.ts` in Electron |
| FR2.3 | `src/preview/linkPreview.ts`, `src/pages/PrivacyPage.tsx` | `linkPreview.test.ts`, `PrivacyPage.test.tsx` |
| FR3.1 | `supabase/functions/_shared/articleHandler.ts` | `articleHandler.test.ts` in Vitest |
| NFR2 | `src/components/TextPage.tsx` | `privacy.cy.ts` in Electron |
| NFR3 | `.github/workflows/ci.yml`, `.github/workflows/monitor.yml` | runs against the live site after the deployment |

## Uncovered

None.
