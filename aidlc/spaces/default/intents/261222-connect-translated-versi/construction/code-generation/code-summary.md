# Kodsammanfattning: koppla ihop översatta versioner (US-0103)

## Filer

**Nya**
- `supabase/migrations/20261226090000_article_translations.sql`: tabellen `editorial.article_translations`, tre `editorial_*`-funktioner, läsarfunktionen `article_translations`, språklåset och ny version av `search_articles`
- `supabase/tests/article_translations.test.sql`: 39 pgTAP-kontroller
- `src/editorial/TranslationLink.tsx`, `TranslationLink.test.tsx`: sektionen "Språkversioner"

**Ändrade**
- Funktionen `articles`: `supabase/functions/_shared/articleHandler.ts` med test, `supabase/functions/articles/index.ts`
- Läsarens del: `src/domain/article.ts`, `src/components/ArticleView.tsx`, `src/components/ArticleCard.tsx`, `src/pages/ArticlePage.tsx`, `src/hooks/useDocumentMeta.ts`, `src/preview/linkPreview.ts`, `src/i18n/dictionaries.ts`, med tester
- Verktyget: `src/editorial/ArticleEditPage.tsx`, `ArticleFields.tsx`, `ArticlePreview.tsx`, `model.ts`, `texts.ts`, `src/resources/editorialResource.ts`, med tester
- Testdata och attrapper: `src/test/editorialFactories.ts`, `src/editorial/session.test.tsx`, `cypress/fixtures/site.ts`, `cypress/support/`
- Webbläsarscenarier: `cypress/e2e/editor.cy.ts`, `article.cy.ts`, `search.cy.ts`
- `supabase/tests/editor_tool.test.sql`: 28 funktioner i stället för 25
- `supabase/README.md`, `docs/epics/EPIC-01-editorial-publishing.md`, `docs/epics/EPIC-06-editorial-operations-and-moderation.md`

Inga nya npm-paket, och ingen tabell eller kolumn utöver planens.

## Viktiga val

- Språklänken är skriven på språket den leder till, även när resten av sidan är på det andra språket.
- Språkfältet är låst medan kopplingen finns. Har någon annan kopplat artikeln medan sidan var öppen nekar databasen språkbytet, och verktyget förklarar varför.
- Förhandsvisningen visar att texten är en översättning och märkningen, men inte länken till den andra artikeln.
- Sektionen visas inte för externa analyser, som har sin egen koppling.

## Tester

| Kontroll | Resultat |
|---|---|
| De 10 testfilerna i `unit-test-instructions.md` och `session.test.tsx` | 385 gröna, 0 fel |
| Typer | rent |
| ESLint | rent |
| Prettier på berörda filer | rent, utom åtta filer som enligt utvecklaren avvek redan före arbetet |

**Skrivet men aldrig kört**
- Migrationen, `article_translations.test.sql` och det ändrade antalet i `editor_tool.test.sql`. De kräver Docker, som inte finns här, och körs i CI på en pull request. SQL-koden är läst en extra gång efter bygget utan anmärkning.
- De nya Cypress-scenarierna. Bara typer och lint är kontrollerade.
- Hela Vitest-sviten och täckningsgolvet, som hör till Build and Test.

**Ändrade befintliga tester**
- `articleHandler.test.ts`: svaret för en artikel innehåller nu även `translation: null`.
- `editor_tool.test.sql`: antalet funktioner.
- `session.test.tsx`: attrappen kan den nya funktionen. Inga förväntningar ändrades.

## Avvikelser från planen

- `src/editorial/ArticleFields.tsx` och `src/editorial/session.test.tsx` ändrades utan att stå i planen. Språkfältet ligger i den första, och den andra behövde den nya funktionen.

## Kända begränsningar

- Märkningen gäller den sparade texten. Finns osparade ändringar när den sätts kommer varningen när de sparas.
- Vid en återgång till en äldre sajt ger ett par fortfarande en enda sökträff, men utan länk till det andra språket. Det äldre verktyget kan inte ta bort en koppling. Det står i `supabase/README.md`.
- Migrationslistan i `supabase/README.md` saknade redan `20261223090000_article_archive.sql`. Den är lämnad som den var.
- Status och kryss för US-0103 sätts när arbetet är godkänt.
