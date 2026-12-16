# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16T02:54:41Z
- Commit: 36cd3138ba0e1f4e6ffa5e5dd54ec9d7d882f830

Focused scan for a background job that writes drafts of opinion pieces from received analyses (US-0711): how analyses, their versions, evidence and decisions are stored, how drafts are made, linked and published, how the feed function and the hourly job work, what exists of AI and of an editorial line, access, tests and release. It updates the scan at commit ca23a9c, made before the review of analyses (US-0703 and US-0704) was built, and corrects what that work changed. Text about areas outside the analyzed paths is kept from the earlier scans, except where the code now says otherwise. Two files under `docs/` were read with changes that are not committed yet: `docs/FEATURES.md` and EPIC-07. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: perspective-drafts
fingerprint: d9be2e043e8b2010ecc670bee0c71ca403cd21bb
analyzed:
  paths:
    - supabase/functions/articles/index.ts
    - supabase/functions/feed/
    - supabase/functions/_shared/articleHandler.ts
    - supabase/functions/_shared/feedFormat.ts
    - supabase/functions/_shared/feedHandler.ts
    - supabase/functions/_shared/feedRepository.ts
    - supabase/migrations/20261216090000_editor_tool.sql
    - supabase/migrations/20261217090000_source_analyses.sql
    - supabase/migrations/20261218090000_analysis_review.sql
    - supabase/tests/source_analyses.test.sql
    - supabase/tests/analysis_review.test.sql
    - supabase/tests/feed.integration.test.ts
    - supabase/config.jsonc
    - supabase/README.md
    - src/domain/article.ts
    - src/domain/articleBody.ts
    - src/domain/analysisText.ts
    - src/components/ArticleView.tsx
    - src/components/ArticleSources.tsx
    - src/components/ArticleLabels.tsx
    - src/components/ArticleMeta.tsx
    - src/components/ArticleCard.tsx
    - src/components/AnalysisText.tsx
    - src/editorial/AnalysesPage.tsx
    - src/editorial/AnalysisPage.tsx
    - src/editorial/AnalysisDecision.tsx
    - src/editorial/AnalysisPublishing.tsx
    - src/editorial/AnalysisReferences.tsx
    - src/editorial/AnalysisParts.tsx
    - src/editorial/AnalysisLinks.tsx
    - src/editorial/analysisModel.ts
    - src/editorial/ArticleEditPage.tsx
    - src/editorial/ArticleFields.tsx
    - src/editorial/ArticleListPage.tsx
    - src/editorial/ArticlePreview.tsx
    - src/editorial/PublishPanel.tsx
    - src/editorial/EditorialApp.tsx
    - src/editorial/session.tsx
    - src/editorial/model.ts
    - src/editorial/publishCheck.ts
    - src/editorial/paths.ts
    - src/editorial/useLoaded.ts
    - src/resources/editorialResource.ts
    - src/architecture.test.ts
    - .github/workflows/
    - docs/epics/EPIC-07-political-intelligence-and-analysis.md
    - docs/epics/OPEN-QUESTIONS.md
    - docs/FEATURES.md
    - package.json
  components:
    - Source analysis pages
    - Domain module
    - Articles edge function
    - Article request handler
    - Feed edge function
    - Feed request handler
    - Editorial schema and functions
    - Source analysis schema and functions
    - Uptime monitor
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
    - src/test/
    - src/styles/app.css
    - src/main.tsx
    - cypress/
    - cypress/e2e/analyses.cy.ts
    - cypress/support/editorialStub.ts
    - scripts/
    - assets/design/
    - public/images/
    - docs/epics/README.md
    - docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md
    - docs/epics/EPIC-01-editorial-publishing.md
    - docs/epics/EPIC-02-contributor-publishing.md
    - docs/epics/EPIC-03-community-and-debate.md
    - docs/epics/EPIC-04-accounts-profiles-and-identity.md
    - docs/epics/EPIC-05-discovery-and-personalization.md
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
    - package-lock.json
    - lighthouserc.json
    - vite.config.ts
    - vitest.config.ts
    - cypress.config.ts
    - eslint.config.js
```
