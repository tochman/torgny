# Developer Scan: länkförhandsvisningar (US-0111)

Koden lästes vid commit 76aa0e7. Inget i projektet ändrades och inga tester eller byggen kördes.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `src/app/`, `src/hooks/`, `src/i18n/`, `src/lib/`, `src/main.tsx`
  - `src/pages/` (alla sidor, samt `ArticlePage.test.tsx`)
  - `src/domain/article.ts`, `src/domain/articleBody.ts`
  - `src/resources/` (all kod, men inte alla tester)
  - `supabase/functions/`, `supabase/migrations/`, `supabase/config.jsonc`
  - `.github/workflows/`, `index.html`, `netlify.toml`, `vite.config.ts`, `package.json`
  - `public/`, `scripts/`
  - `cypress/`: testerna för de publika sidorna, testdata och ersättaren för innehålls-API:et
  - `docs/epics/EPIC-01-editorial-publishing.md`, `docs/design/visual-identity.md`
- **Skimmed only**: `src/editorial/` (bildhantering, publiceringskontroll, adresser), `src/components/`, `src/architecture.test.ts`, övriga tester, `supabase/tests/`, `supabase/README.md`, `README.md`, EPIC-07, `docs/FEATURES.md`, `docs/design/interface-design-guidelines.md`, konfiguration för ESLint, Vitest, TypeScript, Cypress och Lighthouse
- **Left out**: `node_modules/`, `dist/`, `coverage/`, AI-DLC:s egna filer, `.env`-filer

### Packages Found

- `torgny` — webbapp (ett paket, ingen monorepo) — TypeScript — publik webbplats och redaktionsverktyg
- `supabase/functions/articles` — edge-funktion — TypeScript på Deno — innehålls-API för läsare
- `supabase/functions/feed` — edge-funktion — TypeScript på Deno — tar emot analyser från andra webbplatser

### Build System

- **Type**: npm, Vite 8 och `tsc -b`, Node 22
- **Config Files**: `package.json`, `vite.config.ts`, `tsconfig*.json`, `netlify.toml`
- **Build Dependencies**: webbplatsen och funktionerna importerar inte varandra i levererad kod. Cypress och ersättningsservern i `scripts/` använder funktionens `articleHandler.ts`.

### APIs Discovered

- HTTP POST — `supabase/functions/articles/index.ts` — 8 `action`-värden: `get`, `list`, `filters`, `home`, `related`, `contributor`, `contributors`, `search_contributors`
- HTTP POST — `supabase/functions/feed/index.ts` — signerad notis eller timvis läsning; berör inte den här berättelsen
- Databasfunktioner — `supabase/migrations/` — 14 `editorial_*`, 6 `feed_*`, 4 för läsning

#### Publika adresser och deras metadata i dag

Allt nedan sätts med JavaScript i `src/hooks/useDocumentMeta.ts:83-111`, efter att sidan har startat i webbläsaren.

| Adress | Titel | Beskrivning | Kanonisk adress | `og:locale` | Egen bild i data |
|---|---|---|---|---|---|
| `/` | `home.title` | `home.description` | saknas | saknas | nej |
| `/articles/:slug` | `{headline} – Torgny` | ingressen, annars brödtexten utan märkning, högst 160 tecken | ja | artikelns språk | `lead_image_url`, valfri |
| `/politik`, `/eu`, `/analys`, `/debatt`, `/ideer`, `/sverige` | `{sektion} – Torgny` | `sectionDescription.*` | ja, utan filter | saknas | nej |
| `/skribenter` | `Skribenter – Torgny` | `contributors.description` | ja | saknas | nej |
| `/skribenter/:slug` | `{namn} – Torgny` | hela `bio`, okortad (verktyget tillåter 5 000 tecken) | ja | profilens språk | `portrait_url`, valfri |
| `/sok` | `Sök – Torgny` | `search.description` | ja, utan sökord | saknas | nej |
| `/om-torgny` | `Om Torgny – Torgny` | `about.description` | ja | saknas | nej |
| Okänd sida, okänd artikel, utkast | `notFound.title` | saknas | saknas | saknas | nej, `noindex` |
| `/redaktion/*` | verktygets namn | saknas | saknas | saknas | nej, `noindex` även som HTTP-huvud |

- `og:title`, `og:description` och `og:url` sätts bara när sidan har värdet. `og:image` (med mått och alt-text), `og:type`, `og:site_name` och alla `twitter:*` saknas helt.
- Ingen titel har ursprungsetikett. Orden finns i `src/i18n/dictionaries.ts:52-55` och `217-220`: Skribent / Contributor, Extern analys / External analysis, Sponsrat / Sponsored, Redaktionellt / Editorial.
- Det första HTML-svaret är alltid `index.html`: titeln "Torgny", en svensk beskrivning, `lang="sv"`, inga Open Graph-taggar.
- Adresserna bär inget språk. Gränssnittets språk finns bara i läsarens webbläsare (`torgny.interfaceLanguage`), så en server kan inte veta det. För artiklar och profiler finns språket i data.
- Den kanoniska adressen byggs av `window.location.origin`. Webbplatsens adress finns annars bara i `monitor.yml:24` (`https://torgny.netlify.app`).

#### Vad API:et ger en artikel

`{"action":"get","slug":"…"}` svarar med alla kolumner i `ARTICLE_COLUMNS` (`articles/index.ts:23-26`) samt `contributor` och `pair`.

| Behövs för förhandsvisningen | Finns i svaret |
|---|---|
| Rubrik, ingress, språk, ursprung | `headline`, `standfirst` (kan vara `null`), `language`, `origin` |
| Bild och alt-text | `lead_image_url`, `lead_image_alt` (kan vara `null`) |
| Publicerad och ändrad | `published_at`, `updated_at` (ändras vid varje radändring) |
| Bildens bredd, höjd och typ | **finns inte**, varken i API:et, tabellen eller redaktionsverktyget |

- Okänd adress, utkast, avpublicerad och schemalagd artikel ger samma 404 (`articleHandler.ts:377-380`). Läsregeln i databasen kräver dessutom att publiceringstiden har passerat.
- Felaktig eller för lång adressdel ger 400. Andra fel ger 500 utan detaljer.
- Bara POST och OPTIONS. Svaret har inga cachehuvuden. CORS tillåter alla ursprung.
- Anropet kräver den publika anon-nyckeln. Funktionens filter och databasens regler är desamma oavsett vem som frågar.
- `contributor` ger namn, presentation, språk och porträtt. Texterna för startsidan, sektionerna, sökningen och Om-sidan finns inte i API:et, bara i `dictionaries.ts`.

#### Bilder

| Källa | Format och storlek | Adress |
|---|---|---|
| Exempelbilder i `public/images/sample/` | Alla WebP. Foton 818–1200 px breda, flera stående (818x1200, 833x1200, 900x1200). Porträtt 480x480, 266x378 och 186x378. | Relativ, `/images/sample/…` |
| Uppladdade i verktyget | JPEG, PNG eller WebP in, högst 10 MB. Ut: WebP, eller JPEG när webbläsaren inte kan skapa WebP (Safari). Längsta sidan högst 1600 px, små bilder förstoras aldrig. | Full adress hos Supabase Storage, ett år i cache |
| Inskrivna direkt i databasen | Vad som helst, på vilken `https`-adress som helst | Full eller relativ |

- Det finns ingen gräns för minsta bildstorlek.
- Hinken `images` tar bara emot JPEG och WebP, högst 5 MB (`20261216090000_editor_tool.sql:1148-1154`). Bildomvandling är avstängd i den lokala konfigurationen och beskrivs där som en Pro-funktion.
- Torgnys bildstil ritas i läsarens webbläsare (`TreatedImage.tsx`). Bildfilen själv är ett vanligt foto, vilket stämmer med beslutet "bilden som den är".
- Den gemensamma bilden finns inte. I `public/` finns bara ordbilden som SVG (vit text, transparent bakgrund) och exempelbilderna. Inget verktyg för att skapa bilder finns bland beroendena.

### Frameworks & Libraries

- React — 19.3.1 — gränssnitt
- react-router-dom — 7.18.7 — adresser med `BrowserRouter`, ingen serverrendering
- Vite — 8.4.3 — bygge
- `@supabase/functions-js` — 2.120.0 — anrop från publika sidor
- netlify-cli — 26.2.0, låst i `ci.yml:210` — publicering

### Test Coverage

- **Test Directories**: `src/**/*.test.ts(x)`, `supabase/functions/_shared/*.test.ts`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest, Testing Library, Cypress, pgTAP, Lighthouse CI
- **Coverage Config**: finns; minst 80 % av raderna, räknat bara på `src/`
- Dagens metadata kontrolleras i `useDocumentMeta.test.tsx`, `ArticlePage.test.tsx:65-109`, testerna för skribent-, Om-, sektions- och söksidan samt `article.cy.ts:32-35,98-103`. De förväntar sig exakt `{rubrik} – Torgny`.
- Cypress och Lighthouse kör mot `vite preview`, som inte läser `netlify.toml`. De ser därför aldrig ett svar som skapas på en server hos Netlify.

### Code Quality Indicators

- **Linting**: ESLint i `eslint.config.js`, körs i CI. Prettier kontrolleras inte i CI.
- **CI/CD**: `.github/workflows/ci.yml` (fyra kontroller, sedan publicering från `main`) och `monitor.yml` (var 15:e minut)
- **Documentation**: bra README-filer och kommentarer som förklarar varför

### Technical Debt Signals

- Alla adresser svarar 200 med samma HTML, även okända (`netlify.toml:13-16`).
- Webbplatsen tar emot bildadresser som börjar med `//`, alltså en annan webbplats (`src/domain/article.ts:228`). Verktyget gör det inte.
- `describe` kapar texten mitt i ord och räknar UTF-16-enheter (`ArticlePage.tsx:14-18`). Den exporteras inte.
- Det finns ingen hjälpfunktion som gör text säker att skriva in i HTML. React har skött det hittills.

## Handoff Summary

- **Intent-relevant finding**: Metadata finns bara efter att JavaScript har körts (`useDocumentMeta.ts:87-102`), och Netlify skickar samma `index.html` för varje adress (`netlify.toml:13-16`). Kriteriet att uppgifterna ska finnas i det första HTML-svaret kräver därför något som svarar på servern eller skapas vid bygget. Innehåll som publiceras från verktyget startar inget bygge, så sidor som bara skapas vid bygget visar inte nya eller ändrade artiklar.
- **Risks / follow-up**:
  - **Publicering av serverkod.** `ci.yml:210` kör `netlify deploy --prod --dir=dist --no-build --json`. I dag finns ingen mapp `netlify/` och inga funktioner. Enligt källkoden för netlify-cli 26.2.0 paketeras edge-funktioner även med `--no-build` när deras mapp finns. Det är läst, inte provat, och det finns rapporter om äldre versioner där det inte fungerade. Pull requests publiceras inte och ingen testmiljö finns, så första riktiga provet sker i produktion om inget annat ordnas.
  - **Hemligheter.** `VITE_SUPABASE_URL` och `VITE_SUPABASE_ANON_KEY` ges bara till bygget. Inget i repot ger Netlify variabler när sidan körs. Båda är publika värden.
  - **Adresser som måste fortsätta svara.** Kontrollen efter publicering (`ci.yml:222-225`) och övervakningen (`monitor.yml:62-64`) kräver status 200 och `id="root"` även på okända artiklar, som `/articles/monitor-check`.
  - **Bildformat.** Nästan alla bilder är WebP. Enligt andrahandskällor visar de åtta plattformarna i dag WebP, men äldre rapporter säger att LinkedIn inte gjorde det, och ingen officiell sammanställning hittades. Det måste provas.
  - **Saknade uppgifter.** Bildens mått och typ finns ingenstans. Kriteriet om angivna mått kräver att de tas fram på något sätt. För den gemensamma bilden är de kända i förväg.
  - **Alt-text** krävs av verktyget men kan saknas på rader som skrivits in direkt.
  - **Språk.** För startsidan, sektionerna, sökningen och Om-sidan kan servern inte se läsarens val. Standardspråket är svenska.
  - **Två ställen att hålla lika.** Titlar, etiketter och beskrivningar finns i `src/`, som serverkod i dag inte importerar. `src/i18n/dictionaries.ts` och `src/domain/articleBody.ts` går att använda utan React, men `translate` ligger i `src/i18n/language.ts`, som importerar React.
  - **Exempelinnehåll.** Av de åtta publicerade exempelartiklarna är fem av skribenter och tre redaktionella. Ingen är sponsrad eller en extern analys, så de etiketterna kan bara kontrolleras med testdata (`cypress/fixtures/site.ts:225-254`).
  - **Inte kontrollerat.** Livemiljöns inställningar hos Netlify och Supabase, hur plattformarna faktiskt hämtar sidorna och vilken domän som ska gälla framöver.
