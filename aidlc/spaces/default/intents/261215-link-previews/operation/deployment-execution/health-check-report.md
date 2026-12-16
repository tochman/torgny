# Hälsokontroll: länkförhandsvisningar

Kontrollerat 2026-12-16, strax efter att publiceringen blev klar 02:50 UTC.

| Kontroll | Väntat | Utfall | Status |
|---|---|---|---|
| Övervakningen, körning 49705172093 | Går igenom | Går igenom | Frisk |
| Sidorna genom funktionen | HTTP 200 | HTTP 200 | Frisk |
| Svarstid, startsidan och fasta sidor | - | 330 till 480 ms, en hämtning var | Frisk |
| Svarstid, artikeln "Kramen" | Väntar högst 1,5 s på uppgifter | 510 till 900 ms i 12 hämtningar | Frisk |
| Rätt förhandsvisning för artikeln | Alla gånger | 12 av 12 | Frisk |
| Funktionen `articles`, `home` | Under 1 000 ms | 1 706 ms i övervakningen | Över målet |
| Funktionen `articles`, övriga anrop | Under 1 000 ms | 576 till 1 551 ms i övervakningen | Fyra av sju över målet |

## Att känna till

Funktionen `articles` är ibland långsam när den inte har använts på ett tag. Det är känt sedan tidigare och beror inte på det här arbetet. Men det kan märkas här: tar uppgifterna mer än 1,5 sekunder, får den som hämtar sidan den allmänna Torgny-förhandsvisningen, och en plattform kan spara den. Det har inte hänt i kontrollerna.

Händer det, be plattformen hämta sidan igen.
