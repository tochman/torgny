# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15
- Commit: cd96c609ea849436029fc842239e1e6ae1a14ddb

Focused scan for a first editor tool: how articles are stored, who may read and write, the edge function, the site's structure, tests, release and the related stories. It updates the earlier scans at commits b17376e and 82fcbf1, and brings in the released search, related content and About page. Text about areas outside the analyzed paths is kept from those scans. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: editor-tool
fingerprint: a83cc1489ff314cf29dc3cfa6cb550a5703f2455
analyzed:
  paths:
    - src/app/
    - src/pages/
    - src/components/
    - src/domain/
    - src/resources/
    - src/hooks/
    - src/i18n/
    - src/test/
    - src/styles/app.css
    - src/main.tsx
    - src/architecture.test.ts
    - supabase/functions/
    - supabase/migrations/
    - supabase/tests/
    - supabase/README.md
    - supabase/config.jsonc
    - supabase/seed.sql
    - cypress/
    - docs/epics/README.md
    - docs/epics/OPEN-QUESTIONS.md
    - docs/epics/EPIC-00-bug-fixes-and-minor-tasks.md
    - docs/epics/EPIC-01-editorial-publishing.md
    - docs/epics/EPIC-02-contributor-publishing.md
    - docs/epics/EPIC-03-community-and-debate.md
    - docs/epics/EPIC-04-accounts-profiles-and-identity.md
    - docs/epics/EPIC-05-discovery-and-personalization.md
    - docs/epics/EPIC-06-editorial-operations-and-moderation.md
    - docs/epics/EPIC-09-advertising-and-sponsorship.md
    - docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md
    - docs/FEATURES.md
    - docs/design/
    - index.html
    - package.json
    - netlify.toml
    - .github/workflows/
  components:
    - Application shell
    - Pages
    - Shared components
    - Domain module
    - Resource layer
    - Interface language
    - Document metadata hook
    - Page behaviour hooks
    - Articles edge function
    - Article request handler
    - Database schema
    - Test suites and stubs
    - Continuous integration and deployment
    - Uptime monitor
shallow:
  paths:
    - ./
    - assets/design/
    - public/images/
    - package-lock.json
    - src/lib/
    - docs/epics/EPIC-07-political-intelligence-and-analysis.md
    - docs/epics/EPIC-08-membership-and-subscriptions.md
    - docs/legal/
    - docs/user-stories/
    - scripts/
    - README.md
    - lighthouserc.json
    - vite.config.ts
    - vitest.config.ts
    - cypress.config.ts
    - eslint.config.js
```
