# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16T12:13:31Z
- Commit: d66acdebd4e5beb21b049ba1b091d0c81d567650

Focused scan for attitudes to the parties in the editor tool (US-0713): how the editorial line and the attitudes reach the writer, how the private schema and the tool's functions are protected, how a save finds out that somebody else has changed something, how a page is added to the tool, and which tests count or list. It updates the scan at commit 58bbb20 and adds what US-0705, US-0706 and US-0711 changed since then. Text about areas outside the analyzed paths is kept from the earlier scans, except where the code now says otherwise. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: party-attitudes
fingerprint: 2dfaa5b72832ccfab00c503ee96975df2d21b036
analyzed:
  paths:
    - supabase/functions/_shared/editorialLine.ts
    - supabase/functions/_shared/partyAttitudes.ts
    - supabase/functions/_shared/draftPrompt.ts
    - supabase/functions/_shared/draftHandler.ts
    - supabase/functions/write-draft/
    - supabase/migrations/20261216090000_editor_tool.sql
    - supabase/migrations/20261219090000_perspective_drafts.sql
    - supabase/migrations/20261220090000_analysis_languages.sql
    - supabase/migrations/20261221090000_drafts_as_analysis.sql
    - supabase/tests/editor_tool.test.sql
    - supabase/tests/perspective_drafts.test.sql
    - supabase/tests/analysis_languages.test.sql
    - src/editorial/EditorialApp.tsx
    - src/editorial/paths.ts
    - src/editorial/useLoaded.ts
    - src/editorial/unsaved.ts
    - src/editorial/ContributorsPage.tsx
    - src/editorial/ContributorsPage.test.tsx
    - src/editorial/ContributorDialog.tsx
    - src/editorial/ui.tsx
    - src/editorial/Dialog.tsx
    - src/editorial/fieldProblems.ts
    - src/editorial/session.tsx
    - src/editorial/sessionContext.ts
    - src/editorial/DraftPanel.tsx
    - src/editorial/AnalysisDraft.tsx
    - src/editorial/ArticleEditPage.tsx
    - src/editorial/model.ts
    - src/resources/editorialResource.ts
    - src/resources/editorialClient.ts
    - src/domain/editorialLine.ts
    - src/pages/EditorialLinePage.tsx
    - src/architecture.test.ts
  components:
    - Write-draft edge function
    - Editorial line and party attitudes
    - Draft schema and functions
    - Editorial schema and functions
shallow:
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
    - src/editorial/ArticleFields.tsx
    - src/editorial/ArticleListPage.tsx
    - src/editorial/ArticlePreview.tsx
    - src/editorial/publishCheck.ts
    - docs/epics/EPIC-01-editorial-publishing.md
    - docs/epics/EPIC-05-discovery-and-personalization.md
    - docs/epics/EPIC-07-political-intelligence-and-analysis.md
    - docs/FEATURES.md
    - ./
    - supabase/
    - supabase/functions/_shared/feedFormat.test.ts
    - supabase/migrations/20261214130000_create_articles.sql
    - src/app/
    - src/pages/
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
    - supabase/functions/_shared/feedHandler.ts
    - supabase/functions/_shared/feedRepository.ts
    - supabase/tests/source_analyses.test.sql
    - supabase/config.jsonc
    - supabase/README.md
    - src/domain/articleBody.ts
    - src/editorial/AnalysisLinks.tsx
    - src/editorial/PublishPanel.tsx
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
    - supabase/functions/_shared/draftRepository.ts
    - supabase/functions/_shared/claudeWriter.ts
    - supabase/functions/_shared/draftFormat.ts
    - supabase/functions/_shared/draftTestData.ts
    - supabase/functions/_shared/editorialLine.test.ts
    - supabase/functions/_shared/draftPrompt.test.ts
    - supabase/functions/_shared/draftHandler.test.ts
    - supabase/tests/editorTool.integration.test.ts
    - src/editorial/texts.ts
    - cypress/e2e/editor.cy.ts
```
