# Requirement coverage: write to Torgny with a contact form (US-1013)

**Verdict: pass.** All 24 requirements are built, none is uncovered. The work has no Units; everything was built in Code Generation.

| Requirement | Target file | Checked by |
|---|---|---|
| FR1.1 | `src/components/ContactForm.tsx` | `ContactForm.test.tsx`, `AboutPage.test.tsx` in jsdom, `about.cy.ts` in Electron |
| FR1.2 | `src/components/ContactForm.tsx` | `ContactForm.test.tsx` in jsdom |
| FR1.3 | `src/components/ContactForm.tsx` | `ContactForm.test.tsx` in jsdom |
| FR1.4 | `src/pages/AboutPage.tsx` | `AboutPage.test.tsx` in jsdom |
| FR1.5 | `src/components/ContactForm.tsx` | `ContactForm.test.tsx`, `AboutPage.test.tsx` in jsdom |
| FR2.1 | `src/components/ContactForm.tsx` | `ContactForm.test.tsx` in jsdom, `about.cy.ts` in Electron |
| FR2.2 | `src/components/ContactForm.tsx` | `ContactForm.test.tsx` in jsdom |
| FR2.3 | `src/components/ContactForm.tsx` | `ContactForm.test.tsx` in jsdom, `about.cy.ts` in Electron |
| FR2.4 | `supabase/migrations/20261230090000_contact_messages.sql` | `contact_messages.test.sql` in CI, `contactHandler.test.ts` in Node |
| FR3.1 | `supabase/functions/_shared/contactMessage.ts` | `contactMessage.test.ts` in Node |
| FR3.2 | `supabase/functions/_shared/contactHandler.ts` | `contactHandler.test.ts` in Node |
| FR3.3 | `supabase/functions/_shared/contactHandler.ts` | `contactHandler.test.ts` in Node |
| FR3.4 | `supabase/migrations/20261230090000_contact_messages.sql` | `contactHandler.test.ts` in Node, `contact_messages.test.sql` in CI |
| FR3.5 | `.github/workflows/monitor.yml` | `contactHandler.test.ts` in Node, `contact_messages.test.sql` in CI. The workflow itself runs only after the release |
| FR4.1 | `supabase/functions/_shared/contactHandler.ts` | `contactHandler.test.ts` in Node |
| FR4.2 | `supabase/migrations/20261230090000_contact_messages.sql` | `contact_messages.test.sql` in CI |
| FR4.3 | `supabase/functions/_shared/contactHandler.ts` | `contactHandler.test.ts` in Node |
| FR5.1 | `supabase/migrations/20261230090000_contact_messages.sql` | `contact_messages.test.sql` in CI |
| FR5.2 | `supabase/README.md` | read |
| FR6.1 | `src/domain/privacyPolicy.ts` | `PrivacyPage.test.tsx` in jsdom, `privacy.cy.ts` in Electron |
| NFR1 | `supabase/migrations/20261230090000_contact_messages.sql` | `contact_messages.test.sql` in CI |
| NFR2 | `supabase/functions/_shared/contactHandler.ts` | `contactHandler.test.ts` in Node |
| NFR3 | `cypress/e2e/about.cy.ts` | `about.cy.ts` in Electron |
| NFR4 | `src/resources/contactResource.ts` | `contactResource.test.ts` in Node |

## Uncovered

None.
