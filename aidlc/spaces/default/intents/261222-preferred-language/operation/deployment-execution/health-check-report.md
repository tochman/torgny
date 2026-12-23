# Health Check Report: läsa på det språk man föredrar (US-0104)

**Fungerar.** Sajten, databasen och funktionerna svarar som de ska.

| Område | Kontroll | Status |
|---|---|---|
| Sajt | sidorna svarar och visas i webbläsare på rätt språk | OK |
| Databas | migration `20261227090000_reader_language.sql` körd | OK |
| Behörighet | besökare nekas | OK |
| Delade artikellänkar | rätt rubrik i sex av sex försök | OK |
| Svarstider | se nedan | OK, lästipsen är långsammare |

## Svarstider

Median av fem anrop från Sverige med svenska som läsarens språk, i millisekunder. Få mätningar, så små skillnader säger inget.

| Anrop | Före | Efter |
|---|---|---|
| Startsidan | 326 | 308 |
| Lista | 100 | 124 |
| Sökning | 306 | 283 |
| Skribenter | 203 | 168 |
| Lästips under en artikel | 170 | 341 |

Lästipsen tar ungefär dubbelt så lång tid, eftersom funktionen nu frågar databasen efter språkversioner i ett steg till. De hämtas för sig, under artikeln, och fördröjer inte texten.

## Följ upp

- Det första paret av artikel och översättning som publiceras: att det visas en gång i listor och sökning på båda språken.
