# Cross-Unit Traceability — Implement the Torgny design

**Verdict: FAIL (1 uncovered ID: NFR4).** This work has no Units; every element was built by the one Code Generation run.

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | `src/styles/app.css` |
| FR1.2 | yes | code-generation | `src/styles/app.css` |
| FR1.3 | yes | code-generation | `src/components/ContentLabel.tsx` |
| FR2.1 | yes | code-generation | `supabase/migrations/20261215090000_content_model.sql` |
| FR2.2 | yes | code-generation | `supabase/migrations/20261215090000_content_model.sql` |
| FR2.3 | yes | code-generation | `src/components/ArticleView.tsx` |
| FR2.4 | yes | code-generation | `supabase/migrations/20261215090000_content_model.sql` |
| FR2.5 | yes | code-generation | `supabase/functions/_shared/articleHandler.ts` |
| FR2.6 | yes | code-generation | `src/components/home/AdCard.tsx` |
| FR2.7 | yes | code-generation | `supabase/functions/articles/index.ts` |
| FR3.1 | yes | code-generation | `src/components/TreatedImage.tsx` |
| FR3.2 | yes | code-generation | `src/components/ArticleView.tsx` |
| FR3.3 | yes | code-generation | `src/components/TreatedImage.tsx` |
| FR4.1 | yes | code-generation | `src/app/SiteHeader.tsx` |
| FR4.2 | yes | code-generation | `src/app/SiteMenu.tsx` |
| FR4.3 | yes | code-generation | `src/app/SiteMenu.tsx` |
| FR4.4 | yes | code-generation | `src/components/ComingSoonControl.tsx` |
| FR4.5 | yes | code-generation | `src/app/SiteFooter.tsx` |
| FR5.1 | yes | code-generation | `src/i18n/dictionaries.ts` |
| FR5.2 | yes | code-generation | `src/components/ArticleCard.tsx` |
| FR5.3 | yes | code-generation | `src/i18n/LanguageProvider.tsx` |
| FR6.1 | yes | code-generation | `src/pages/HomePage.tsx` |
| FR6.2 | yes | code-generation | `supabase/functions/_shared/articleHandler.ts` |
| FR6.3 | yes | code-generation | `src/pages/HomePage.tsx` |
| FR6.4 | yes | code-generation | `src/pages/HomePage.tsx` |
| FR6.5 | yes | code-generation | `src/components/ArticleCard.tsx` |
| FR7.1 | yes | code-generation | `src/components/ArticleView.tsx` |
| FR7.2 | yes | code-generation | `src/components/ArticleView.tsx` |
| FR7.3 | yes | code-generation | `src/domain/articleBody.ts` |
| FR7.4 | yes | code-generation | `src/components/ArticleView.tsx` |
| FR7.5 | yes | code-generation | `src/components/ArticleView.tsx` |
| FR7.6 | yes | code-generation | `src/pages/ArticlePage.tsx` |
| FR8.1 | yes | code-generation | `src/pages/SectionPage.tsx` |
| FR8.2 | yes | code-generation | `src/components/FormatFilter.tsx` |
| FR8.3 | yes | code-generation | `src/resources/useArticle.ts` |
| FR8.4 | yes | code-generation | `src/components/EmptyState.tsx` |
| FR8.5 | yes | code-generation | `src/components/Skeleton.tsx` |
| FR9.1 | yes | code-generation | `src/pages/ContributorPage.tsx` |
| FR9.2 | yes | code-generation | `src/pages/ContributorsPage.tsx` |
| FR9.3 | yes | code-generation | `src/pages/ContributorPage.tsx` |
| FR10.1 | yes | code-generation | `src/styles/app.css` |
| FR10.2 | yes | code-generation | `src/lib/motion.ts` |
| FR10.3 | yes | code-generation | `src/lib/motion.ts` |
| FR11.1 | yes | code-generation | `supabase/migrations/20261215090100_sample_content.sql` |
| FR11.2 | yes | code-generation | `public/images/sample/CREDITS.md` |
| FR11.3 | yes | code-generation | `supabase/migrations/20261215090100_sample_content.sql` |
| NFR1 | yes | code-generation | `cypress/support/commands.ts` |
| NFR2 | yes | code-generation | `cypress/support/commands.ts` |
| NFR3 | yes | code-generation | `lighthouserc.json` |
| NFR4 | **no** | observability-setup (production monitor) | — |
| NFR5 | yes | code-generation | `src/styles/app.css` |
| NFR6 | yes | code-generation | `src/architecture.test.ts` |
| NFR7 | yes | code-generation | `vitest.config.ts` |
| NFR8 | yes | code-generation | `src/i18n/language.ts` |

## Findings

- **NFR4 uncovered:** the function response-time target was deliberately left to the existing production monitor (`.github/workflows/monitor.yml`). Nothing in the build checks it. Observability Setup can confirm the monitor still covers the new actions.
- Nothing was handed off between Units (no Units).
