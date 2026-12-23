# Kodsammanfattning: hantera rättelser och klagomål (US-0607)

Alla 11 steg i planen är byggda. Enhetstester, typer och lint är gröna. Databastesterna och webbläsarscenarierna är skrivna men har inte körts, så den nya SQL-koden är ännu inte provkörd. Inget är incheckat eller driftsatt.

## Files

**Databas**
- `supabase/migrations/20261228090000_article_corrections.sql` (ny): tre tabeller, fem funktioner för verktyget och en för läsarna
- `supabase/tests/article_corrections.test.sql` (ny), `supabase/tests/editor_tool.test.sql`

**Funktionen `articles`**
- `supabase/functions/_shared/articleHandler.ts` med test, `supabase/functions/articles/index.ts`

**Läsarens del**
- `src/components/ReportError.tsx` med test (nya), `src/components/ArticleView.tsx`, `src/pages/ArticlePage.tsx`, `src/domain/article.ts` med tester, `src/i18n/dictionaries.ts`

**Redaktörsverktyget**
- `src/editorial/CorrectionsSection.tsx` och `src/editorial/ReportsPage.tsx` med tester, `src/editorial/correctionsModel.ts` (nya)
- `src/editorial/ArticleEditPage.tsx`, `ArticlePreview.tsx`, `EditorialApp.tsx`, `paths.ts`, `texts.ts`, `src/resources/editorialResource.ts` med tester

**Testdata och webbläsartester**
- `src/test/factories.ts`, `src/test/editorialFactories.ts`, `cypress/fixtures/site.ts`, `cypress/support/editorialStub.ts`, `cypress/support/inMemoryRepository.ts`, `cypress/e2e/editor.cy.ts`, `cypress/e2e/article.cy.ts`

**Dokumentation**
- `supabase/README.md`, EPIC-01, EPIC-06 och EPIC-10 i `docs/epics/`

## Key decisions

- Rättelser och anmälningar ligger bredvid artikeln. Artikelns text och datum ändras aldrig av dem.
- Tabellerna har ingen främmande nyckel till artikeln, så de finns kvar efter permanent radering. Rubrik och adress hämtas då från den befintliga loggen över raderade artiklar.
- Avslut och återöppningar är rader som bara läggs till. En rättelse kan tas bort från läsaren men inte ändras eller läggas tillbaka.
- Text som inte har skickats finns kvar efter ett fel, en avbruten dialog eller en förhandsvisning, och varnar när sidan lämnas.
- Externa analyser kan också få rättelser, som kravens antagande säger.

## Tests

| Kontroll | Resultat |
|---|---|
| Läsarens del och funktionen | 5 filer, 197 tester, alla gröna |
| Redaktörsverktyget | 5 filer, 123 tester, alla gröna |
| Hela enhetstestsviten | 70 filer, 1 196 tester, alla gröna (1 169 före arbetet) |
| Typer och lint | gröna |
| Format | 9 av de ändrade filerna följer inte Prettier. De gjorde det inte före arbetet heller och har inte formaterats om |

### Not executed

- `supabase/tests/article_corrections.test.sql` (34 kontroller) och `supabase/tests/editor_tool.test.sql`: kräver Docker, som inte finns på den här datorn. Körs i CI på en pull request. Vem som får läsa vad (NFR2) prövas bara där.
- De nya scenarierna i `cypress/e2e/editor.cy.ts` och `cypress/e2e/article.cy.ts`: körs i CI. Tillgänglighet och de fyra bredderna (NFR3) prövas bara där.

## Reader-facing texts to approve

| Var | Svenska | Engelska |
|---|---|---|
| Vid publiceringsdatumet | Rättad {datum} | Corrected {date} |
| Rubrik under texten | Rättelser | Corrections |
| Etiketter | Vad som ändrades / Varför | What was changed / Why |
| Före länken | Har du sett ett fel i artikeln? | Have you found an error in this article? |
| Länken | Anmäl felet till redaktionen | Report it to the editors |
| Efter länken | Länken öppnar ett mejl. Du kan också skriva till {adress}. | The link opens an e-mail. You can also write to {email}. |
| Mejlets ämne | Fel i artikeln: {rubrik} | Error in the article: {headline} |
| Mejlets text | Artikel: {rubrik}, adressen, Vad är fel? | Article: {headline}, the address, What is wrong? |

Riktlinjen i verktyget: "Sakfel som påverkar förståelsen rättas synligt. Stavfel och språkputs behöver ingen rättelse till läsarna."

## Deviations and limits

- `src/editorial/session.test.tsx` ändrades utöver planen, eftersom den räknar upp verktygets menyposter.
- FR6.1: besluten är noterade. Status och kryss för US-0607 sätts när arbetet är godkänt.
- Inget hindrar en redaktör från att skriva personuppgifter i de fria textfälten. Verktyget uppmanar till att låta bli.
- Listan i verktyget hämtar allt på en gång, vilket räcker för några hundra poster.
- Ordning vid driftsättning: databasen, sedan funktionen, sedan sajten.
