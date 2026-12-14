# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-14
- Commit: 652c59d18a6e48cefebc5e2d2664d23d0d09bdbf
- Breadth: full scan (no prior store), depth Minimal, single repo `torgny` at the workspace root
- Left out unopened: `node_modules/`, `dist/`, `coverage/`, `supabase/.temp/`, `.git/`, AI-DLC's install (`.claude/`, `aidlc/`, its `.gitignore` block) and `.thadeus/`

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: design-implementation
fingerprint: 633a6b02170abbf3189b41d173c2bbc3fc393046
analyzed:
  paths:
    - ./
  components:
    - App Shell
    - Pages
    - Presentational Components
    - Document Meta Hook
    - Article Domain
    - Article Resource Layer
    - Styles and Tokens
    - Articles Edge Function
    - Articles Database Schema
    - Test Suites
    - CI/CD and Monitoring
shallow:
  paths:
    - docs/epics/
    - docs/user-stories/
    - assets/design/
```
