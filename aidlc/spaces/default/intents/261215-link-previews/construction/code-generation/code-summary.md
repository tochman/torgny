# Code summary: länkförhandsvisningar

Alla 13 steg i planen är byggda. Inget är committat eller publicerat.

## Filer

**Nya**

- `src/preview/linkPreview.ts`: väljer titel, beskrivning och bild för en adress och skriver in taggarna
- `src/preview/edge.ts`: funktionen som Netlify kör framför de publika sidorna
- `src/preview/linkPreview.test.ts` och `src/preview/edge.test.ts`
- `vite.edge.config.ts`: bygger funktionen till `netlify/edge-functions/link-preview.js`, som inte versionshanteras
- `public/images/link-preview.jpg` (1200 x 630, 54 kB) och dess källa `assets/design/link-preview.html`

**Ändrade**

- `.github/workflows/ci.yml`: fyller i lagringens id före publicering och kontrollerar förhandsvisningen efteråt
- `netlify.toml`: bildtjänsten tar bara emot bilder från Torgnys lagring
- `package.json`, `tsconfig.node.json`, `.gitignore`, `README.md`
- `src/hooks/useDocumentMeta.ts`, `src/pages/ArticlePage.tsx`, `src/pages/HomePage.tsx`, och ett nytt test vardera i `useDocumentMeta.test.tsx` och `ArticlePage.test.tsx`

## Val under bygget

- `og:title` saknar " – Torgny", eftersom namnet står i `og:site_name`. På sektionssidorna sätter webbappen fortfarande "EU – Torgny" när JavaScript har körts.
- Beskrivningen kortas mellan två ord, så att inget tecken delas. Det gäller även artikelsidan i webbläsaren.
- Funktionen svarar bara på GET.
- Loggen visar bara typen av fel, eftersom ett felmeddelande kan citera artikeln.

## Tester

| Kontroll | I projektmappen på den här datorn | I en kopia på en skiftlägeskänslig disk |
|---|---|---|
| Det här arbetets testfiler | 69 av 69 godkända | ingår i raden nedan |
| Alla enhetstester | 684 av 696 godkända | 696 av 696 godkända |
| Radtäckning (gräns 80 %) | inte mätt | 96,51 % |
| Lint | godkänd | godkänd |
| Typkontroll och bygge | faller | godkända |
| Cypress | inte körd | 101 av 102 godkända |

- De 12 testerna, typkontrollen och bygget faller för att `src/editorial/AnalysisText.tsx` och `src/editorial/analysisText.ts` bara skiljer sig i stor och liten bokstav. Filerna kom med commit `1c0472e`, före det här arbetet. Samma 12 tester föll före ändringarna.
- Cypress-testet som faller, "writes, formats, adds an image, previews and publishes by keyboard alone" i `editor.cy.ts`, faller likadant utan ändringarna.
- Funktionen provades med `netlify-cli@26.2.0 dev --offline` mot projektets ersättare för API:et: startsidan, en sektion, en artikel, en skribent, en okänd artikel, avstängt API, `/redaktion` och bilderna. Allt svarade som kraven säger.

### Inte kört

- Funktionen i produktion, eftersom inget är publicerat.
- Uppladdade bilder från Supabase genom bildtjänsten. Kontrollen i `ci.yml` provar det bara om den nyaste artikeln har en uppladdad bild.
- Databastesterna och Lighthouse: de körs i CI, och databastesterna kräver Docker som inte finns här.
- Hur plattformarna visar länkarna. Det provas för hand efter publicering.

## Avvikelser från planen

- `.gitignore` fick även raden `.netlify`, som Netlifys verktyg lade dit.

## Att känna till

- `[images]` följer med när CLI:t laddar upp konfigurationen, enligt dess källkod. Att Netlify använder inställningen går inte att se förrän efter publicering.
- `dist/` på den här datorn innehåller nu ett bygge med platshållarvärden och ska inte publiceras för hand. Den ignorerade mappen `coverage/` togs bort av en testkörning.
- Ordbildens konturer är ojämna i originalfilen. De är utjämnade i den gemensamma bilden, men syns fortfarande i stor storlek.
