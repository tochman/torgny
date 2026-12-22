# Deployment Log: koppla ihop språkversioner (US-0103)

- **Datum:** 2026-12-22
- **Mål:** produktion: Netlify-sajten https://torgnymagasin.se och Supabase-projektet "torgny".
- **Vad:** pull request #34, merge commit `4cb3320`.
- **Hur:** det befintliga flödet, `.github/workflows/ci.yml`, CI-körning 51080526887.
- **Beslut:** användaren valde "Driftsätt nu" (Q1), med kännedom om det öppna larmet #32.
- **Resultat:** allt är ute, men körningen är röd: slutkontrollen föll på förhandsvisningen av en delad artikellänk.

## Förlopp

1. Alla testjobb gick igenom på `main`: lint, typer, enhetstester och bygge, webbläsartester, Lighthouse och databastester.
2. Migrationen `20261226090000_article_translations.sql` kördes.
3. Funktionerna `articles`, `feed`, `write-draft` och `commons-images` publicerades, därefter sajten.
4. Slutkontrollen stoppade vid artikellänkens förhandsvisning, efter tre försök. Kontrollerna efter den kördes inte i flödet. De gjordes för hand, se `smoke-test-results.md`.

## Databas

Migrationen lägger till tabellen `editorial.article_translations`, funktioner för att läsa, spara och ta bort en koppling och en spärr mot språkbyte på kopplade artiklar. Den ersätter `search_articles` med en version som anropas på samma sätt.

## Återgång

- **Kod:** återställ merge commit `4cb3320` på `main`, men behåll migrationsfilen. Utan den stoppar nästa driftsättning. Rulla tillbaka sajten före funktionen, enligt `supabase/README.md`.
- **Databas:** migrationen kan ligga kvar.
