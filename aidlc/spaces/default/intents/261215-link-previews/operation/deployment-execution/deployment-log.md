# Publiceringslogg: länkförhandsvisningar

| | |
|---|---|
| Vad | Pull request 15, merge-commit `18a4620` |
| Godkänd av | Produktägaren, 2026-12-16, tillsammans med publiceringsplanen |
| CI före merge | [Körning 49703748437](https://github.com/tochman/torgny/actions/runs/49703748437), grön på `a0dce11`, samma commit som mergades |
| Publicering | [Körning 49704236919](https://github.com/tochman/torgny/actions/runs/49704236919), 02:45 till 02:50 UTC, grön |
| Databas | Inga migreringar |
| Återgång | Behövdes inte |

## Förlopp

1. Pull request 16 mergades och publicerades först. Den versionen går att gå tillbaka till.
2. `main` slogs ihop med grenen, och testerna kördes om.
3. Pull request 15 mergades. Alla steg i publiceringen gick igenom, även det nya som skriver projektets id i `netlify.toml`.
4. Den automatiska kontrollen och övervakningen gick igenom.

## Det som var osäkert före publiceringen

- **Netlify tar emot funktionen med det vanliga kommandot:** ja.
- **`[images]` i `netlify.toml` används:** ja. Torgnys egna bilder görs om, och en främmande adress nekas.
- **Kontots plan:** funktionen och bildtjänsten fungerar i dag. Planens gränser för användning är inte kontrollerade.
