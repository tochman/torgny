# Test results

Kört 2026-12-16 på den här datorn (macOS, Node 22.24.0), i en tillfällig kopia av projektet på en disk som skiljer på stora och små bokstäver. Inget är committat eller publicerat.

**Utfall: allt går igenom utom ett webbläsartest, som bara faller på Mac.** Ändringarna har ännu inte körts i CI.

## Build

Godkänt. `dist/` byggs, och funktionen blir en fil på 27 kB utan importer.

## Tests

| Kontroll | Var | Totalt | Godkända | Fallerade |
|---|---|---|---|---|
| Lint, typkontroll | Node | - | Godkända | - |
| Enhetstester | jsdom och Node | 696 i 44 filer | 696 | 0 |
| Kommandot i `unit-test-instructions.md` | jsdom och Node, i projektmappen | 69 i 5 filer | 69 | 0 |
| Cypress | riktig webbläsarmotor | 102 i 9 filer | 101 | 1 |
| Lighthouse | Chrome, mobil | 3 sidor | 3 sidor | 0 |
| `npm audit --omit=dev` | - | - | Inga kända sårbarheter | - |
| Funktionen i Netlifys lokala server | Node och Deno, under kodbygget | se `code-summary.md` | Godkänd | - |

Direkt i projektmappen faller typkontroll, bygge och 12 enhetstester, eftersom två filnamn krockar på en vanlig Mac-disk. Se `build-instructions.md`.

## Failure details

`cypress/e2e/editor.cy.ts:121`, "writes, formats, adds an image, previews and publishes by keyboard alone":

- **Fel:** språkfältet skulle ha värdet `sv` efter nedåtpil, men var tomt.
- **Det faller likadant utan det här arbetet** på den här datorn.
- **Det går igenom i CI** på `main`, körning 49700386049 från 2026-12-16, med 102 av 102 godkända.
- **Trolig orsak:** på Mac öppnar nedåtpil listan i stället för att byta värde. Det är inte bevisat.

## Coverage

`npm run test:coverage`, kod 0, gräns 80 % av raderna.

| Rader | Satser | Grenar | Funktioner |
|---|---|---|---|
| 96,51 % | 95,13 % | 91,16 % | 95,28 % |

## Page speed

Medianen av tre körningar. Gränser: största innehållet inom 2 500 ms, layoutförskjutning högst 0,1.

| Sida | Största innehållet | Förskjutning |
|---|---|---|
| `/` | 1 813 ms | 0 |
| En artikel | 2 473 ms | 0 |
| `/eu` | 759 ms | 0,001 |

Artikelsidan har 27 ms kvar till gränsen, ungefär som tidigare. Lighthouse kör sidan utan funktionen. Väntan på artikelns uppgifter, högst 1,5 sekunder, ingår alltså inte i siffrorna.

## Inte kört

| Kontroll | Varför | Var det körs |
|---|---|---|
| Ändringarna i CI, med databastesterna | Inget är pushat | En pull request |
| Kontrollerna efter publicering, säkerhetshuvuden och bilder hos Netlify | Kräver den publicerade funktionen | Deployment Execution |
| Hur plattformarna visar länkarna | Kräver publika adresser | Deployment Execution, för hand |
