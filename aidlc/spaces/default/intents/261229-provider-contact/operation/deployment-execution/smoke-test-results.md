# Smoke test results: who runs Torgny, and how to get in touch (US-1007)

## The flow's final check (CI run 52728550548)

**Passed.** `/om-torgny` is one of the addresses it opens.

## Checks after the deployment (2026-12-30, headless Chrome on the live site)

| What | Result |
|---|---|
| `/`, `/om-torgny`, `/integritetspolicy`, `/skribenter` | 200 |
| The contact section in Swedish | the company, the address and all seven routes, with the approved text |
| The contact section in English | the same, in English |
| The links | six e-mail links with the right subject lines, `/skribenter` and `/integritetspolicy` |
| The privacy policy in Swedish | the sentence on the company and version 1 of 29 december 2026 are unchanged |

## Not checked

- That an e-mail program opens with the subject filled in, and that an e-mail arrives.
- "Kontakt" in the footer was not clicked on the live site. The browser tests cover it.
- A screen reader, Safari and Firefox.
