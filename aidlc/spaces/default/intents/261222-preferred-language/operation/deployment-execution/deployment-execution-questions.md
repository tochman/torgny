# Deployment Execution Questions: läsa på det språk man föredrar (US-0104)

## Q1. [Release] När ska US-0104 slås ihop och driftsättas?

När pull request #36 slås ihop med `main` går US-0104 ut i produktion genom det befintliga flödet. Alla kontroller i CI är gröna, även migrationen och databastesterna.

Driftsättningen kör en migration, `20261227090000_reader_language.sql`. Den lägger till två funktioner och ersätter sökfunktionen med en som har en extra, valfri parameter. Ingen tabell eller rad ändras. Därefter publiceras funktionerna och sajten.

Sajten svarar, den senaste övervakningen är grön och inga larm är öppna. Svarstiderna före driftsättningen är uppmätta för jämförelse.

För läsarna: den som inte har valt språk och vars webbläsare anger engelska men inte svenska får sajten på engelska vid nästa besök.

A. Nu: jag slår ihop pull request #36, följer driftsättningen och kontrollerar sajten
B. Senare: du slår ihop den själv och jag kontrollerar sajten efteråt
X. Other (please specify)

[Answer]: A
