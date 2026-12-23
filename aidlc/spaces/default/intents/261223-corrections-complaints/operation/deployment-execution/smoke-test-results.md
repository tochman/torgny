# Smoke Test Results: hantera rättelser och klagomål (US-0607)

## Flödets slutkontroll (CI-körning 51347378949)

**Godkänd.** Sidorna, `articles`-funktionens anrop, förhandsvisningen av en delad artikellänk, inloggningen till redaktionen och de tre behörighetskontrollerna gick igenom.

## Kontroller efter driftsättningen (2026-12-23)

| Kontroll | Resultat |
|---|---|
| `/`, `/eu`, `/sverige`, `/sok`, `/om-torgny`, `/redaktion`, `/redaktion/anmalningar` och den nyaste artikeln | 200 |
| Den nyaste artikeln i Chrome | länken "Anmäl felet till redaktionen" finns, med artikelns rubrik och adress rätt ifyllda i mejlet |
| Samma artikel, `get` i funktionen | svarar med `corrections: []`, och sidan visar ingen rad om rättelse |
| `editorial_corrections` som besökare | nekas, HTTP 401 |

## Inte provat på sajten

- Att föra in en anmälan, publicera en rättelse och ta bort den. Det kräver inloggning och skulle synas för läsarna. Det är provat i CI: databasen med pgTAP, och verktyget i en riktig webbläsare med en ersättare för databasen.
