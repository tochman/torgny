# Testinstruktioner: läsa på det språk man föredrar (US-0104)

## Förberedelser

Vitest med Testing Library finns redan. Datorns förvalda Node 22.14.0 är för gammal för Vitest, så kommandona lägger Node 22.24.0 först i `PATH`. Databastesterna använder pgTAP och körs **bara i CI på en pull request**: det finns ingen Docker här. Cypress-scenarierna körs också i CI.

## Kommandon

Körs från projektets rot. De är oberoende av varandra och kan köras samtidigt.

- **Funktionen och läsarens del:**
  `PATH=/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin:$PATH npx vitest run supabase/functions/_shared/articleHandler.test.ts src/i18n/language.test.tsx src/resources/articleResource.test.ts src/resources/useArticle.test.tsx src/pages/HomePage.test.tsx`
- **Typer:** `npm run typecheck`
- **Lint:** `npx eslint src cypress supabase/functions`

`src/test/setup.ts` gäller alla enhetstester. Build and Test kör hela sviten.

## Tester för varje krav (Minimal)

| Krav | Test |
|---|---|
| FR1.1, FR2.6 ett val styr båda, byte hämtar nytt innehåll | `src/resources/useArticle.test.tsx` |
| FR1.2 engelska utan svenska, båda, tyska och engelska, bara tyska, regionvarianter | `src/i18n/language.test.tsx` |
| FR1.3, FR1.4 eget val går före, gissningen sparas inte | `src/i18n/language.test.tsx` |
| FR1.5 en robot med engelska får svenska | `src/i18n/language.test.tsx` |
| FR2.1–FR2.3 ett par en gång på läsarens språk, även externa analyser, rätt plats, och den ena när bara den passar filtret | `supabase/tests/reader_language.test.sql` |
| FR2.4 språkfiltret går före läsarens språk | `articleHandler.test.ts` |
| FR2.5 antal, sidindelning och antal per skribent | pgTAP, `articleHandler.test.ts` |
| FR3.1 platserna tar läsarens språk | `articleHandler.test.ts` |
| FR3.2 motstående åsikter med ena sidan översatt, för båda språken | `articleHandler.test.ts` |
| FR3.3 kortet säger språket bara när det är ett annat | `src/pages/HomePage.test.tsx` |
| FR4.1, FR4.2 lästips på läsarens språk först, ett tips per par | `articleHandler.test.ts` |
| FR5.1 sökningen ger läsarens version, utan språk gäller den gamla regeln | pgTAP |
| FR6.1–FR6.3 delad adress, byte till den andra versionen | `cypress/e2e/home.cy.ts` (CI) |
| NFR2 okänt språk ger 400, en opublicerad version gömmer aldrig den publicerade | `articleHandler.test.ts`, pgTAP som `anon` |
| NFR3 axe | `cypress/e2e/home.cy.ts` (CI) |
| NFR4 utan `reader_language` är svaren som förut | befintliga tester i `articleHandler.test.ts` och `article_translations.test.sql`, oförändrade |

## Expected coverage targets

Inget extra krav för det här arbetet. Projektets golv på 80 % av raderna kontrolleras av Build and Test på hela testsviten.

## Mocks and test data

- Funktionen: `fakeRepository` i `articleHandler.test.ts`, utökad med den nya metoden.
- Webbläsarens språk: sätt `navigator.languages` och `navigator.userAgent` med `vi.spyOn(navigator, …, 'get')`.
- pgTAP: en transaktion som rullas tillbaka, med samma `pg_temp`-hjälpare som `supabase/tests/article_translations.test.sql`.
- Cypress: `cypress/support/inMemoryRepository.ts` följer databasens regler.
