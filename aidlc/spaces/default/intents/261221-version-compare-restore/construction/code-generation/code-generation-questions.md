# Code Generation Plan Approval

AI-DLC built this plan without asking because plan approval is off for this
piece of work. This file is the record and asks nothing; to look at a plan
before it is built, ask in chat.

## Plan Approval

Built without asking: plan approval is off for this piece of work (from scope express).

- Builds: a dialog in the article's history where editors compare kept versions with the text in the form, and put one back in the form
- Touches: one new database function, `src/editorial/` (new `versions.ts` and `VersionsDialog.tsx`), `src/resources/editorialResource.ts`, docs
- Tests: about 15 unit and component tests, one pgTAP file and one browser scenario
- No new npm dependency, table or column. Order of work: test-after, each layer followed by its tests. Existing suites stay green.

Full plan: aidlc/spaces/default/intents/261221-version-compare-restore/construction/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261221-version-compare-restore/construction/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:0d337503c3ab52ccedeabf12ff1a246129d9ea5c6a5ad88efb8a245077908a2d
[Planned Source]: 5e983a09c6ba16a7fe911dfb86af2d48d9205f57db181d5260a1692eed5453d0


[Answer]: Plan approval off
