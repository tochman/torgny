# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16T10:02:52Z
- Commit: 58bbb2031faf6765e50bd57171c19d87d452d9d2

Focused scan for publishing an analysis in one or both languages (US-0705) and for browsing Swedish and European coverage (US-0706): how language versions are made, published and shown, what readers see of their source, how coverage area is set, filtered and browsed, what the source's feed says about language, and the tests of these. It updates the scan at commit ca23a9c and corrects what US-0703, US-0704 and US-0111 changed since then. Text about areas outside the analyzed paths is kept from the earlier scans, except where the code now says otherwise. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: language-coverage-gaps
fingerprint: 9151a46c8a2caa014b547155a2927197ce9f4a89
analyzed:
  paths:
    - supabase/migrations/20261215090000_content_model.sql
    - supabase/migrations/20261215120000_finish_partial_stories.sql
    - supabase/migrations/20261215150000_reader_discovery.sql
    - supabase/migrations/20261217090000_source_analyses.sql
    - supabase/migrations/20261218090000_analysis_review.sql
    - supabase/functions/_shared/feedFormat.ts
    - supabase/functions/_shared/articleHandler.ts
    - supabase/functions/articles/index.ts
    - supabase/tests/analysis_review.test.sql
    - supabase/tests/reader_discovery.test.sql
    - supabase/tests/feed.integration.test.ts
    - src/domain/article.ts
    - src/components/ArticleSources.tsx
    - src/components/ArticleSources.test.tsx
    - src/components/ArticleView.tsx
    - src/components/ArticleFilters.tsx
    - src/components/ArticleMeta.tsx
    - src/components/ArticleCard.tsx
    - src/components/ArticleLabels.tsx
    - src/hooks/useArticleFilters.ts
    - src/pages/ArticlePage.tsx
    - src/pages/SectionPage.tsx
    - src/pages/SectionPage.test.tsx
    - src/pages/SearchPage.tsx
    - src/editorial/AnalysisPublishing.tsx
    - src/editorial/AnalysisPublishing.test.tsx
    - src/editorial/AnalysesPage.tsx
    - src/editorial/AnalysisPage.tsx
    - src/editorial/AnalysisParts.tsx
    - src/editorial/analysisModel.ts
    - src/editorial/model.ts
    - src/editorial/ArticleFields.tsx
    - src/editorial/ArticleEditPage.tsx
    - src/editorial/ArticleFields.tsx
    - src/editorial/ArticleListPage.tsx
    - src/editorial/ArticlePreview.tsx
    - src/editorial/publishCheck.ts
    - docs/epics/EPIC-01-editorial-publishing.md
    - docs/epics/EPIC-05-discovery-and-personalization.md
    - docs/epics/EPIC-07-political-intelligence-and-analysis.md
    - docs/FEATURES.md
  components:
    - Articles edge function
    - Article request handler
    - Source analysis schema and functions
    - Analysis review schema and functions
shallow:
  paths:
    - ./
    - supabase/
    - supabase/functions/_shared/feedFormat.test.ts
    - supabase/migrations/20261214130000_create_articles.sql
    - supabase/migrations/20261215090000_content_model.sql
    - supabase/migrations/20261215120000_finish_partial_stories.sql
    - src/app/
    - src/pages/
    - src/pages/ArticlePage.tsx
    - src/components/
    - src/editorial/
    - src/editorial/AnalysisPage.test.tsx
    - src/domain/
    - src/resources/
    - src/i18n/
    - src/hooks/
    - src/lib/
    - src/preview/
    - src/test/
    - src/styles/app.css
    - src/main.tsx
    - cypress/
    - cypress/e2e/analyses.cy.ts
    - cypress/support/editorialStub.ts
    - scripts/
    - assets/design/
    - public/images/
    - .github/workflows/
    - supabase/functions/feed/
    - supabase/functions/_shared/feedFormat.test.ts
    - supabase/functions/_shared/feedHandler.ts
    - supabase/functions/_shared/feedRepository.ts
    - supabase/migrations/20261214130000_create_articles.sql
    - supabase/migrations/20261216090000_editor_tool.sql
    - supabase/tests/source_analyses.test.sql
    - supabase/config.jsonc
    - supabase/README.md
    - src/domain/articleBody.ts
    - src/editorial/AnalysisPage.test.tsx
    - src/editorial/AnalysisLinks.tsx
    - src/editorial/EditorialApp.tsx
    - src/editorial/paths.ts
    - src/editorial/useLoaded.ts
    - src/editorial/session.tsx
    - src/editorial/PublishPanel.tsx
    - src/resources/editorialResource.ts
    - cypress/e2e/analyses.cy.ts
    - cypress/support/editorialStub.ts
    - docs/epics/README.md
    - docs/epics/OPEN-QUESTIONS.md
    - docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md
    - docs/epics/EPIC-02-contributor-publishing.md
    - docs/epics/EPIC-03-community-and-debate.md
    - docs/epics/EPIC-04-accounts-profiles-and-identity.md
    - docs/epics/EPIC-06-editorial-operations-and-moderation.md
    - docs/epics/EPIC-08-membership-and-subscriptions.md
    - docs/epics/EPIC-09-advertising-and-sponsorship.md
    - docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md
    - docs/design/
    - docs/legal/
    - docs/user-stories/
    - README.md
    - index.html
    - netlify.toml
    - package.json
    - package-lock.json
    - lighthouserc.json
    - vite.config.ts
    - vite.edge.config.ts
    - vitest.config.ts
    - cypress.config.ts
    - eslint.config.js
```
