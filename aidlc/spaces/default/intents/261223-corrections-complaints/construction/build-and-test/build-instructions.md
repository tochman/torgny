# Bygginstruktioner: hantera rättelser och klagomål (US-0607)

## Beroenden och miljö

- `npm ci` från projektets rot. Inget nytt paket och ingen ny hemlighet.
- Vitest behöver en nyare Node än datorns förvalda. Lägg Node 22.24.0 först i `PATH`: `/Users/thomasochman/.npm/_npx/21784b25f44bd496/node_modules/node/bin`.
- Webbläsartesterna behöver ett bygge med samma platshållare som CI: `VITE_SUPABASE_URL=http://localhost:54321` och `VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key`.
- Ingen Docker på den här datorn: databastesterna körs bara i CI på en pull request.

## Kommandon

| Steg | Kommando |
|---|---|
| Lint | `npm run lint` |
| Typer | `npm run typecheck` |
| Enhetstester med täckning (golv: 80 % av raderna) | `npm run test:coverage` |
| Bygge | `npm run build` med platshållarna |
| Webbläsartester | `npm run test:e2e:ci` efter bygget |
| Databastester | `supabase test db` och `npm run test:integration`, bara i CI |

## Kontrollera bygget

Varje kommando avslutas med 0, och `dist/` innehåller `EditorialApp-*.js`. CI kör samma kommandon på en pull request.

## Felsökning

- Vitest startar inte: fel Node-version i `PATH`.
- Testet "compares two entirely different texts of 5000 words" i `versions.test.ts` överskrider sin tidsgräns: kör `npm run test:coverage` ensamt, inte samtidigt med bygge och lint.
- Två äldre webbläsartester, i `editor.cy.ts` och `attitudes.cy.ts`, faller på macOS där en piltangent ska ändra en stängd lista. De har tidigare gått igenom i CI på Linux.
