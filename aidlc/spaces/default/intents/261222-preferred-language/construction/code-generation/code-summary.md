# Kodsammanfattning: läsa på det språk man föredrar (US-0104)

## Filer

**Nya**
- `supabase/migrations/20261227090000_reader_language.sql`: funktionerna `language_versions` och `articles_for_reader`, och `search_articles` med en sista, valfri parameter för läsarens språk
- `supabase/tests/reader_language.test.sql`: 18 pgTAP-kontroller

**Ändrade**
- Funktionen `articles`: `supabase/functions/_shared/articleHandler.ts` med test, `supabase/functions/articles/index.ts`
- Språkvalet: `src/i18n/language.ts`, `src/i18n/LanguageProvider.tsx`, med test
- Hämtningen: `src/resources/articleResource.ts`, `src/resources/useArticle.ts`, med tester
- Startsidans kort: `src/components/ArticleLabels.tsx`, `src/components/home/LeadStory.tsx`, `BigQuestionCard.tsx`, `NewsCard.tsx`, `OpposingViewsCard.tsx`, med test i `src/pages/HomePage.test.tsx`
- Testmiljön anger svenska: `src/test/setup.ts`, `cypress/support/e2e.ts`, `lighthouserc.json`
- Webbläsarscenario: `cypress/e2e/home.cy.ts`, `cypress/support/inMemoryRepository.ts`
- `supabase/tests/feed.integration.test.ts`
- `supabase/README.md`, `docs/FEATURES.md`, `docs/epics/EPIC-01-editorial-publishing.md`, `docs/epics/EPIC-05-discovery-and-personalization.md`

Inga nya npm-paket, tabeller eller kolumner.

## Viktiga val

- Databasen slår ihop språkversionerna innan artiklarna räknas och delas upp i sidor. Därför stämmer antalet och "Visa fler".
- Ett språkfilter går före läsarens språk.
- Ett gissat språk sparas aldrig. Sökmotorernas robotar känns igen på sitt namn och får svenska.
- Startsidan hämtar skribenten samtidigt som de andra platserna, eftersom paret med motstående åsikter kan behöva fler databasfrågor än förut.

## Tester

| Kontroll | Resultat |
|---|---|
| Hela Vitest-sviten | 67 filer, 1169 tester, alla gröna (1144 före arbetet) |
| De fem testfilerna i `unit-test-instructions.md` | 141 gröna |
| Typer och ESLint | rent |
| Prettier | 14 ändrade filer avviker, och alla avvek redan före arbetet |
| Startsidan på engelska i Chrome, sex bredder från 320 till 1920 px | ingen avklippt text, ingen sidledsrullning, inga allvarliga axe-fel |

Resultaten kommer från utvecklarens körning. Migrationen, funktionen och ändringarna på sajten är därefter lästa en extra gång utan anmärkning.

**Skrivet men aldrig kört**
- Migrationen, `reader_language.test.sql` och tillägget i `feed.integration.test.ts`. De kräver Docker, som inte finns här, och körs i CI på en pull request.
- Hur funktionen `articles` anropar `articles_for_reader` med antal och skribent i samma fråga. Integrationstestet är det första riktiga provet.
- Cypress-sviten. Det nya scenariots steg är genomspelade med ett skript i Chrome, men inte i Cypress.
- Lighthouse. Språkflaggan är provad i Chrome på Mac, inte på Linux.

**Ändrade befintliga tester:** bara det nya funktionsnamnet `initialLanguage` och omslaget i `useArticle.test.tsx`. Inga förväntningar ändrades.

## Avvikelser från planen

- `ArticleLabels.tsx` och `feed.integration.test.ts` ändrades utan att stå i planen.
- Listscenariot ligger i `home.cy.ts` i stället för `section.cy.ts`.
- Ett lästips byts till läsarens språkversion även när bara den andra versionen fanns i underlaget, enligt FR4.2.
- Ett okänt `reader_language` nekas för alla anrop, även de som annars inte använder fältet.

## Kända begränsningar

- Externa analysers två språk är fortfarande två träffar i sökningen, enligt kravens antaganden.
- En svensk läsare vars webbläsare bara anger engelska får engelska tills hen byter.
- US-0503 har fyra av fem kriterier avbockade. Att skilja original från översättning i sökning och listor återstår.
- Kryss och slutstatus för US-0104 sätts när arbetet är godkänt.
