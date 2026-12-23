# Health Check Report: hantera rättelser och klagomål (US-0607)

**Fungerar.** Sajten, databasen och funktionen svarar som de ska.

| Område | Kontroll | Status |
|---|---|---|
| Sajt | sidorna svarar, och den nya länken visas i webbläsare | OK |
| Databas | migration `20261228090000_article_corrections.sql` körd | OK |
| Funktion | `articles` svarar med rättelser | OK |
| Behörighet | besökare nekas anmälningarna | OK |
| Övervakning | senaste körningen, före driftsättningen, är grön och inga larm är öppna | OK |

Svarstiden för en enskild artikel är inte jämförd före och efter. Rättelserna hämtas samtidigt med det övriga om artikeln.

## Följ upp

- Den första riktiga rättelsen: att raden vid datumet och texten under artikeln ser rätt ut.
