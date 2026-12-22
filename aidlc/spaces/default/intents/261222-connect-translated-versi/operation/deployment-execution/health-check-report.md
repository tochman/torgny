# Health Check Report: koppla ihop språkversioner (US-0103)

**Fungerar, med ett känt fel.** Sajten, databasen och funktionerna svarar som de ska. Delade artikellänkar visar ibland fel rubrik.

| Område | Kontroll | Status |
|---|---|---|
| Sajt | sidorna svarar och visas i webbläsare | OK |
| Databas | migration `20261226090000_article_translations.sql` körd | OK |
| Behörighet | besökare nekas | OK |
| Artikelsvar | åtta anrop, 240–613 ms | OK |
| Delade artikellänkar | fel rubrik i ett av åtta försök, och i flödets tre | FEL |

## Delade artikellänkar

- **Vad som händer:** den som delar en artikellänk kan få Torgnys allmänna rubrik och bild i stället för artikelns. Artikeln öppnas ändå som vanligt.
- **Trolig orsak:** förhandsvisningen ger upp efter 1,5 sekunder (`TIME_LIMIT_MS` i `src/preview/linkPreview.ts`), och första svaret efter en stunds vila kan ta längre tid. Netlifys logg är inte läst, så det är inte bevisat.
- **Före US-0103:** felet fanns redan i larmet 05:23 UTC samma dag (ärende #32). Om US-0103 har gjort det vanligare är inte mätt.
- **Följd:** både övervakningen och nästa driftsättning kan bli röda tills felet är rättat.

## Följ upp

- Rätta förhandsvisningen av delade länkar.
- Den första kopplingen som en redaktör gör i produktion.
