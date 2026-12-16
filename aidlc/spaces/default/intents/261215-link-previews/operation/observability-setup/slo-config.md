# Servicenivåer

Målen är oförändrade.

| Nivå | Mål | Period | Läge |
|---|---|---|---|
| Tillgänglighet | 99,5 % av övervakningens körningar lyckas | Rullande 30 dagar | Förhandsvisningen räknas in när ändringen är mergad |
| Svarstid, `home` | p95 under 1 000 ms | Rullande 30 dagar | 1 706 ms i en körning efter publiceringen. Över målet, som före det här arbetet |

## Förhandsvisningen

| Signal | Slag | Gräns |
|---|---|---|
| Startsidan och den nyaste artikeln har rätt förhandsvisning | Hälsa | Larm efter tre misslyckade försök i samma körning |
| Rader med `[linkPreview]` i Netlifys logg | Fel | Titta närmare om de kommer varje dag |

Det finns inget eget procentmål än. Den långsamma funktionen `articles` är den troligaste orsaken till en allmän förhandsvisning, eftersom väntan är högst 1,5 sekunder. Att göra den snabbare är ett eget arbete, som redan är känt.
