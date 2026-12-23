# Smoke Test Results: läsa på det språk man föredrar (US-0104)

## Flödets slutkontroll (CI-körning 51329078745)

**Godkänd.** Sidorna, `articles`-funktionens anrop, förhandsvisningen av en delad artikellänk, inloggningen till redaktionen och de tre behörighetskontrollerna gick igenom.

## Kontroller för hand efter driftsättningen (2026-12-23)

| Kontroll | Resultat |
|---|---|
| `/`, `/eu`, `/sverige`, `/sok`, `/redaktion` | 200 |
| Första besöket i Chrome med tom profil, webbläsaren anger bara engelska | sajten på engelska; startsidan säger "Swedish" vid fem artiklar |
| Detsamma med svenska, med engelska och svenska, och med bara tyska | sajten på svenska, ingen språkuppgift på startsidans kort |
| `/politik` med alla fyra språkinställningarna | åtta artikellänkar i varje |
| Startsida, lista, sökning, skribenter och lästips med svenska, engelska och utan språk | 200, samma antal som före driftsättningen |
| Okänt språk i anropet | 400, "Unknown reader language." |
| Delad artikellänk, sex försök | rätt rubrik i alla, 0,5–0,7 s |

## Inte provat på sajten

- Två hopslagna språkversioner. Lista och sökning gav lika många artiklar på båda språken, så det verkar inte finnas något publicerat par att slå ihop ännu. Det är provat i CI mot en riktig databas.
- Byte av språk med väljaren. Det är provat i CI i en riktig webbläsare.
