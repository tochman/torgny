# Kodgenomgång inför US-0106

Fokuserad genomgång för "Save an article", vid commit `96caeb9fbc12f0861244574f5c8edc145f414be6`. Bara läsning: inga tester, byggen eller databasfrågor har körts, och det riktiga Supabase-projektet har inte öppnats. `M/` betyder `supabase/migrations/`. Det som bygger på hur Supabase fungerar och inte syns i koden är märkt "plattformskunskap".

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**: de 55 filerna under `analyzed.paths` i `scope-draft-torgny.md`. De viktigaste:
  - klienter och session: `src/resources/supabaseClient.ts`, `src/resources/editorialClient.ts`, `src/resources/articleResource.ts`, `src/resources/useArticle.ts`, `src/editorial/session.tsx`, `src/editorial/SignInForm.tsx`, `src/architecture.test.ts`
  - skal och sidor: `src/app/`, `src/components/ArticleView.tsx`, `src/components/ArticleCard.tsx`, `src/pages/ArticlePage.tsx`, `src/pages/ContributorsPage.tsx`
  - backend: `supabase/config.jsonc`, `supabase/functions/articles/index.ts`, `supabase/functions/_shared/articleHandler.ts`, `M/20261214130000`, `M/20261223090000`, `M/20261226090000`, `M/20261227090000`, `M/20261229090000`
- **Skimmed only**: `M/20261216090000_editor_tool.sql`, `src/resources/editorialResource.ts`, `src/i18n/dictionaries.ts`, `supabase/README.md`, `supabase/tests/editor_tool.test.sql`, `cypress/support/editorialStub.ts`, `.github/workflows/ci.yml`, `netlify.toml`, `docs/epics/` (EPIC-01, 04, 06, 08 och 10), `docs/epics/OPEN-QUESTIONS.md`. Alla `grant` och `create policy` i samtliga migrationer har sökts fram.
- **Left out**: `node_modules/`, `dist/`, `coverage/`, `.claude/`, `.thadeus/`, `aidlc/` (utom kodöversikten)

### Packages Found

- `torgny`, applikation, TypeScript: webbplats, redaktionsverktyg, fyra Supabase-funktioner och en Netlify-funktion. Inga delpaket.

### Build System

- **Type**: npm och Vite, Supabase CLI
- **Config Files**: `package.json`, `vite.config.ts`, `vite.edge.config.ts`, `supabase/config.jsonc`, `netlify.toml`, `.github/workflows/ci.yml`
- **Build Dependencies**: inga mellan paket

### APIs Discovered

- REST, `supabase/functions/articles`: åtta åtgärder, bara läsning. Ingen tar en lista med id:n, och funktionen ser inte vem som anropar.
- Databasfunktioner, `public.editorial_*`: 33, för redaktörer. Läsarfunktioner: `article_translations`, `language_versions`, `articles_for_reader`, `article_corrections`, `article_dates` och sökfunktionerna.
- Supabase Auth används bara av verktyget.

### Frameworks & Libraries

- React 19.3, react-router-dom 7.18, Vite 8.4, Tailwind 4.3
- `@supabase/functions-js` 2.120 på publika sidor, `@supabase/supabase-js` 2.120 bara i verktyget
- Vitest 5.1, Cypress 15.21, pgTAP

### Test Coverage

- **Test Directories**: bredvid koden i `src/` och `supabase/functions/_shared/`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest, Testing Library, Cypress med axe, pgTAP
- **Coverage Config**: finns, minst 80 % av raderna i `src/`
- **Att återanvända**: `renderWithProviders` och `factories.ts`; `cy.stubArticlesApi({ site })` som kör den riktiga hanteraren; i pgTAP `pg_temp.become` och den inloggade `nobody` som inte är redaktör (`supabase/tests/editor_tool.test.sql:44-54`). Databastester körs bara i CI på en pull request.
- **Tester som faller när läsarkonton införs**: `App.test.tsx:78` ("konto" får inte finnas på startsidan), `architecture.test.ts:97` (bara `editorialClient.ts` får använda hela Supabase-klienten), `editorTool.integration.test.ts:113` (registrering ska nekas). Sparas något på enheten faller `language.test.tsx:65`. Om sidan Om Torgny nämner konton faller `AboutPage.test.tsx` och `about.cy.ts`.

### Code Quality Indicators

- **Linting**: ESLint i `eslint.config.js`, som också håller Supabase-importer i `src/resources/`
- **CI/CD**: `.github/workflows/ci.yml` och `monitor.yml`. Varje push till `main` går ut i produktion.
- **Documentation**: utförlig, `supabase/README.md` beskriver redaktörskonton steg för steg

### Technical Debt Signals

- Driftsättningen stoppas om registreringen är öppen (`ci.yml:147-162`).
- Inställningarna för inloggning i produktion görs för hand. `config.jsonc` gäller bara lokalt (`supabase/README.md:199`).
- Alla fel utom 404 blir "nätverksfel" på publika sidor (`articleResource.ts:82-86`), också ett nekat anrop.
- Migrationernas datum ligger före kalendern. Nästa namn måste sorteras efter `20261229090000`.

## Handoff Summary

- **Intent-relevant finding**: US-0106 förutsätter läsarkonton, och de finns inte. Bara redaktörer har konton, registreringen är stängd och en läsare kan inte lagra något. Berättelsen vilar därför på det som saknas i US-0401.

### 1. Konton

Det som finns:

- Inloggning med e-post och lösenord vid `/redaktion` (`editorialResource.ts:161`). Sessionen ligger i localStorage som `torgny.editorial`, och länkar från bekräftelse- eller återställningsmejl plockas inte upp (`editorialClient.ts:30`).
- En redaktör är en rad i `editorial.editors`. Det finns ingen tabell för läsare, profiler eller inställningar.
- Ett konto som inte är redaktör kan finnas. Det får "ingen åtkomst" i verktyget (`session.tsx:46`).

Det som saknas av US-0401 innan en läsare kan ha ett konto:

| Del | Läge |
|---|---|
| Registrering som förklarar vad som behövs och varför | Finns inte, och driftsättningen stoppas om den öppnas |
| Bekräftelse av adressen, med väg vidare när länken har gått ut, utan att röja andras konton | Finns inte. Avstängd lokalt (`enable_confirmations: false`). Läget i produktion är okänt. |
| Återställning utan administratör | Finns inte. En administratör byter lösenord för hand. |
| E-postutskick | Ingen avsändare inställd i koden; lokalt högst två mejl i timmen |
| Adresser som mejlens länkar får leda till | Lokalt bara `127.0.0.1:3000`. Produktion okänd. |
| Inloggning och utloggning för läsare | Bara verktygets, vars delar publika sidor inte får använda (`architecture.test.ts:58-73`) |
| Information om vilka uppgifter som sparas | Finns inte. EPIC-04 säger att det ska vara avgjort innan någon utanför grundarna får ett konto. |

US-0402 (inställningar), US-0406 (avsluta konto, då även läslistan), US-0407 (integritetsval) och US-0408 (sessioner) är planerade och inte påbörjade.

### 2. Säkerhet om läsare kan logga in

- Ingen regel, rättighet eller funktion hos Torgny litar på `authenticated` i sig. Alla `editorial_*` nekar utom `editorial_me`, som svarar tomt. Bildlagringens tre regler kräver redaktör eller administratör, och `write-draft` och `commons-images` svarar 403. `editor_tool.test.sql:104-108` prövar funktionerna som en inloggad utomstående.
- **Risken är redaktörernas konton.** `editorial.add_editor` hittar personen på e-postadressen och nekar bara obekräftade adresser (`M/20261216090000_editor_tool.sql:142-168`). Med öppen registrering utan krav på bekräftelse kan en främling registrera en redaktörs adress först. När administratören sedan lägger till redaktören får främlingens konto rättigheterna. Det enda som då varnar är att svaret visar när kontot skapades.
- Anvisningen för nya redaktörer säger att ett konto som redan finns ska raderas (`supabase/README.md:182`). En läsare som blir redaktör skulle då förlora sitt konto och sin läslista.
- **Fulcrum delar databas och inloggning** (`ci.yml:169-172`). Läsare blir inloggade användare även där, och registreringen öppnas för båda (plattformskunskap). Vad Fulcrums regler tillåter syns inte här.
- En ny tabell i `public` är öppen för `anon` och `authenticated` tills migrationen säger annat (`config.jsonc:24-28`). Inget test upptäcker en tabell utan radskydd utanför `editorial`.

### 3. Vad en sparad artikel kan peka på

- Det finns inget id som är gemensamt för språkversionerna. Egna artiklar paras i `editorial.article_translations`, externa analyser genom ett delat id i `provenance`.
- En redaktör kan när som helst skapa, ändra eller ta bort en koppling. Två sparade artiklar kan bli en, och en kan bli två.
- Läsarens språk ligger bara på enheten (`torgny.interfaceLanguage`) och skickas med varje anrop. `inReaderLanguage` (`articleHandler.ts:566`) väljer version för en enskild artikel, och `articles/index.ts:185` hämtar kort efter id. Det är de närmaste förebilderna.

### 4. När artikeln försvinner

| Händelse | Raden i `public.articles` | Vad ett sparat id ger |
|---|---|---|
| Avpublicerad eller arkiverad | Kvar som utkast | Inget. Går inte att skilja från ett okänt id. |
| Publicerad igen | Samma id och adress | Syns igen |
| Raderad för gott | Borta, liksom kopplingen till andra språket | Inget. Rubriken finns bara i privata tabeller. |

- En vanlig främmande nyckel till `public.articles` skulle stoppa `editorial_delete` (`M/20261223090000_article_archive.sql:482-485`). Med `on delete cascade` försvinner den sparade artikeln utan förklaring, vilket strider mot US-0106.
- Är den sparade versionen avpublicerad men den andra språkversionen publik, leder varken `article_translations` eller `language_versions` dit. Båda utgår från artiklar som är publika.
- EPIC-06 (US-0612, rad 213-215) kräver att arkivering och radering hanterar sparade artiklar utan trasiga länkar. Kriteriet är inte uppfyllt.
- Beslutet 2026-12-18 säger att en arkiverad artikels adress inte ska röja att artikeln har funnits. US-0106 vill att läget förklaras för den som har sparat den.

### 5. Lagring på enheten och integritet

- Språkvalet är det enda webbplatsen sparar hos läsaren (`language.ts:7-10`). Verktyget sparar också session och hopfällda delar. Inga kakor, ingen statistik, ingen samtyckesruta.
- Integritetspolicy, villkor, lista över det som lagras och register över personuppgifter är bara planerade (US-1001, US-1002, US-1003, US-1006). En läslista kopplad till en person visar vad hen läser om politik.

### 6. Var det passar i gränssnittet

Platser och förebilder står i `code-structure.md`, "Where something for a signed-in reader would touch the code". Kort:

- En knapp på artikelsidan hör hemma i `ArticlePage`, inte i `ArticleView`, som verktyget också använder.
- Ett kort är i sin helhet en länk (`ArticleCard.tsx:36-70`). En knapp måste stå bredvid.
- Sidhuvudet är trångt: `shell.cy.ts` prövar att allt ryms från 305 px på båda språken.
- `noindex` och `no-referrer` sätts bara för `/redaktion` i `netlify.toml`.

- **Risks / follow-up**:
  - Behåll skyddet för redaktörernas konton när kontrollen av stängd registrering ändras.
  - Kontrollera i Supabase innan registreringen öppnas: krav på bekräftad e-post, avsändare, tillåtna länkadresser och Fulcrums regler.
  - Något med en artikels id måste antingen kaskadera, rensas i `editorial_delete` eller vara tänkt att överleva artikeln.

### Öppna frågor till produktägaren

1. Ska läsarkonton byggas nu som en del av US-0106, eller ska US-0401 göras klar först? Eller räcker en lista på enheten till att börja med? Den uppfyller inte kriteriet att listan nås från kontot.
2. Hur loggar läsare in: lösenord, länk eller kod i mejl, eller en annan tjänst? Vilken bekräftelse krävs?
3. Vilken tjänst och adress skickar mejlen?
4. Vad får läsaren veta om sina uppgifter innan kontot skapas, och vem ansvarar för texten?
5. Får Torgny och Fulcrum ha gemensamma användare?
6. Vad visas för en artikel som inte längre finns: rubriken, eller bara att den inte är tillgänglig? Ska avpublicerad och raderad skiljas åt?
7. Vad händer i listan när två sparade artiklar kopplas ihop, eller när en koppling tas bort?
8. Är läslistan gratis för alla med konto? EPIC-08 (rad 104) nämner den som möjlig medlemsförmån.
9. Ska en läsare kunna radera kontot och listan själv från början (US-0406)?
10. Ska redaktörer kunna ha en läslista med samma konto?
