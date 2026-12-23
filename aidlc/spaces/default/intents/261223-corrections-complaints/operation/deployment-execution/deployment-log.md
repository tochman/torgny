# Deployment Log: hantera rättelser och klagomål (US-0607)

- **Datum:** 2026-12-23
- **Mål:** produktion: Netlify-sajten https://torgnymagasin.se och Supabase-projektet "torgny".
- **Vad:** pull request #37, merge commit `a5f305f`.
- **Hur:** det befintliga flödet, `.github/workflows/ci.yml`, CI-körning 51347378949.
- **Beslut:** användaren skrev "merge and deploy" (Q1).
- **Resultat:** allt är ute, och hela körningen är grön.

## Förlopp

1. Alla testjobb gick igenom på `main`: lint, typer, enhetstester och bygge, webbläsartester, Lighthouse och databastester.
2. Migrationen `20261228090000_article_corrections.sql` kördes.
3. Funktionerna `articles`, `feed`, `write-draft` och `commons-images` publicerades, därefter sajten.
4. Slutkontrollen av sajten godkändes.

## Databas

Migrationen lägger till tre tomma tabeller i det stängda schemat `editorial`, fem funktioner för verktyget och `article_corrections` för läsarna. Ingen befintlig tabell, rad eller funktion ändras.

## Återgång

- **Kod:** återställ merge commit `a5f305f` på `main`, men behåll migrationsfilen. Utan den stoppar nästa driftsättning. Rulla tillbaka sajten före funktionen, enligt `supabase/README.md`.
- **Databas:** migrationen kan ligga kvar. Det som är infört finns kvar, men den äldre sajten visar inga rättelser och det äldre verktyget inga anmälningar.
