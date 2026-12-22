# Smoke Test Results: koppla ihop språkversioner (US-0103)

## Flödets slutkontroll (CI-körning 51080526887)

**Underkänd.** `articles`-funktionens anrop och startsidans förhandsbild gick igenom. Den nyaste artikelns länk visade Torgnys allmänna rubrik i alla tre försöken, och kontrollen stoppade där.

## Kontroller för hand efter driftsättningen (2026-12-22)

De tre sista raderna ersätter det som slutkontrollen inte hann med.

| Kontroll | Resultat |
|---|---|
| `/`, `/sok`, `/eu`, `/redaktion` | 200 |
| Startsidan och artikelsidan i Chrome | rubriken visas |
| Redaktionsverktyget på sajten (`EditorialApp-DotOjJQK.js`) | innehåller den nya koden för kopplingar |
| Artikelsvaret | har det nya fältet `translation`, här `null` eftersom artikeln inte är kopplad |
| Sökning på "energi" | 200, 4 träffar, med det nya fältet `other_language` |
| Läsa, spara och ta bort en koppling som besökare | 401, nekas |
| Tabellen med kopplingar som besökare | går inte att nå |
| Delad artikellänk, åtta försök | fel rubrik i det första (3,2 s), rätt i de sju följande |
| `/redaktion` i Chrome | inloggningsformuläret visas, säkerhetsrubrikerna finns |
| Redaktionens artikellista som besökare | 401, nekas |
| `feed` och `write-draft` utan behörighet | 401, nekar själva |

## Inte provat på sajten

Ingen har loggat in och kopplat ihop två artiklar i produktion. Därför är inte heller länken mellan språkversioner, märkningen och den sammanslagna sökträffen sedda där. De är provade i CI.
