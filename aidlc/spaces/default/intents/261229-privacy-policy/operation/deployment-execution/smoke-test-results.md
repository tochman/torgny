# Smoke test results: a privacy policy (US-1002)

## The flow's final check (CI run 52531731563)

**Passed.** `/integritetspolicy` answers, and its preview has the title "Integritetspolicy".

## Checks after the deployment (2026-12-29)

| What | Result |
|---|---|
| `/integritetspolicy` without JavaScript | 200, with its own title, description and canonical address |
| The page in Swedish, in Chrome | the whole text, all nine sections, version 1 and 29 december 2026 |
| The page in English, in headless Chrome | the whole text, all nine sections, version 1 and 29 December 2026 |
| `/skribenter` | "Så hanterar vi dina uppgifter" stands under the e-mail address and opens the policy |
| Footer and menu | hold the link in both languages |
| Search for "energi" | works after the change to the function: 4 articles and a contributor |

## Not checked

- What the function logs when a search fails on the live site. It was tested in `articleHandler.test.ts`; no failure was provoked in production.
- A screen reader, Safari and Firefox.
