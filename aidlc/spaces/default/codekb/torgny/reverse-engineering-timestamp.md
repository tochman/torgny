# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15
- Commit: 82fcbf17c6aa05773caea7dee6c7398554efcf57

Focused scan for related content, search, the About page and the coming-soon controls. It updates the full scan made at commit b17376e; text about areas outside the analyzed paths is kept from that scan. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: reader-discovery
fingerprint: fac941b450a3bae3c27605cbbfc141613de432be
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
    - cypress/
    - docs/design/
    - docs/epics/EPIC-01-editorial-publishing.md
    - docs/epics/EPIC-05-discovery-and-personalization.md
    - docs/epics/README.md
    - docs/epics/OPEN-QUESTIONS.md
    - docs/FEATURES.md
    - index.html
    - package.json
    - .github/workflows/
  components:
    - Application shell
    - Pages
    - Shared components
    - Domain module
    - Resource layer
    - Interface language
    - Document metadata hook
    - Articles edge function
    - Article request handler
    - Database schema
    - Uptime monitor
shallow:
  paths:
    - ./
    - assets/design/
    - public/images/
    - package-lock.json
    - supabase/config.jsonc
    - supabase/seed.sql
    - src/lib/
    - docs/epics/
    - docs/legal/
    - docs/user-stories/
    - scripts/
    - README.md
    - lighthouserc.json
    - netlify.toml
```
