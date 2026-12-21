# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-21T21:25:17Z
- Commit: f2597576883b844ff22cf1764cc83f4ac5b4420f
- Intent: version-compare-restore

Focused scan for comparing and restoring earlier versions of an article in the editor tool (US-0609): where versions are kept and what they hold, who can read them, how the working version is saved and published, how the archive (US-0612) affects it, and the parts of the tool and its tests that a new feature would touch. It updates the store from the scan at commit f50b69d (intent article-archive-delete) and records what US-0612, US-0613 and US-0614 changed since then. That store's coverage was out of date and is kept below as shallow, apart from the files read again now. Text about areas outside the analyzed paths is kept from the earlier scans, except where the code now says otherwise. The function `commons-images` is described from `supabase/README.md` and was not read. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: version-compare-restore
fingerprint: 3c623597c26eebac9b901eb42f610c404a64b6bd
analyzed:
  paths:
    - supabase/migrations/20261216090000_editor_tool.sql
    - supabase/migrations/20261223090000_article_archive.sql
    - supabase/migrations/20261224090000_commons_images.sql
    - supabase/tests/editor_tool.test.sql
    - supabase/tests/article_archive.test.sql
    - supabase/tests/commons_images.test.sql
    - src/editorial/ArticleEditPage.tsx
    - src/editorial/PublishPanel.tsx
    - src/editorial/ArchiveSection.tsx
    - src/editorial/ArchiveSection.test.tsx
    - src/editorial/Dialog.tsx
    - src/editorial/ArticlePreview.tsx
    - src/editorial/stockholmTime.ts
    - src/editorial/ui.tsx
    - src/editorial/paths.ts
    - src/editorial/useLoaded.ts
    - src/editorial/unsaved.ts
    - src/editorial/EditorialApp.tsx
    - src/editorial/session.tsx
    - src/editorial/model.ts
    - src/editorial/AttitudesPage.tsx
    - src/resources/editorialResource.ts
    - src/resources/editorialClient.ts
    - src/test/editorialFactories.ts
    - src/test/editorialRender.tsx
    - src/domain/articleBody.ts
    - cypress/e2e/editor.cy.ts
    - docs/epics/EPIC-06-editorial-operations-and-moderation.md
  components:
    - Editorial schema and functions
    - Article archive schema and functions
    - Commons images schema and functions
shallow:
  paths:
    - supabase/migrations/20261214130000_create_articles.sql
    - supabase/migrations/20261215090000_content_model.sql
    - supabase/migrations/20261215120000_finish_partial_stories.sql
    - supabase/migrations/20261215150000_reader_discovery.sql
    - supabase/migrations/20261222090000_party_attitudes.sql
    - supabase/functions/articles/index.ts
    - src/preview/linkPreview.ts
    - src/preview/edge.ts
    - src/pages/ArticlePage.tsx
    - src/editorial/ArticleListPage.tsx
    - src/editorial/ArticleEditPage.test.tsx
    - src/resources/editorialResource.test.ts
    - supabase/functions/_shared/editorialLine.ts
    - supabase/functions/_shared/partyAttitudes.ts
    - supabase/functions/_shared/draftPrompt.ts
    - supabase/functions/_shared/draftHandler.ts
    - supabase/functions/write-draft/
    - supabase/migrations/20261219090000_perspective_drafts.sql
    - supabase/migrations/20261220090000_analysis_languages.sql
    - supabase/migrations/20261221090000_drafts_as_analysis.sql
    - supabase/tests/perspective_drafts.test.sql
    - supabase/tests/analysis_languages.test.sql
    - supabase/tests/party_attitudes.test.sql
    - src/editorial/ContributorsPage.tsx
    - src/editorial/ContributorsPage.test.tsx
    - src/editorial/ContributorDialog.tsx
    - src/editorial/fieldProblems.ts
    - src/editorial/sessionContext.ts
    - src/editorial/DraftPanel.tsx
    - src/editorial/AnalysisDraft.tsx
    - src/editorial/attitudesModel.ts
    - src/editorial/ArticleListPage.test.tsx
    - src/editorial/PublishPanel.test.tsx
    - src/domain/editorialLine.ts
    - src/pages/EditorialLinePage.tsx
    - src/architecture.test.ts
    - src/preview/edge.test.ts
    - supabase/migrations/20261215090100_sample_content.sql
    - supabase/migrations/20261217090000_source_analyses.sql
    - supabase/migrations/20261218090000_analysis_review.sql
    - supabase/functions/_shared/feedFormat.ts
    - supabase/functions/_shared/articleHandler.ts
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
    - src/editorial/publishCheck.ts
    - docs/epics/EPIC-01-editorial-publishing.md
    - docs/epics/EPIC-05-discovery-and-personalization.md
    - docs/epics/EPIC-07-political-intelligence-and-analysis.md
    - docs/FEATURES.md
    - ./
    - supabase/
    - supabase/functions/_shared/feedFormat.test.ts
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
    - src/editorial/AnalysisLinks.tsx
    - docs/epics/README.md
    - docs/epics/OPEN-QUESTIONS.md
    - docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md
    - docs/epics/EPIC-02-contributor-publishing.md
    - docs/epics/EPIC-03-community-and-debate.md
    - docs/epics/EPIC-04-accounts-profiles-and-identity.md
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
```
