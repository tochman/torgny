# Kodgenomgång inför US-0108

Fokuserad genomgång för "See article update and correction information", vid commit `54dc30a5902e830c6656b77e3edffe79f35406ee`. Bara läsning: inga tester, byggen eller databasfrågor har körts. Radnummer gäller den commiten. `M/` betyder `supabase/migrations/`.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `src/domain/article.ts`
  - `src/components/ArticleView.tsx`
  - `src/components/ArticleMeta.tsx`
  - `src/components/ArticleSources.tsx`
  - `src/components/ReportError.tsx`
  - `src/components/ArticleCard.tsx`
  - `src/components/home/NewsCard.tsx`
  - `src/pages/ArticlePage.tsx`
  - `src/resources/articleResource.ts`
  - `src/i18n/language.ts`
  - `src/hooks/useDocumentMeta.ts`
  - `src/preview/linkPreview.ts`
  - `src/editorial/ArticleEditPage.tsx`
  - `src/editorial/PublishPanel.tsx`
  - `src/editorial/CorrectionsSection.tsx`
  - `src/editorial/correctionsModel.ts`
  - `src/editorial/ArticlePreview.tsx`
  - `src/editorial/versions.ts`
  - `src/editorial/stockholmTime.ts`
  - `src/editorial/model.ts`
  - `src/test/factories.ts`
  - `src/test/editorialFactories.ts`
  - `supabase/functions/articles/index.ts`
  - `supabase/functions/_shared/articleHandler.ts`
  - `supabase/README.md`
  - `supabase/migrations/20261214130000_create_articles.sql`
  - `supabase/migrations/20261220090000_analysis_languages.sql`
  - `supabase/migrations/20261221090000_drafts_as_analysis.sql`
  - `supabase/migrations/20261225090000_article_versions.sql`
  - `supabase/migrations/20261226090000_article_translations.sql`
  - `supabase/migrations/20261228090000_article_corrections.sql`
  - `supabase/tests/article_versions.test.sql`
  - `supabase/tests/article_corrections.test.sql`
  - `cypress/support/editorialStub.ts`
  - `cypress/support/inMemoryRepository.ts`
- **Skimmed only** (de berörda delarna lästa, inte hela filen):
  - `supabase/migrations/20261215090000_content_model.sql`
  - `supabase/migrations/20261216090000_editor_tool.sql`
  - `supabase/migrations/20261218090000_analysis_review.sql`
  - `supabase/migrations/20261219090000_perspective_drafts.sql`
  - `supabase/migrations/20261223090000_article_archive.sql`
  - `supabase/migrations/20261224090000_commons_images.sql`
  - `supabase/migrations/20261227090000_reader_language.sql`
  - `supabase/seed.sql`
  - `supabase/tests/editor_tool.test.sql`
  - `supabase/tests/analysis_languages.test.sql`
  - `supabase/tests/analysis_review.test.sql`
  - `supabase/tests/article_archive.test.sql`
  - `supabase/tests/editorTool.integration.test.ts`
  - `supabase/functions/_shared/articleHandler.test.ts`
  - `src/i18n/dictionaries.ts`
  - `src/i18n/language.test.tsx`
  - `src/editorial/texts.ts`
  - `src/editorial/VersionsDialog.tsx`
  - `src/editorial/PublishPanel.test.tsx`
  - `src/editorial/ArticlePreview.test.tsx`
  - `src/editorial/CorrectionsSection.test.tsx`
  - `src/components/ArticleView.test.tsx`
  - `src/domain/article.test.ts`
  - `src/resources/editorialResource.ts`
  - `src/resources/editorialResource.test.ts`
  - `cypress/fixtures/site.ts`
  - `cypress/e2e/article.cy.ts`
  - `cypress/e2e/editor.cy.ts`
  - `docs/FEATURES.md`
  - `docs/epics/EPIC-01-editorial-publishing.md`
  - `docs/epics/EPIC-06-editorial-operations-and-moderation.md`
  - `.github/workflows/ci.yml`
  - `package.json`
- **Left out**:
  - `node_modules/`, `dist/`, `coverage/`
  - `netlify/edge-functions/link-preview.js` (byggd fil, ignorerad i `.gitignore:35`)
  - `.claude/`, `.thadeus/` och `aidlc/` utanför uppdragets filer

### Packages Found

- `torgny` — webbapp — TypeScript — läsarsajten och redaktionsverktyget
- `supabase/functions/articles` — edge-funktion — TypeScript (Deno) — innehållet för läsarna
- `supabase/migrations` — databasschema — SQL — publicering, versioner, rättelser

### Build System

- **Type**: npm med Vite och `tsc -b`
- **Config Files**: `package.json`, `vite.config.ts`, `vite.edge.config.ts`
- **Build Dependencies**: `src/` och `supabase/functions/` importerar inte varandra här. Kontraktet är funktionens JSON.

### APIs Discovered

#### Hur datumen lagras och sätts

- `public.articles` har `published_at`, `created_at` och `updated_at` (`M/20261214130000_create_articles.sql:21-23`). En trigger sätter `updated_at = now()` vid varje ändring av raden, oavsett vad som ändrades (`:36-50`).
- `editorial.articles.first_published_at` finns bara i det stängda schemat. Läsarna når den inte.
- `editorial.article_events` får en rad per händelse med `at`, `actor`, `publish_at` och för publiceringar en kopia av texten (`M/20261216090000_editor_tool.sql:79-92`). Listan över händelser är stängd. Det finns inget fält för skäl eller för om ändringen var liten eller saklig.

| Händelse | `published_at` | `updated_at` | Rad i `article_events` |
|---|---|---|---|
| Första publiceringen | nu | samma tid | `published` |
| Schemalagd | vald tid | när den schemalades, alltså före `published_at` | `scheduled` |
| Ny tid för schemalagd | ny tid | nu | `scheduled` med en kopia till |
| Uppdatering av schemalagd | oförändrad | nu | `scheduled` |
| **Publicera ändringar på en publik artikel** | **oförändrad** | nu | **`changes_published`** |
| Avpublicera, arkivera | `null` | nu | `unpublished` eller `unscheduled`, utan kopia |
| Återställa ur arkivet | orört (`null`) | orört | ingen; en rad i `article_removals` |
| Publicera igen | **nu, inte det ursprungliga** | nu | `published` |
| Lägga tillbaka en äldre version | som "Publicera ändringar" | nu | `changes_published` |
| Spara, ta bort ändringar | orört | orört | ingen, respektive `changes_discarded` |

Belägg: `editorial_publish` i `M/20261219090000_perspective_drafts.sql:1075-1100`, `release` i `M/20261224090000_commons_images.sql:252-289`, avpublicering i `M/20261216090000_editor_tool.sql:909-912`, arkiv i `M/20261223090000_article_archive.sql:358-363` och `:396-398`. Testet "published again it has a new date and the same address" låser omdateringen (`supabase/tests/editor_tool.test.sql`).

- `changes_published` skrivs bara när artikeln var publik (`:1090-1092`). Det är den enda lagrade uppgift som betyder "läsarnas version byttes ut".
- `first_published_at` sätts direkt vid `publish` (`:1099`). För en schemalagd artikel sätts den först nästa gång någon ändrar den i verktyget (`lock_article`, `M/20261216090000_editor_tool.sql:427-431`). Fram till dess är den `null` fast artikeln är publik.
- **Externa analyser** följer samma väg. En nyare version från källan läggs i arbetsversionen av `editorial_prepare_analysis` (`M/20261220090000_analysis_languages.sql:136-215`) och når läsarna med "Publicera ändringar". De kan inte schemaläggas, och en äldre version kan inte läggas tillbaka. Källans egna datum finns i `provenance.analysis` (`published_on`, `changed_on`) och visas i källrutan (`src/components/ArticleSources.tsx:161-162`).

#### Skrivningar som gör `updated_at` missvisande

| Skrivning | Var |
|---|---|
| Migration som fyllde nya kolumner på alla rader | `M/20261215090000_content_model.sql:76` |
| Migration som bytte format på publicerade AI-texter, utan händelse | `M/20261221090000_drafts_as_analysis.sql:81` |
| Ny tid för en schemalagd artikel | `M/20261219090000_perspective_drafts.sql:1076` |
| Avpublicera, arkivera och sedan publicera igen | se tabellen ovan |
| Motparten i ett debattpar raderas (`on delete set null`) | `M/20261215090000_content_model.sql:64` |
| "Publicera de nya källorna": bara källrutan ändras | `src/editorial/PublishPanel.tsx`, `publish.sources` |
| "Publicera ändringar" utan att något skiljer; servern kräver ingen skillnad | `editorial_publish` |
| Manuella ändringar i SQL-editorn | ingen spårning |

- En förebild finns: `M/20261220090000_analysis_languages.sql:116-130` stänger av triggern så att artiklarna "do not count as updated". `supabase/tests/analysis_languages.test.sql:115-145` provar det.
- Följande rör **inte** raden i `public.articles`: rättelser (US-0607), kopplingar mellan språkversioner, vanlig sparning och ändringar av en skribents namn eller presentation. Bilden ändras bara genom publicering.

#### Vad som går att veta om redan publicerade artiklar

- **Tillförlitligt sedan verktyget infördes**: varje `changes_published` har tid, person och kopia. Tiden för senaste ändringen går därför att visa även för äldre artiklar.
- **Går att räkna ut**: om text, bild eller bara källor skiljer mellan två kopior i följd. Se upp med att äldre kopior saknar senare fält (`lead_image_source_url`, `provenance`) och att formatet kan skilja efter migrationen 20261221.
- **Går inte att veta**: ändringar före verktyget. De artiklarna fick en händelse, `imported`, vars `at` är importtiden (`M/20261216090000_editor_tool.sql:537-566`).
- **Bara från och med nu**: om en ändring var liten eller saklig, och om läsarna ska se den. Ingen har fått frågan hittills.

#### Vad funktionen `articles` ger och hur sajten läser det

- `get` ger hela raden, med både `published_at` och `updated_at` (`supabase/functions/articles/index.ts:27-30`), och `corrections` (`_shared/articleHandler.ts:473-511`).
- `list`, `home`, sökning och `related` ger sammanfattningar med `published_at` men utan `updated_at` (`index.ts:32-35`) och utan rättelser.
- Listor sorteras på `published_at` (`index.ts:89, 154, 202`). En ändring flyttar inte artikeln. En ny publicering gör det.
- `toArticle` **kräver** `updated_at` (`src/domain/article.ts:573`), så fältet måste fortsätta skickas. `corrections` får saknas (`:574-575`), vilket är mönstret för ett nytt fält.
- `updatedAt` visas aldrig: `ViewedArticle` utelämnar det (`src/components/ArticleView.tsx:25`).
- Länkförhandsvisningen (`src/preview/linkPreview.ts`) och `src/hooks/useDocumentMeta.ts` skriver inga datum. Det finns varken `article:published_time`, `article:modified_time`, JSON-LD, sitemap eller RSS.
- Redaktionens data når läsarna på två sätt: genom en publik funktion som själv kontrollerar att artikeln är publik (`article_corrections`, `article_translations`; gäller genast), eller genom en kolumn i `public.articles` som `release` fyller (`provenance`; gäller vid publicering).

#### Var läsaren ser datum

- Artikelsidan: publiceringsdatumet utan etikett (`ArticleView.tsx:231-239`), sedan länken "Rättad {datum}" (`:240-248`) till rättelserna under texten (`:378-422`). Där står datum, vad som ändrades och varför, den nyaste först.
- Kort: `ArticleMeta.tsx:33` visar datumet, och `home/NewsCard.tsx` visar bara klockslaget.
- `formatDate` (`src/i18n/language.ts:37-48`) har stilarna `long`, `short` och `time`, på svenska eller brittisk engelska, alltid i svensk tid. Ingen stil har både datum och tid. En ändring samma dag som publiceringen får därför samma datum som den.

#### Vad redaktören ser

- "Publicera ändringar" publicerar direkt, utan fråga och utan val (`src/editorial/PublishPanel.tsx:256`). Knappen heter "Publicera de nya källorna" när bara källorna skiljer. Inget där nämner rättelser.
- Rättelser skrivs i en egen sektion (`ArticleEditPage.tsx:839`). Den kräver att artikeln är publicerad, varnar om ändringar som inte är publicerade (`CorrectionsSection.tsx:462`) och om den andra språkversionen (`:470`). Rättelsen syns genast och publicerar inte texten.
- En rättad text och dess rättelse är alltså **två skilda steg**: de får var sin tid och kan göras i valfri ordning, eller bara det ena.
- Riktlinjen i verktyget lyder: "Sakfel som påverkar förståelsen rättas synligt. Stavfel och språkputs behöver ingen rättelse till läsarna." (`src/editorial/texts.ts`, `corrections.guideline`).
- Förhandsgranskningen får publiceringsdatum och rättelser men inget ändringsdatum (`src/editorial/ArticlePreview.tsx:40-42`).

#### Språkversioner

- Varje språkversion är en egen artikel med egna datum, händelser och rättelser. Inget kopierar dem mellan versionerna.
- Svaret om den andra versionen har bara adress, rubrik och språk (`articleHandler.ts:497-509`). Dess datum kan därför inte visas av misstag.
- För externa analyser flyttas också varje språk för sig till en ny källversion.

### Frameworks & Libraries

- React 19.3, React Router 7.18, Tailwind 4.3 — sajten
- Supabase: Postgres 17, edge-funktioner, Auth — backend
- `Intl.DateTimeFormat` — datum. Inget datumbibliotek finns eller behövs.

### Test Coverage

- **Test Directories**: `src/**/*.test.ts(x)`, `supabase/functions/_shared/*.test.ts`, `supabase/tests/`, `cypress/e2e/`
- **Test Frameworks**: Vitest med Testing Library, pgTAP, Cypress med axe
- **Coverage Config**: finns

| Vad | Test eller stand-in | Att tänka på |
|---|---|---|
| Funktionens svar | `articleHandler.test.ts:382-398` | Hela svaret jämförs, så ett nytt fält måste läggas till |
| Datum och rättelser på sidan | `ArticleView.test.tsx:236-268` | |
| Publicera ändringar, publicera igen | `PublishPanel.test.tsx:192-234` | Anropet jämförs exakt: `('a-1', 3, 'update', undefined)` |
| Händelser och datum i databasen | `editor_tool.test.sql`, `article_versions.test.sql` | `now()` står stilla i en transaktion, så händelser i samma test får samma `at` |
| Antalet `editorial_*`-funktioner | `editor_tool.test.sql:97-99` | Trettiotre i dag. En ny funktion kräver ny siffra. |
| Rättelser | `article_corrections.test.sql`, `CorrectionsSection.test.tsx` | Visar att raden i `public.articles` är oförändrad |
| Testdata i Vitest | `src/test/factories.ts:165-166` | `updatedAt` ligger en dag efter `publishedAt`. Om sidan visar `updatedAt` rakt av syns det i många tester. |
| Testdata i Cypress | `cypress/fixtures/site.ts:115-116` | `updated_at` är oftast **före** `published_at` |
| Stand-in för innehållet | `cypress/support/inMemoryRepository.ts:147` | En ny metod i `ArticleRepository` måste in här, i `index.ts` och i hanterarens test |
| Stand-in för verktyget | `cypress/support/editorialStub.ts` | `editorial_publish` måste förstå ett nytt argument |

### Code Quality Indicators

- **Linting**: ESLint och strikt TypeScript, i CI
- **CI/CD**: `.github/workflows/ci.yml`. Databastester körs bara där, på en pull request, eftersom datorn saknar Docker.
- **Documentation**: migrationerna förklarar sig själva i början. `supabase/README.md` har listor över tabeller, funktioner, migrationer och svaret från `get` som ska fyllas på.

Regler för en ny migration och release:

- Filnamnet måste sorteras efter `20261228090000_article_corrections.sql`. Nästa i mönstret är `20261229090000_…`.
- Ordningen är migration, funktion, sajt. Varje steg måste fungera med den äldre versionen av nästa (`supabase/README.md:281-286`). Vid återgång går sajten först, sedan funktionen. Migrationen ligger kvar.
- En ny parameter i `editorial_publish` skapar en andra funktion om den gamla inte tas bort. Den behöver ett standardvärde, eftersom ett öppet äldre verktyg anropar utan den.
- `release`, `editorial_publish` och `article_json` ersätts genom att hela funktionen kopieras.
- En ändring av vad `provenance` innehåller gör att alla publicerade analyser visas som ändrade i verktyget, om inte raderna fylls i samma migration.

### Technical Debt Signals

- `updated_at` skickas till sajten och krävs, men får inte visas som ändringsdatum.
- Det ursprungliga datumet försvinner för läsarna när en artikel publiceras igen. Rättelserna finns kvar, eftersom de hör till artikelns id. Då kan "Rättad" få ett **tidigare** datum än publiceringsdatumet.
- `supabase/README.md:43` säger att ingen kan ta bort bilder, och listan över migrationer saknar `20261223090000`. Det berör inte det här arbetet.

## Handoff Summary

- **Intent-relevant finding**: Den pålitliga källan för "senast uppdaterad" är händelsen `changes_published` i `editorial.article_events` (`M/20261219090000_perspective_drafts.sql:1090-1092`), inte `updated_at` (`M/20261214130000_create_articles.sql:36-50`). Den finns redan för alla ändringar sedan verktyget infördes, hör till en språkversion och skrivs aldrig av rättelser, migrationer eller kopplingar. Den säger däremot inte om ändringen var liten eller saklig, och den skrivs också när bara källorna ändrats.
- **Risks / follow-up**:
  - `updated_at` måste fortsätta skickas, och ett nytt fält måste få saknas i svaret.
  - Data i det stängda schemat når läsarna bara genom en publik funktion med egen kontroll eller en kolumn som `release` fyller.
  - Räkna bara händelser efter den senaste publiceringen (`published`), annars kan en ändring vara äldre än det datum som visas.
  - Förhandsgranskningen, testdata och båda stand-in-lösningarna måste få samma uppgift som sidan.

### Öppna frågor till produktägaren

Koden kan inte besvara dem:

1. Vilka ändringar ska visas som "Senast uppdaterad": alla som publiceras, eller bara de som redaktören väljer? Vad ska gälla om redaktören inte väljer?
2. Ska en ändring av bara källor, bild, ämne eller sektion räknas?
3. Vilket datum ska en artikel visa som avpublicerats och publicerats igen: det ursprungliga eller det nya? Kravet säger "original publication date", men ett beslut från US-0603 ger ett nytt datum.
4. Ska artiklar som ändrats före den här releasen få en uppgift, trots att ingen då bedömde om ändringen var viktig?
5. Vad ska stå när en artikel både har rättats och uppdaterats: båda raderna, eller bara rättelsen när de hör ihop?
6. Ska en extern analys som bytts till en ny version från källan visas som uppdaterad av Torgny, utöver källans eget datum?
7. Ska klockslag visas när ändringen gjordes samma dag som publiceringen?
8. Ska uppgiften också finnas på kort, i listor och i sidans metadata för sökmotorer, eller bara på artikelsidan?

### Inte kontrollerat

- Innehållet i den riktiga databasen: hur många artiklar som har `changes_published`, som publicerats igen eller som ändrats direkt i SQL.
- Vad som faktiskt är driftsatt. Att US-0607 är ute framgår bara av commits och dokumentation.
- Att testerna går igenom.
