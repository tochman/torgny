# Kodsammanfattning: se uppdateringar och rättelser på en artikel (US-0108)

Alla 11 steg i planen är byggda. Det här arbetets enhetstester, typer och lint är gröna. Databastesterna och webbläsarscenariot är skrivna men har inte körts, så den nya SQL-koden är ännu inte provkörd. Inget är incheckat eller driftsatt.

## Files

**Databas**
- `supabase/migrations/20261229090000_article_dates.sql` (ny): en läsfunktion, inga tabeller
- `supabase/tests/article_dates.test.sql` (ny)

**Funktionen `articles`**
- `supabase/functions/_shared/articleHandler.ts` med test, `supabase/functions/articles/index.ts`

**Läsarens del**
- `src/components/ArticleView.tsx` och `src/domain/article.ts` med tester, `src/i18n/dictionaries.ts`

**Redaktörsverktyget**
- `src/editorial/ArticleEditPage.tsx`, `src/editorial/ArticlePreview.tsx` och `src/resources/editorialResource.ts` med tester, `src/editorial/model.ts`, `src/editorial/session.test.tsx`

**Testdata och webbläsartester**
- `cypress/fixtures/site.ts`, `cypress/support/editorialStub.ts`, `cypress/support/inMemoryRepository.ts`, `cypress/e2e/article.cy.ts`

**Dokumentation**
- `supabase/README.md`, EPIC-01 och EPIC-06 i `docs/epics/`

## Key decisions

- Inget nytt lagras. Tiderna räknas fram ur händelserna och den första publiceringstiden som redan finns, så även äldre ändringar visas direkt efter driftsättningen.
- Läsaren får bara två tidpunkter, och bara för artiklar som är publika just nu.
- Bara ändringar efter det visade publiceringsdatumet räknas. En artikel som publiceras igen börjar alltså om utan "Uppdaterad".
- Samma dag räknas i svensk tid.
- Förhandsvisningen hämtar tiderna från samma funktion som sajten.

## Tests

| Kontroll | Resultat |
|---|---|
| Läsarens del och funktionen | 3 filer, 193 tester, alla gröna (182 före arbetet) |
| Redaktörsverktyget | 4 filer, 134 tester, alla gröna (130 före arbetet) |
| Typer och lint | gröna |
| Format | 7 av de ändrade filerna följer inte Prettier. De gjorde det inte före arbetet heller och har inte formaterats om |

### Not executed

- `supabase/tests/article_dates.test.sql` (15 kontroller): kräver Docker, som inte finns på den här datorn. Körs i CI på en pull request. Vilka ändringar som räknas, och att inget om opublicerade artiklar lämnas ut (NFR1), prövas bara där.
- Det nya scenariot i `cypress/e2e/article.cy.ts`: körs i CI. Tillgänglighet och de fyra bredderna (NFR2) prövas bara där.
- Hela enhetstestsviten och täckningen: körs i nästa steg, Build and Test.

## Reader-facing texts to approve

| Var | Svenska | Engelska |
|---|---|---|
| Vid publiceringsdatumet, efter en ändring | Uppdaterad {datum} | Updated {date} |
| Vid publiceringsdatumet, efter en ny publicering | Först publicerad {datum} | First published {date} |

## Deviations and limits

- `src/editorial/model.ts` ändrades utöver planen: där ligger typen och kontrollen av svaret, bredvid de andra.
- EPIC-06 ändrades utöver planen, eftersom en rad där sade att "last updated" saknas.
- Om tiderna inte kan hämtas i verktyget visas förhandsvisningen utan dem, och redaktören får inget meddelande.
- FR5.1: besluten är noterade. Status och kryss för US-0108 sätts när arbetet är godkänt.
- Ordning vid driftsättning: databasen, sedan funktionen, sedan sajten. Om funktionen driftsätts före databasen kan artikelsidorna inte visas.
