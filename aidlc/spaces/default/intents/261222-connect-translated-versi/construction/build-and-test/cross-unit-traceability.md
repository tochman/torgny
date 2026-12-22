# Spårbarhet: koppla ihop översatta versioner (US-0103)

**Utfall: godkänt.** Alla 26 krav är byggda, och inget är utan täckning eller överlämnat. Det här gäller vad som är byggt; vad som är testat står i test-results.md. Varje krav ägs av stegets gemensamma Code Generation.

| Krav | Byggt i |
|---|---|
| FR1.1, FR1.3, FR2.1, FR2.2 | src/editorial/TranslationLink.tsx |
| FR1.2, FR1.4, FR1.5, FR2.3, FR3.3, FR4.1, FR4.3, FR4.4, FR5.2 | supabase/migrations/20261226090000_article_translations.sql |
| FR1.6 | src/editorial/ArticleEditPage.tsx |
| FR3.1, FR3.2, NFR2 | src/components/ArticleView.tsx |
| FR3.4 | src/pages/ArticlePage.test.tsx |
| FR3.5 | supabase/functions/_shared/articleHandler.ts |
| FR3.6 | src/preview/linkPreview.ts |
| FR4.2 | src/components/ArticleCard.tsx |
| FR5.1, NFR1 | supabase/tests/article_translations.test.sql |
| FR6.1 | docs/epics/EPIC-01-editorial-publishing.md |
| NFR3 | cypress/e2e/editor.cy.ts |
| NFR4 | src/domain/article.test.ts |

Utan täckning: inga.
