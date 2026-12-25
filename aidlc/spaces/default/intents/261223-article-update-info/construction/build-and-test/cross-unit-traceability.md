# Spårbarhet: se uppdateringar och rättelser på en artikel (US-0108)

**Utfall: godkänt.** Alla 19 krav är byggda, och inget är utan täckning eller överlämnat. Det här gäller vad som är byggt; vad som är testat står i test-results.md. Varje krav ägs av stegets gemensamma Code Generation. Tabellen visar filen som bäst visar kravet, oftast dess test.

| Krav | Fil |
|---|---|
| FR1.1, FR2.2, FR3.1–FR3.4, FR4.2 | src/components/ArticleView.test.tsx |
| FR1.2–FR1.5, FR2.1, FR2.3, FR4.1, NFR1 | supabase/tests/article_dates.test.sql |
| FR4.3 | src/editorial/ArticleEditPage.test.tsx |
| FR5.1 | docs/epics/EPIC-01-editorial-publishing.md |
| NFR2 | cypress/e2e/article.cy.ts |
| NFR3 | src/domain/article.test.ts |

Utan täckning: inga.
