# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15
- Commit: b17376ebed56817744dbd9b339df5f76112c23fa

Full rescan. It replaces the earlier store, which was built at commit 652c59d. Project files were read only; nothing was run.

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: finish-partial-stories
fingerprint: 5781cdc44ef9b911a588aa7c09f8d2974fc35e43
analyzed:
  paths:
    - ./
  components:
    - Application shell
    - Pages
    - Shared components
    - Domain module
    - Resource layer
    - Interface language
    - Image treatment and motion helpers
    - Document metadata hook
    - Articles edge function
    - Article request handler
    - Database schema
    - Sample and seed content
    - Test suites and stubs
    - Continuous integration and deployment
    - Uptime monitor
    - Product and design documentation
shallow:
  paths:
    - assets/design/
    - public/images/
    - package-lock.json
    - supabase/config.jsonc
```
