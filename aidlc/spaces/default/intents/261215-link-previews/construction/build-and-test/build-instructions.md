# Build instructions

## Förutsättningar

- Node 22.22.2 eller senare i 22-serien.
- En disk som skiljer på stora och små bokstäver, som i CI. På en vanlig Mac-disk krockar `src/editorial/AnalysisText.tsx` och `src/editorial/analysisText.ts`, och typkontroll, bygge och 12 enhetstester faller.
- Docker, bara för databastesterna. Den här datorn har det inte, så de körs i CI.

## Installera

```bash
npm ci
```

## Miljö

För ett lokalt bygge mot påhittade data:

```bash
export VITE_SUPABASE_URL=http://localhost:54321
export VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key
```

Värdena byggs in både i sajten och i funktionen för förhandsvisningar. Inget behöver ställas in hos Netlify.

## Bygg och kontrollera

| Steg | Kommando |
|---|---|
| Lint | `npm run lint` |
| Typkontroll | `npm run typecheck` |
| Enhetstester med täckning | `npm run test:coverage` |
| Bygge | `npm run build` |
| Webbläsartester | `npm run test:e2e:ci` |
| Sidhastighet | `npm run lighthouse` |
| Funktionen med Netlifys regler | `npx --yes netlify-cli@26.2.0 dev --offline` |

Bygget är bra när varje kommando slutar med kod 0 och både `dist/index.html` och `netlify/edge-functions/link-preview.js` finns. Bygg före webbläsartesterna och Lighthouse, som provar det som ligger i `dist`.

## Felsökning

- **Förhandsvisningen syns inte med `npm run preview`:** det kommandot kör inte funktionen. Använd Netlifys verktyg ovan.
- **Testet "by keyboard alone" i `editor.cy.ts` faller på Mac:** det går igenom i CI på Linux.
- **Port 4173 är upptagen:** stoppa den andra servern.
