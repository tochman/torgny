# Code generation plan: länkförhandsvisningar

## Summary

- Builds: en funktion hos Netlify som skriver in titel, beskrivning och bild i sidans första svar, och en gemensam Torgny-bild
- Touches: ny mapp `src/preview/`, bygget, `netlify.toml`, `ci.yml`, `useDocumentMeta`, artikelsidan och startsidan
- Tests: ungefär 15 enhetstester, de befintliga testerna och nya kontroller efter publicering

## Design choices

| Val | Varför |
|---|---|
| En Netlify Edge Function framför de publika sidorna | Bara kod som körs när länken hämtas kan visa nya artiklar utan nytt bygge. Att skapa sidor vid bygget valdes bort av det skälet. |
| Alla besökare får samma svar, inte bara kända plattformar | En lista över plattformars robotar blir snabbt fel. Priset är att en artikel- eller skribentsida som öppnas direkt väntar på API:et, högst 1,5 sekunder. Andra sidor gör inget anrop, och klick inne på sajten påverkas inte. |
| Svaret cachas inte | En avpublicerad artikel slutar synas direkt (FR5.1). En cache kan läggas till om trafiken kräver det. |
| Koden ligger i `src/preview/` och byggs med Vite till en fil i `netlify/edge-functions/` | Texter, etiketter och artikelkontroller återanvänds från `src/` i stället för att skrivas två gånger. Den publika adressen och anon-nyckeln kommer med från bygget, så inget behöver ställas in hos Netlify. Inga nya paket. |
| Netlifys bildtjänst gör JPEG i 1200 x 630 | Den ingår i plattformen. Inget bildbibliotek behövs. |
| `onError: "bypass"` och egen felhantering | Om funktionen går sönder får läsaren sidan som i dag. |

### How some cases behave

- **Titel**: `og:title` är etikett och rubrik, till exempel "Sponsrat: Rubriken". `<title>` har dessutom " – Torgny" sist. Avsändaren står i `og:site_name`.
- **Samma etikett i webbläsaren**: några tjänster kan köra JavaScript. Artikelsidan sätter därför samma `og:title`. Titeln på webbläsarfliken ändras inte.
- **Byte av sida**: taggarna från servern märks med `data-preview` och tas bort när läsaren lämnar den första sidan. Annars skulle den förra artikelns adress finnas kvar, och webbläsarens delningsknapp dela fel länk. Startsidan får en kanonisk adress av samma skäl.
- **Bilder från andra platser** än Torgnys sajt och Torgnys bildlagring, även adresser som börjar med `//`, ersätts av den gemensamma bilden (NFR2).
- **Säkerhetshuvuden**: enligt Netlifys dokumentation gäller reglerna i `netlify.toml` inte säkert svar från en funktion. Funktionen sätter därför själv `X-Frame-Options` och `Content-Security-Policy` med samma värden.
- **Okänd adress, utkast eller fel**: allmän titel, beskrivning och bild, utan kanonisk adress.

## Steps

### Start

- [x] Step 1: Kör testerna i `unit-test-instructions.md` ("före ändringarna") och hela enhetstestsviten som utgångsläge.

### Förhandsvisningens innehåll

- [x] Step 2: Skapa `src/preview/linkPreview.ts` utan React och utan Supabase-import. [FR1, FR2, FR3, FR4.1, FR5, NFR1, NFR2, NFR5; US-0111]
  - Välj sida från adressen: `/`, sektionerna och `/sverige`, `/skribenter`, `/skribenter/:slug`, `/sok`, `/om-torgny` och `/articles/:slug`. Stora och små bokstäver och avslutande snedstreck hanteras som i webbappen.
  - Hämta artikel eller skribent med ett vanligt `fetch` till funktionen `articles`, med den publika nyckeln och en tidsgräns på 1,5 sekunder för hela svaret. Kontrollera svaret med `toArticle` och `toContributor`.
  - Bygg titel med etikett från `DICTIONARIES`, beskrivning på högst 160 tecken, bildadress genom `/.netlify/images`, mått, alt-text, språk, typ och kanonisk adress. Beskrivningen får inte delas mitt i ett tecken som en emoji.
  - Skriv in taggarna i HTML: Open Graph, `twitter:card`, `<title>`, `description` och `canonical`. Ersätt de som redan finns. Gör all text säker för HTML.
  - Logga orsaken när en hämtning misslyckas, aldrig innehåll eller nyckel. 404 är inget fel och loggas inte.
- [x] Step 3: Skapa `src/preview/edge.ts`, själva funktionen: hämta sidan med `context.next()`, ändra bara GET-svar som är HTML med status 200, behåll svarets huvuden men ta bort `content-length` och `etag`, och sätt säkerhetshuvudena. Skicka sidan oförändrad vid varje oväntat fel. Inställningarna i filen undantar `/redaktion`, `/assets/`, `/images/` och `/.netlify/`. [FR1.1, FR5.3, NFR2, NFR3]
- [x] Step 4: Skriv och kör `src/preview/linkPreview.test.ts` och `src/preview/edge.test.ts`.

### Webbappen

- [x] Step 5: Låt `src/pages/ArticlePage.tsx` använda beskrivningen och titeln från `linkPreview.ts`. Lägg till valfri `ogTitle` i `src/hooks/useDocumentMeta.ts` och ta bort `data-preview`-taggar när en sida lämnas. Ge startsidan en kanonisk adress. [FR2.2, NFR3]
- [x] Step 6: Lägg till tester i `useDocumentMeta.test.tsx` och `ArticlePage.test.tsx`, och kör dem.

### Bilden

- [x] Step 7: Skapa den gemensamma bilden `public/images/link-preview.jpg`, 1200 x 630 och högst 300 kB. Källan är `assets/design/link-preview.html`, som ritas med Chrome på den här datorn. Vit ordbild på mörk bakgrund och sparsam signalorange. Ordbilden hålls i mitten så att den syns även när en plattform beskär till en kvadrat. Produktägaren ser bilden vid godkännandet. [FR4.2]

### Bygge och publicering

- [x] Step 8: Skapa `vite.edge.config.ts` och låt `npm run build` även bygga `netlify/edge-functions/link-preview.js`. Lägg filen till `.gitignore` och konfigurationen till `tsconfig.node.json`. Kontrollera att den byggda filen inte importerar något och går att läsa in. [FR1.1]
- [x] Step 9: Lägg till `[images]` i `netlify.toml`, så att bildtjänsten bara tar emot bilder från Torgnys egen lagring. Projektets id fylls i av `ci.yml` före publiceringen, eftersom det inte står i koden. [FR4.1, NFR2]
- [x] Step 10: Utöka kontrollen efter publicering i `ci.yml`: startsidans titel, bild och adress finns i det första svaret, den gemensamma bilden och den nyaste artikelns bild går att hämta som JPEG, artikelns rubrik finns i svaret, och startsidan har kvar säkerhetshuvudet. [NFR3, NFR4]
- [x] Step 11: Prova funktionen lokalt med `npx --yes netlify-cli@26.2.0 dev --offline` om det går utan inloggning. Går det inte, läs in den byggda filen i Node och kör den mot ett påhittat svar. Notera vilket som gjordes.

### Avslut

- [x] Step 12: Kör hela enhetstestsviten, typkontroll, lint och bygge.
- [x] Step 13: Beskriv förhandsvisningen kort i `README.md`: var koden finns, hur den byggs och hur en publicering backas. Bocka inte av kriteriet om plattformarna i US-0111, eftersom det provas för hand efter publicering.

## Files that were here before this work

`README.md`, `.gitignore`, `netlify.toml`, `package.json`, `tsconfig.node.json`, `.github/workflows/ci.yml`, `src/hooks/useDocumentMeta.ts`, `src/pages/ArticlePage.tsx`, `src/pages/HomePage.tsx` och deras tester. De ändras bara så mycket som stegen ovan kräver.

## Which step does what

| Krav | Steg |
|---|---|
| FR1.1 – FR1.3 | 2, 3, 8 |
| FR2.1 – FR2.4 | 2, 5 |
| FR3.1, FR3.2 | 2 |
| FR4.1 | 2, 9 |
| FR4.2 | 7 |
| FR5.1 – FR5.3 | 2, 3 |
| NFR1, NFR5 | 2 |
| NFR2 | 2, 3, 9 |
| NFR3 | 3, 5, 10 |
| NFR4 | 10 |

Allt hör till US-0111.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
