# Publiceringens inställningar

Publiceringen är jobbet `deploy` i `.github/workflows/ci.yml`. Det körs efter en push till `main`, när `checks`, `e2e`, `lighthouse` och `database` har gått igenom. En pull request publicerar inget.

## Steg

1. Kontrollera kontaktadressen och att öppen registrering är avstängd.
2. Databasens migreringar. Det här arbetet har inga.
3. Funktionerna `articles` och `feed`, och adressen för timläsningen. Oförändrade.
4. Bygg sajten. **Nytt:** bygget skapar också `netlify/edge-functions/link-preview.js`.
5. **Nytt:** skriv Supabase-projektets id i `netlify.toml`, så att bildtjänsten bara tar emot bilder från Torgnys egen lagring. Steget stoppar publiceringen om det misslyckas.
6. Publicera till Netlify, med samma kommando som förut.
7. Kontrollera den riktiga sajten. **Nytt:** förhandsvisningens titel, adress och bild på startsidan och i den nyaste artikeln, och säkerhetshuvudet `X-Frame-Options` på startsidan.

Ändringarna gjordes i Code Generation. Inget mer har ändrats i det här steget.

Sedan pull request 16 startar en push som bara ändrar `.thadeus/` varken tester eller publicering.

## Hemligheter

Inga nya. Steg 5 använder `SUPABASE_PROJECT_REF`, som jobbet redan har.

## Säkerhet

| Ändring | Risk | Skydd |
|---|---|---|
| Kod körs hos Netlify framför varje publik sida | Ett fel kan drabba alla sidor | Vid fel skickas sidan utan funktionen (`onError: 'bypass'`). `/redaktion` går aldrig genom den |
| Funktionen läser artiklar | Utkast kan läcka | Den har samma publika nyckel som en läsare, och databasen lämnar bara ut publicerat |
| Text från artiklar skrivs i HTML | Främmande kod på sidan | Alla tecken med betydelse i HTML ersätts, och det är testat |
| Bildtjänsten gör om bilder | Andra kan använda den för egna bilder | Den tar bara emot bilder från sajten och Torgnys lagring |

## Går inte att prova före publiceringen

- Att Netlify tar emot funktionen och `[images]` med det kommando som används. Enligt verktygets källkod gör det så.
- Att kontots plan omfattar funktionen och bildtjänsten.

Stämmer något av det inte, blir kontrollen i steg 7 röd. Den nya sajten är då redan publicerad. Se `rollback-runbook.md`.
