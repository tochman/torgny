# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15T19:03:14Z
- Commit: 76aa0e721344046e703b2c5e9350ca9917abd757

Focused scan for link previews (US-0111): public addresses and their metadata, the content API, images, hosting, release, and the checks that limit changes. It updates the scan at commit b13ef53, made before the feed from Riksdagsmonitor was built, and corrects what the feed changed. Text about areas outside the analyzed paths is kept from the earlier scans, except where the code now says otherwise. `docs/epics/EPIC-01-editorial-publishing.md` and `docs/FEATURES.md` were read with changes that are not committed yet. Project files were read only; nothing was run. What is said about netlify-cli and about the platforms' image formats comes from public sources on the web, not from a trial.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: link-previews
fingerprint: 66ece041c02dae2705f6b0e5249bb87d1501b2a7
analyzed:
  paths:
    - src/app/
    - src/hooks/
    - src/i18n/
    - src/lib/
    - src/main.tsx
    - src/pages/AboutPage.tsx
    - src/pages/ArticlePage.tsx
    - src/pages/ArticlePage.test.tsx
    - src/pages/ContributorPage.tsx
    - src/pages/ContributorsPage.tsx
    - src/pages/HomePage.tsx
    - src/pages/NotFoundPage.tsx
    - src/pages/SearchPage.tsx
    - src/pages/SectionPage.tsx
    - src/domain/article.ts
    - src/domain/articleBody.ts
    - src/resources/articleResource.ts
    - src/resources/editorialClient.ts
    - src/resources/editorialResource.ts
    - src/resources/supabaseClient.ts
    - src/resources/useArticle.ts
    - supabase/functions/articles/
    - supabase/functions/feed/
    - supabase/functions/_shared/articleHandler.ts
    - supabase/functions/_shared/articleHandler.test.ts
    - supabase/functions/_shared/feedFormat.ts
    - supabase/functions/_shared/feedHandler.ts
    - supabase/functions/_shared/feedRepository.ts
    - supabase/migrations/
    - supabase/config.jsonc
    - .github/workflows/
    - index.html
    - netlify.toml
    - vite.config.ts
    - package.json
    - public/
    - scripts/
    - cypress/fixtures/
    - cypress/support/commands.ts
    - cypress/support/inMemoryRepository.ts
    - cypress/e2e/about.cy.ts
    - cypress/e2e/article.cy.ts
    - cypress/e2e/contributor.cy.ts
    - cypress/e2e/home.cy.ts
    - cypress/e2e/search.cy.ts
    - cypress/e2e/section.cy.ts
    - cypress/e2e/shell.cy.ts
    - docs/epics/EPIC-01-editorial-publishing.md
    - docs/design/visual-identity.md
  components:
    - Application shell
    - Pages
    - Domain module
    - Resource layer
    - Interface language
    - Image treatment and motion helpers
    - Document metadata hook
    - Page behaviour hooks
    - Articles edge function
    - Article request handler
    - Feed edge function
    - Database schema
    - Editorial schema and functions
    - Continuous integration and deployment
    - Uptime monitor
shallow:
  paths:
    - ./
    - supabase/
    - src/editorial/
    - src/pages/
    - src/domain/
    - src/resources/
    - src/components/
    - src/test/
    - src/styles/app.css
    - src/architecture.test.ts
    - cypress/
    - assets/design/
    - docs/FEATURES.md
    - docs/epics/README.md
    - docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md
    - docs/epics/EPIC-02-contributor-publishing.md
    - docs/epics/EPIC-03-community-and-debate.md
    - docs/epics/EPIC-04-accounts-profiles-and-identity.md
    - docs/epics/EPIC-05-discovery-and-personalization.md
    - docs/epics/EPIC-06-editorial-operations-and-moderation.md
    - docs/epics/EPIC-07-political-intelligence-and-analysis.md
    - docs/epics/EPIC-08-membership-and-subscriptions.md
    - docs/epics/EPIC-09-advertising-and-sponsorship.md
    - docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md
    - docs/epics/OPEN-QUESTIONS.md
    - docs/design/
    - docs/legal/
    - docs/user-stories/
    - README.md
    - package-lock.json
    - lighthouserc.json
    - vitest.config.ts
    - cypress.config.ts
    - eslint.config.js
```
