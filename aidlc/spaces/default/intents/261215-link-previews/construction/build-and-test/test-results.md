# Test results

Kört 2026-12-16 på commit `d418c69`, efter sammanslagningen med `main` (pull request 14). Dels i CI, [körning 49702631926](https://github.com/tochman/torgny/actions/runs/49702631926) för pull request 15, dels på den här datorn (macOS, Node 22.24.0).

**Utfall: allt går igenom i CI.** Det som bara kan provas på den publicerade sajten återstår.

## Build

Godkänt i CI och lokalt. `dist/` byggs, och funktionen blir en fil på 33 kB utan importer.

## Tests

| Kontroll | Var | Totalt | Godkända | Fallerade |
|---|---|---|---|---|
| Lint, typkontroll | Node, CI och lokalt | - | Godkända | - |
| Enhetstester | jsdom och Node, CI och lokalt | 762 i 48 filer | 762 | 0 |
| Cypress | riktig webbläsarmotor, CI | 109 | 109 | 0 |
| Lighthouse | Chrome, mobil, CI | 3 sidor, 9 körningar | 3 sidor | 0 |
| Databastester (pgTAP) | riktig Postgres, CI | 310 i 7 filer | 310 | 0 |
| Integrationstester | riktig Supabase, CI | 7 i 2 filer | 7 | 0 |
| `npm audit --omit=dev` | lokalt, före sammanslagningen | - | Inga kända sårbarheter | - |
| Funktionen i Netlifys lokala server | Node och Deno, under kodbygget, före sammanslagningen | se `code-summary.md` | Godkänd | - |

Enhetstesterna omfattar också filerna i `unit-test-instructions.md`.

## Failure details

Inga fel i CI.

Före sammanslagningen föll ett Cypress-test på Mac: `cypress/e2e/editor.cy.ts`, "by keyboard alone". Det föll likadant utan det här arbetet, och det går igenom i CI. Troligen öppnar nedåtpil listan på Mac i stället för att byta värde, men det är inte bevisat.

## Coverage

`vitest run --coverage` på hela projektet, lokalt efter sammanslagningen: 96,65 % av raderna (2 426 av 2 510). Gränsen är 80 %, och samma kontroll går igenom i CI.

## Page speed

Lighthouse i CI klarar gränserna på alla tre sidorna: största innehållet inom 2 500 ms och layoutförskjutning högst 0,1.

Lokalt, före sammanslagningen, hade artikelsidan 27 ms kvar till gränsen (2 473 ms). Lighthouse kör sidan utan funktionen, så väntan på artikelns uppgifter, högst 1,5 sekunder, ingår inte.

## Inte kört

| Kontroll | Varför | Var det körs |
|---|---|---|
| Kontrollerna efter publicering, säkerhetshuvuden och bilder hos Netlify | Kräver den publicerade funktionen | Deployment Execution |
| Hur plattformarna visar länkarna | Kräver publika adresser | Deployment Execution, för hand |
