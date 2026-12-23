# Deployment Log: läsa på det språk man föredrar (US-0104)

- **Datum:** 2026-12-23
- **Mål:** produktion: Netlify-sajten https://torgnymagasin.se och Supabase-projektet "torgny".
- **Vad:** pull request #36, merge commit `ce509f1`.
- **Hur:** det befintliga flödet, `.github/workflows/ci.yml`, CI-körning 51329078745.
- **Beslut:** användaren valde "Driftsätt nu" (Q1).
- **Resultat:** allt är ute, och hela körningen är grön.

## Förlopp

1. Alla testjobb gick igenom på `main`: lint, typer, enhetstester och bygge, webbläsartester, Lighthouse och databastester.
2. Migrationen `20261227090000_reader_language.sql` kördes.
3. Funktionerna `articles`, `feed`, `write-draft` och `commons-images` publicerades, därefter sajten.
4. Slutkontrollen av sajten godkändes.

## Databas

Migrationen lägger till funktionerna `language_versions` och `articles_for_reader` och ersätter `search_articles` med en som har en sista, valfri parameter. Ingen tabell eller rad ändras.

## Återgång

- **Kod:** återställ merge commit `ce509f1` på `main`, men behåll migrationsfilen. Utan den stoppar nästa driftsättning. Rulla tillbaka sajten före funktionen, enligt `supabase/README.md`.
- **Databas:** migrationen kan ligga kvar. Utan läsarens språk svarar allt som förut.
