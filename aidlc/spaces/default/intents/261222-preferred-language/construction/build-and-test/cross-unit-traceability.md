# Spårbarhet: läsa på det språk man föredrar (US-0104)

**Utfall: godkänt.** Alla 25 krav är byggda, och inget är utan täckning eller överlämnat. Det här gäller vad som är byggt; vad som är testat står i test-results.md. Varje krav ägs av stegets gemensamma Code Generation.

| Krav | Byggt i |
|---|---|
| FR1.1, FR2.6 | src/resources/useArticle.ts |
| FR1.2, FR1.3, FR1.4, FR1.5 | src/i18n/language.ts |
| FR2.1, FR2.2, FR2.3, FR2.5, FR5.1, FR6.3, NFR4 | supabase/migrations/20261227090000_reader_language.sql |
| FR2.4, FR3.1, FR3.2, FR4.1, FR4.2, NFR2 | supabase/functions/_shared/articleHandler.ts |
| FR3.3, NFR3 | src/components/ArticleLabels.tsx |
| FR6.1 | cypress/e2e/home.cy.ts |
| FR6.2 | cypress/e2e/article.cy.ts |
| FR7.1 | docs/epics/EPIC-01-editorial-publishing.md |
| NFR1 | src/resources/articleResource.ts |

Utan täckning: inga.
