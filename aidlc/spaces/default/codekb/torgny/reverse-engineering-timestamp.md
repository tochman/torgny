# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15T20:56:14Z
- Commit: ca23a9cf2a9908a3fe32a2918ad7cb88714273b6

Focused scan for showing where an analysis comes from (US-0703) and for the editorial decision before publication (US-0704): how analyses are received, stored and shown to editors, how articles are published, what readers see of an article's origin, tests, release and the related stories. It updates the scan at commit b13ef53, made before the receipt of analyses was built, and corrects what that work changed. Text about areas outside the analyzed paths is kept from the earlier scans, except where the code now says otherwise. Two files under `docs/` were read with changes that are not committed yet: `docs/FEATURES.md` and EPIC-07. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: analysis-review-provenan
fingerprint: 1486171974194ef24c91dc9d9c68701d8c7c43bb
analyzed:
  paths:
    - supabase/functions/articles/index.ts
    - supabase/functions/feed/
    - supabase/functions/_shared/articleHandler.ts
    - supabase/functions/_shared/feedFormat.ts
    - supabase/functions/_shared/feedFormat.test.ts
    - supabase/functions/_shared/feedHandler.ts
    - supabase/functions/_shared/feedRepository.ts
    - supabase/migrations/20261214130000_create_articles.sql
    - supabase/migrations/20261215090000_content_model.sql
    - supabase/migrations/20261215120000_finish_partial_stories.sql
    - supabase/migrations/20261216090000_editor_tool.sql
    - supabase/migrations/20261217090000_source_analyses.sql
    - supabase/tests/source_analyses.test.sql
    - supabase/tests/feed.integration.test.ts
    - supabase/config.jsonc
    - supabase/README.md
    - src/domain/article.ts
    - src/domain/articleBody.ts
    - src/components/ArticleView.tsx
    - src/components/ArticleLabels.tsx
    - src/pages/ArticlePage.tsx
    - src/editorial/AnalysesPage.tsx
    - src/editorial/AnalysisPage.tsx
    - src/editorial/AnalysisPage.test.tsx
    - src/editorial/AnalysisParts.tsx
    - src/editorial/AnalysisLinks.tsx
    - src/editorial/AnalysisText.tsx
    - src/editorial/analysisText.ts
    - src/editorial/analysisModel.ts
    - src/editorial/EditorialApp.tsx
    - src/editorial/paths.ts
    - src/editorial/useLoaded.ts
    - src/editorial/model.ts
    - src/editorial/session.tsx
    - src/editorial/ArticleEditPage.tsx
    - src/editorial/ArticlePreview.tsx
    - src/editorial/PublishPanel.tsx
    - src/editorial/publishCheck.ts
    - src/resources/editorialResource.ts
    - cypress/e2e/analyses.cy.ts
    - cypress/support/editorialStub.ts
    - .github/workflows/
    - docs/epics/EPIC-06-editorial-operations-and-moderation.md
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
    - src/app/
    - src/pages/
    - src/components/
    - src/editorial/
    - src/domain/
    - src/resources/
    - src/i18n/
    - src/hooks/
    - src/lib/
    - src/test/
    - src/styles/app.css
    - src/main.tsx
    - src/architecture.test.ts
    - cypress/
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
