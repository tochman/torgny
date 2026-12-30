# Code summary: write to Torgny with a contact form (US-1013)

## Files

| File | Change |
|---|---|
| `supabase/migrations/20261230090000_contact_messages.sql` | New: the closed table, four functions for the server, and two jobs |
| `supabase/functions/contact/`, `_shared/contactMessage.ts`, `contactHandler.ts`, `contactRepository.ts` | New: checks, saves and sends |
| `src/components/ContactForm.tsx`, `src/resources/contactResource.ts` | New: the form and its call |
| `src/pages/AboutPage.tsx`, `src/i18n/dictionaries.ts` | The form replaces the list of e-mail links. The approved texts, in both languages |
| `src/domain/privacyPolicy.ts` | Version 2, with the approved text |
| `src/app/contact.ts` | Only the comment: the function also has the address, and a test holds the two equal |
| `supabase/config.jsonc`, `.github/workflows/ci.yml`, `monitor.yml` | The function's release, a check after it, and the alert |
| `supabase/README.md` | How it works, what to do at an alert, how to find and delete a person's messages |
| Tests | 5 new unit test files and 1 database test file. The tests of the About page and the policy, and 2 browser test files, are updated |

No new packages.

## Key decisions

- The message is saved, the visitor gets an answer, and then the e-mail is sent. The first sending and the hourly job cannot take the same message at the same time.
- The same request with the same key is made at every attempt, so Resend sends one e-mail even if our database could not record the first.
- The form and the function use the same checks.
- The product owner confirmed on 2026-12-30 that the Resend account belongs to Auctum Solutions AB and is not on the Enterprise plan, and that `inbox.auctum.se` is verified.

## Deviations from the plan

- A reply address with letters such as å is only in the e-mail's text. Resend might refuse the whole e-mail otherwise; that has not been verified. This is a small exception to FR3.3.
- The hidden field is emptied after a failed attempt, so that a person whose browser filled it in can try again.
- Control characters have no approved text of their own. The field shows the general text with the e-mail address.
- The e-mail calls one reason "Personuppgifter", not "Dina personuppgifter", since Torgny reads it.

## Tests

| Check | Result |
|---|---|
| This work's unit tests | 138 of 138 (62 before the change) |
| Full unit suite, without coverage | 1,354 of 1,354 |
| Types and lint | clean |
| Browser tests `about`, `privacy`, `shell` | 33 of 33 |

`about.cy.ts` was reformatted after its run and not run again. The form was also looked at in pictures: Swedish at 1280 px and English at 500 px.

## Written but not run

- The migration and `contact_messages.test.sql` (31 tests). They need Docker, which is not on this computer, and run in CI on a pull request.
- The function in Deno, the call to Resend and the two jobs. They can only be tried after the release.

## Before and after the release

- Set `appliesFrom` in the policy, and the date in `PrivacyPage.test.tsx`, to the day of publication if it is not 2026-12-30.
- Check that the secret `RESEND_API_KEY` exists, by name.
- Send a real message and reply to it.

## Known limit

A visitor who opens the privacy policy from the form loses what they have written, since the page changes.
