# Deployment Log: se uppdateringar och rättelser på en artikel (US-0108)

- **Datum:** 2026-12-25
- **Mål:** produktion: Netlify-sajten https://torgnymagasin.se och Supabase-projektet "torgny".
- **Vad:** pull request #38, merge commit `35a14b0`.
- **Hur:** det befintliga flödet, `.github/workflows/ci.yml`, CI-körning 51770365153.
- **Beslut:** användaren svarade "Nu" (Q1).
- **Resultat:** allt är ute, och hela körningen är grön.

## Förlopp

1. Alla testjobb gick igenom på `main`: lint, typer, enhetstester och bygge, webbläsartester, Lighthouse och databastester.
2. Migrationen `20261229090000_article_dates.sql` kördes.
3. Funktionerna `articles`, `feed`, `write-draft` och `commons-images` publicerades, därefter sajten.
4. Slutkontrollen av sajten godkändes.

## Databas

Migrationen lägger till läsfunktionen `article_dates`. Ingen befintlig tabell, rad eller funktion ändras.

## Återgång

- **Kod:** återställ merge commit `35a14b0` på `main`, men behåll migrationsfilen. Utan den stoppar nästa driftsättning. Rulla tillbaka sajten före funktionen, enligt `supabase/README.md`.
- **Databas:** migrationen kan ligga kvar. Den äldre sajten använder den inte.
