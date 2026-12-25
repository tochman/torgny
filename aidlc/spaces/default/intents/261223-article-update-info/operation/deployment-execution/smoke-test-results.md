# Smoke Test Results: se uppdateringar och rättelser på en artikel (US-0108)

## Flödets slutkontroll (CI-körning 51770365153)

**Godkänd.** Sidorna, `articles`-funktionens anrop, förhandsvisningen av en delad artikellänk, inloggningen till redaktionen och de tre behörighetskontrollerna gick igenom.

## Kontroller efter driftsättningen (2026-12-25)

| Kontroll | Resultat |
|---|---|
| `/`, `/eu`, `/sverige`, `/sok`, `/om-torgny`, `/redaktion` och den nyaste artikeln | 200 |
| `get` i funktionen för alla 13 publicerade artiklar | 200, med de nya fälten |
| Artiklar med en senare ändring | 9 av 13, alla ändrade 2026-12-15 |
| `nya-regler-for-ai-i-eu-tar-form` i Chrome, engelskt gränssnitt | "4 December 2026" och "Updated 15 December 2026" |
| `kramen` i Chrome | "15 December 2026" och "Updated 15 December 2026": publicerad och ändrad samma dag, som kraven säger |
| `article_dates` som besökare | bara de två tiderna; en okänd artikel ger inget |
| `editorial_corrections` som besökare | nekas, HTTP 401 |

## Inte provat på sajten

- "Först publicerad" och "Rättad" tillsammans med "Uppdaterad": ingen publicerad artikel har publicerats igen eller rättats än. Det är provat i CI, i databasen och i en riktig webbläsare.
- Förhandsvisningen i verktyget, som kräver inloggning. Den är provad i enhetstester.
