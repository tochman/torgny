# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15T16:36:43Z
- Commit: b13ef538c7b4087876174d3221cd758e34904256

Focused scan for receiving analyses from Riksdagsmonitor (US-0710) and showing them to editors (US-0701): the edge function and its deployment, scheduled work, the editorial schema and its protection, the editor tool, tests, release and the related stories. It updates the scan at commit cd96c60, made before the editor tool was built, and corrects what the tool changed. Text about areas outside the analyzed paths is kept from the earlier scans, except where the code now says otherwise. Two files under `docs/` were read with changes that are not committed yet: `docs/FEATURES.md` and EPIC-07. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: riksdagsmonitor-feed
fingerprint: e617a3f38029884a9d282385ffaa333f60232c36
analyzed:
  paths:
    - supabase/
    - src/editorial/
    - src/app/
    - src/domain/
    - src/resources/
    - src/i18n/
    - .github/workflows/
    - docs/epics/EPIC-06-editorial-operations-and-moderation.md
    - docs/epics/EPIC-07-political-intelligence-and-analysis.md
    - docs/epics/OPEN-QUESTIONS.md
    - docs/FEATURES.md
    - package.json
  components:
    - Application shell
    - Editor tool
    - Domain module
    - Resource layer
    - Interface language
    - Articles edge function
    - Article request handler
    - Database schema
    - Editorial schema and functions
    - Continuous integration and deployment
    - Uptime monitor
shallow:
  paths:
    - ./
    - src/pages/
    - src/components/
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
