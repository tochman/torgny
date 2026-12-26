# Deployment Log: spara en artikel (US-0106)

- **Datum:** 2026-12-26
- **Mål:** produktion: Netlify-sajten https://torgnymagasin.se och Supabase-projektet "torgny".
- **Vad:** pull request #39, merge commit `51d9350`.
- **Hur:** det befintliga flödet, `.github/workflows/ci.yml`, CI-körning 51958530275.
- **Beslut:** användaren svarade "Nu" (Q1).
- **Resultat:** allt är ute, och hela körningen är grön.

## Förlopp

1. Alla testjobb gick igenom på `main`: lint, typer, enhetstester och bygge, webbläsartester, Lighthouse och databastester.
2. Funktionerna publicerades, `articles` med den nya åtgärden `saved`, därefter sajten.
3. Slutkontrollen av sajten godkändes.

## Databas

Ingen ny migration. Ingen tabell, rad eller behörighet ändras.

## Återgång

Återställ merge commit `51d9350` på `main`. Rulla tillbaka sajten före funktionen, enligt `supabase/README.md`. Det läsarna har sparat ligger kvar i deras webbläsare men visas inte av den äldre sajten.
