# Spårbarhet: hantera rättelser och klagomål (US-0607)

**Utfall: godkänt.** Alla 32 krav är byggda, och inget är utan täckning eller överlämnat. Det här gäller vad som är byggt; vad som är testat står i test-results.md. Varje krav ägs av stegets gemensamma Code Generation. Tabellen visar filen som bäst visar kravet, oftast dess test.

| Krav | Fil |
|---|---|
| FR1.1 | src/pages/ArticlePage.test.tsx |
| FR1.2, FR1.3 | src/components/ReportError.test.tsx |
| FR1.4 | src/components/ReportError.tsx |
| FR2.1, FR2.2, FR2.4, FR2.5, FR3.1–FR3.6, NFR1, NFR5 | src/editorial/CorrectionsSection.test.tsx |
| FR2.3, FR2.6, FR4.3–FR4.5, FR5.3, FR5.4, NFR2 | supabase/tests/article_corrections.test.sql |
| FR4.1, FR4.2 | src/components/ArticleView.test.tsx |
| FR4.6 | src/editorial/ArticlePreview.test.tsx |
| FR5.1 | src/editorial/ArticleEditPage.test.tsx |
| FR5.2 | src/editorial/ReportsPage.test.tsx |
| FR6.1 | docs/epics/EPIC-06-editorial-operations-and-moderation.md |
| NFR3 | cypress/e2e/article.cy.ts |
| NFR4 | src/domain/article.test.ts |

Utan täckning: inga.
