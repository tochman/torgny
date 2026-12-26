# Smoke Test Results: spara en artikel (US-0106)

## Flödets slutkontroll (CI-körning 51958530275)

**Godkänd.** Sidorna, `articles`-funktionens anrop, förhandsvisningen av en delad artikellänk och de tre behörighetskontrollerna gick igenom. Åtgärden `saved` ingår inte i den kontrollen.

## Kontroller efter driftsättningen (2026-12-26, i Chrome)

| Kontroll | Resultat |
|---|---|
| `/`, `/laslista`, `/eu`, `/sverige`, `/sok`, `/om-torgny` och `/redaktion` | 200 |
| Tom läslista | förklaringen visas, sidan har `noindex` och länken finns i sidfoten |
| Spara två artiklar med knappen | "Artikeln finns i din läslista." på båda, och den senast sparade står först i listan |
| En lista med 13 publicerade artiklar och en adress som inte finns | 13 kort med rätt rubriker; den okända visas med "Artikeln är inte tillgänglig just nu." och utan länk |
| Ta bort en artikel i listan | den försvinner, det meddelas för skärmläsare och fokus går till nästa knapp |
| Byt till engelska | sidan heter "Reading list" |

Artiklarna som sparades vid provet är borttagna ur webbläsaren.

## Inte provat på sajten

- Två språkversioner som en post: ingen av de 13 artiklarna har en publik språkversion till. Det är provat i CI mot en riktig databas och i en riktig webbläsare.
- Safari, Firefox, mobil och en verklig skärmläsare.
