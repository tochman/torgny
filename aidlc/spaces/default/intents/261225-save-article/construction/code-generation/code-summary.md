# Kodsammanfattning: spara en artikel (US-0106)

Alla 13 steg i planen är byggda. Det här arbetets enhetstester, webbläsarscenariot, typer och lint är gröna. Supabase egen API-logg kan innehålla adresserna till sparade artiklar, vilket produktägaren godkände 2026-12-26 (se Deviations and limits). Inget är driftsatt.

## Files

**Funktionen `articles`**
- `supabase/functions/_shared/articleHandler.ts` med test, `supabase/functions/articles/index.ts`: åtgärden `saved`

**Läsarens del**
- `src/lib/readingList.ts` (ny) med test: listan i webbläsaren
- `src/components/SaveArticle.tsx` (ny) med test, `src/pages/ArticlePage.tsx` med test: knappen
- `src/pages/ReadingListPage.tsx` (ny) med test: `/laslista`
- `src/domain/article.ts` och `src/resources/articleResource.ts` med tester, `src/resources/useArticle.ts`: hämtningen
- `src/app/App.tsx` med test, `src/app/navigation.ts`, `src/app/SiteMenu.tsx`, `src/app/SiteFooter.tsx`
- `src/i18n/dictionaries.ts`, `src/i18n/language.ts` (bara en kommentar)

**Testdata och webbläsartester**
- `cypress/e2e/reading-list.cy.ts` (ny), `cypress/support/commands.ts`, `cypress/support/inMemoryRepository.ts`

**Dokumentation**
- `supabase/README.md`, `docs/epics/EPIC-01-editorial-publishing.md`

## Key decisions

- Listan finns bara i läsarens webbläsare. Databasen ändras inte.
- En artikel visas som otillgänglig bara när ett lyckat svar gäller alla adresser som listan känner till för den. Vid fel, eller när en annan flik nyss har lagt till något, dras aldrig den slutsatsen.
- Två sparade versioner som har kopplats ihop visas som en, på den senast sparades plats.
- Knappen har samma text hela tiden och visas ifylld när artikeln är sparad. Bredvid den står läget och en länk till listan.
- Knappen står efter artikeln, före "Har du sett ett fel i artikeln?", så att artikelns utseende inte ändras. Läsaren behöver alltså rulla dit för att spara.
- Funktionen gör högst tre databasfrågor per anrop, oavsett antal artiklar.

## Tests

| Kontroll | Resultat |
|---|---|
| Funktionen och hämtningen | 3 filer, 174 tester, alla gröna |
| Webbläsarens del | 7 filer, 99 tester, alla gröna |
| Före ändringarna | de 7 av filerna som redan fanns hade 231 tester, alla gröna |
| Webbläsartester mot ett produktionsbygge | `reading-list` 8, `article` 40, `shell` 12, alla gröna |
| Typer och lint | gröna |
| Format | Nya filer följer Prettier. De ändrade filer som inte gör det gjorde det inte före arbetet heller, och har inte formaterats om |

### Inte körda här

- Hela enhetstestsviten med täckning och övriga webbläsartester hör till nästa steg och CI.
- `supabase/functions/articles/index.ts` körs bara i Supabase. Den nya databasfrågan där är inte provad mot en riktig databas, eftersom Docker saknas på datorn.

## Reader-facing texts to approve

| Var | Svenska | Engelska |
|---|---|---|
| Knappen på artikelsidan | Spara artikeln | Save the article |
| Vid knappen, när den är sparad | Artikeln finns i din läslista. | The article is in your reading list. |
| Länken vid knappen | Till läslistan | To the reading list |
| Vid knappen, efter borttagning | Artikeln är borttagen från läslistan. | The article has been removed from the reading list. |
| När det inte går att spara | Artikeln kunde inte sparas. Webbläsaren kan ha stängt av lagring, eller så är utrymmet slut. | The article could not be saved. Your browser may have storage turned off, or be out of space. |
| Menyn, sidfoten och sidans rubrik | Läslista | Reading list |
| Under rubriken | Artiklar som du har sparat för att läsa senare. | Articles that you have saved to read later. |
| Under rubriken | Listan finns bara i den här webbläsaren. Den kan försvinna, till exempel om du rensar webbläsarens data. | The list exists only in this browser. It can disappear, for example if you clear your browsing data. |
| Tom lista, rubrik | Inga sparade artiklar | No saved articles |
| Tom lista, text | Öppna en artikel och välj ”Spara artikeln” efter texten. Då hittar du den här. | Open an article and choose “Save the article” after the text. You will then find it here. |
| Otillgänglig artikel | Artikeln är inte tillgänglig just nu. | The article is not available right now. |
| Knappen i listan | Ta bort | Remove |
| Uppläst efter borttagning i listan | ”{rubrik}” är borttagen från läslistan. | “{headline}” has been removed from the reading list. |
| När det inte går att ta bort | Artikeln kunde inte tas bort. Webbläsaren kunde inte ändra läslistan. | The article could not be removed. Your browser could not change the reading list. |

Skärmläsare läser också upp rubriken på båda knapparna. Felet vid hämtning, "Försök igen" och "Till startsidan" är texter som redan finns.

## Deviations and limits

- **NFR1 är omskrivet efter ett beslut vid granskningen.** Funktionen lagrar och loggar inte adresserna. Den hämtar dock artiklarna med ett vanligt anrop till databasens API, där adresserna ingår, och Supabase egen API-logg kan spara det anropet. Det pekar inte ut läsaren. Samma sak gäller redan när en artikel öppnas. Att undvika det kräver en ny databasfunktion, alltså en migration, som kraven utesluter.
- Vid fel i åtgärden `saved` loggas bara felkoden, eftersom felet kan innehålla adresserna. Det ger mindre hjälp vid felsökning.
- Testet i `src/i18n/language.test.tsx` ändrades inte, som kraven räknade med. Det stämmer fortfarande, eftersom inget sparas förrän läsaren trycker på knappen.
- FR5.1: besluten är noterade och fyra av fem kriterier avbockade efter godkännandet. Kriteriet om läsarens konto återstår.
- Menyn finns bara på smalare skärmar. På breda skärmar nås listan från sidfoten och från knappen på artikelsidan.
- Ordning vid driftsättning: funktionen, sedan sajten. Med en ny sajt mot den gamla funktionen visar läslistan felet med "Försök igen", och inget tas bort.
