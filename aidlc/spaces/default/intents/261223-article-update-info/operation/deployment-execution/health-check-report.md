# Health Check Report: se uppdateringar och rättelser på en artikel (US-0108)

**Fungerar.** Sajten, databasen och funktionen svarar som de ska.

| Område | Kontroll | Status |
|---|---|---|
| Sajt | sidorna svarar, och "Uppdaterad" visas i webbläsare | OK |
| Databas | migration `20261229090000_article_dates.sql` körd | OK |
| Funktion | `articles` svarar med de nya tiderna, på 0,2–0,4 s för de nio artiklar som mättes | OK |
| Behörighet | besökare får bara tidpunkter för publika artiklar | OK |
| Övervakning | senaste körningen, före driftsättningen, är grön och inga larm är öppna | OK |

Svarstiden är inte jämförd med tiden före driftsättningen. De nya tiderna hämtas samtidigt med det övriga om artikeln.

## Följ upp

- Den första artikeln som publiceras igen eller både rättas och uppdateras: att raden med datum ser rätt ut.
