# Bygginstruktioner: se uppdateringar och rättelser på en artikel (US-0108)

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
| Webbläsartester | `npm run test:e2e:ci` efter bygget, eller `npx vite preview --port 4173 --strictPort` och `npx cypress run --spec <filer>` i tre samtidiga delar |
| Databastester | `supabase test db` och `npm run test:integration`, bara i CI |

## Kontrollera bygget

Varje kommando avslutas med 0, och `dist/` innehåller `EditorialApp-*.js`. CI kör samma kommandon på en pull request.

## Felsökning

- Vitest startar inte: fel Node-version i `PATH`.
- Ett tidstest i `versions.test.ts` kan överskrida sin gräns när mycket körs samtidigt: kör `npm run test:coverage` ensamt.
- Två äldre webbläsartester, i `editor.cy.ts` (rad 122) och `attitudes.cy.ts` (rad 64), faller på macOS där en piltangent ska ändra en stängd lista. De går igenom i CI på Linux.
