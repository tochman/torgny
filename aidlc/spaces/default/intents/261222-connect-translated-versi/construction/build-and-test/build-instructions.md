# Bygginstruktioner: koppla ihop översatta versioner (US-0103)

## Beroenden och miljö

- `npm ci` från projektets rot. Inget nytt paket och ingen ny hemlighet.
- `SHIM="--require ./aidlc/spaces/default/intents/261218-article-archive-delete/.aidlc-zstd-shim.cjs"`: Vitest på den här datorn behöver den i `NODE_OPTIONS`.
- Webbläsartesterna behöver ett bygge med samma platshållare som CI: `VITE_SUPABASE_URL=http://localhost:54321` och `VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key`.
- Ingen Docker på den här datorn: pgTAP körs bara i CI på en pull request.

## Kommandon

| Steg | Kommando |
|---|---|
| Lint | `npm run lint` |
| Typer | `npm run typecheck` |
| Enhetstester med täckning (golv: 80 % av raderna) | `NODE_OPTIONS="$SHIM" npm run test:coverage` |
| Bygge | `npm run build` med platshållarna |
| Webbläsartester | `npm run test:e2e:ci` efter bygget |
| Databastester | `supabase test db`, bara i CI |

## Kontrollera bygget

Varje kommando avslutas med 0, och `dist/` innehåller `EditorialApp-*.js`. CI kör samma kommandon på en pull request.

## Felsökning

- Vitest startar inte och nämner zstd: ersättningen i `NODE_OPTIONS` saknas.
- Två äldre webbläsartester faller på macOS där en piltangent ska ändra en stängd lista. De går igenom i CI på Linux.
