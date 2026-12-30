# Smoke test results: write to Torgny with a contact form (US-1013)

## The flow's final check (CI run 52744792952)

**Passed.** `contact` answered with 200.

## Checks after the deployment (2026-12-30, Electron on the live site)

| What | Result |
|---|---|
| `/`, `/om-torgny`, `/integritetspolicy`, `/skribenter` | 200 |
| The form in Swedish and English | shown with the approved text |
| Sending an empty form, in English | says what is missing, sends nothing |
| The privacy policy in Swedish and English | version 2, applies from 30 December 2026, names Resend |
| One test message, in Swedish | 200, and the visitor is thanked |
| The message in the database | saved 12:04:19 UTC, accepted by Resend in the same second, no failure code |

## Not checked

- That the test message arrived in the mailbox: the product owner checks this.
- That "Reply" goes to the visitor: the test message had no address.
- New attempts after a failure, against the live service. Tests cover the logic.
- A screen reader, Safari and Firefox.
