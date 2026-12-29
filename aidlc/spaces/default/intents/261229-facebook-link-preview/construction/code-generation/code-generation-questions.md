# Code Generation Plan Approval

AI-DLC writes this file when it asks you to approve the plan. To answer here
instead of in chat, write your answer after `[Answer]:` and tell me in chat when you are done.

## Plan Approval

Approve the code plan?

- Builds: full share previews also when only part of a page is asked for, and a `twitter:image` in every preview
- Touches: `src/preview/edge.ts`, `src/preview/linkPreview.ts`, their tests, and the live checks in `.github/workflows/ci.yml` and `.github/workflows/monitor.yml`
- Tests: 2 new unit tests (one is the regression test for this fault), 2 existing tests extended, and the live checks
- No new packages, no change to the database or the content service. Order: test-after. Existing tests stay green.
- Already changed before you approved (3 files): .thadeus/journal/claude-7ece4a05-b9f0-4e9d-9ed9-ffb9b4e228de.jsonl, .thadeus/tokens/261229-facebook-link-preview.json, .thadeus/usage/macbookpro-12e18ac8e51f.json.

Full plan: aidlc/spaces/default/intents/261229-facebook-link-preview/construction/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261229-facebook-link-preview/construction/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:aa5962e7a5c32d424a69eb36bf3f6a8ad443385f0d741b40397c23d0213a4c5b
[Planned Source]: c2972b2bb785fa5cb57897b4fedfce2f91d7e49166e055953d7532d6b5401b3b

- A. Approve Plan
- B. Request Changes
- C. I'll edit the files

[Answer]: A. Approve Plan
