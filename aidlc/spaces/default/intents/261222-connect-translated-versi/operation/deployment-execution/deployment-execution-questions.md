# Deployment Execution Questions: koppla ihop språkversioner (US-0103)

## Q1. [Release] När ska US-0103 slås ihop och driftsättas?

När pull request #34 slås ihop med `main` går US-0103 ut i produktion genom det befintliga flödet. Alla kontroller i CI är gröna, även migrationen och databastesterna.

Driftsättningen kör en migration, `20261226090000_article_translations.sql`. Den lägger till en tabell, funktioner och en spärr för språkbyte, och ersätter sökfunktionen med en som anropas på samma sätt. Därefter publiceras funktionerna och sajten.

Sajten svarar, men larmet från i morse (ärende #32) är öppet: en delad artikellänk visade Torgnys allmänna rubrik i stället för artikelns egen. Vid kontroll 2026-12-22 hände det på det första av fyra försök. Den troliga orsaken är att förhandsvisningen bara väntar 1,5 sekunder på artikeln. Felet fanns före US-0103, som lägger till en databasfråga i samma svar, parallellt med de andra.

A. Nu: jag slår ihop pull request #34, följer driftsättningen och kontrollerar sajten
B. Rätta förhandsvisningen först och driftsätt båda tillsammans
C. Senare: du slår ihop den själv och jag kontrollerar sajten efteråt
X. Other (please specify)

[Answer]: A
