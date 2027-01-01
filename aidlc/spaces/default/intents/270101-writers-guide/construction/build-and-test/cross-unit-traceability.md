# Traceability: the guidebook and the films (US-0214)

**Verdict:** the check says fail, because FR6.2 and NFR7 have no file that builds them. Neither needs one: one is an approval, and the other is a result of the tests. Both are met. The other 30 are covered.

| Requirement | Result | Stage | File or reason |
|---|---|---|---|
| FR1.1 | Covered | code-generation | `docs/guide/guide.html` |
| FR1.2 | Covered | code-generation | `docs/guide/guide.html` |
| FR1.3 | Covered | code-generation | `docs/guide/guide.html` |
| FR1.4 | Covered | code-generation | `src/guide/guide.test.ts` |
| FR1.5 | Covered | code-generation | `docs/guide/guide.html` |
| FR2.1 | Covered | code-generation | `docs/guide/films.py` |
| FR2.2 | Covered | code-generation | `docs/guide/films.py` |
| FR2.3 | Covered | code-generation | `src/components/GuideFilms.tsx` |
| FR2.4 | Covered | code-generation | `docs/guide/voice/timing.json` |
| FR2.5 | Covered | code-generation | `src/i18n/dictionaries.ts` |
| FR2.6 | Covered | code-generation | `docs/guide/films.py` |
| FR3.1 | Covered | code-generation | `src/pages/ContributorsPage.tsx` |
| FR3.2 | Covered | code-generation | `supabase/functions/_shared/accessMail.ts` |
| FR3.3 | Covered | code-generation | `src/editorial/ContributorPages.tsx` |
| FR3.4 | Covered | code-generation | `public/guide/skriva-for-torgny.pdf` |
| FR3.5 | Covered | code-generation | `cypress/e2e/contributor.cy.ts` |
| FR3.6 | Covered | code-generation | `src/components/GuideFilms.tsx` |
| FR4.1 | Covered | code-generation | `src/i18n/dictionaries.ts` |
| FR4.2 | Covered | code-generation | `supabase/functions/_shared/textMail.ts` |
| FR4.3 | Covered | code-generation | `src/editorial/texts.ts` |
| FR4.4 | Covered | code-generation | `src/i18n/dictionaries.ts` |
| FR5.1 | Covered | code-generation | `docs/guide/README.md` |
| FR5.2 | Covered | code-generation | `src/guide/guide.test.ts` |
| FR6.1 | Covered | code-generation | Nothing to build: approved before the voice-over was made |
| FR6.2 | Not traced to a file | code-generation | Nothing to build: the product owner approved the finished guidebook and films on 2027-01-01 |
| NFR1 | Covered | code-generation | `docs/guide/capture.cy.ts` |
| NFR2 | Covered | code-generation | `cypress/e2e/contributor.cy.ts` |
| NFR3 | Covered | code-generation | `docs/guide/films.py` |
| NFR4 | Covered | code-generation | `src/guide/guide.test.ts` |
| NFR5 | Covered | code-generation | `lighthouserc.json` |
| NFR6 | Covered | code-generation | `src/preview/edge.ts` |
| NFR7 | Not traced to a file | code-generation | Nothing to build: shown by the coverage run, 96.4% |
