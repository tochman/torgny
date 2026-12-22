# Kodplan: koppla ihop översatta versioner (US-0103)

## Summary

- Builds: en koppling mellan original och översättning med märkning, som redaktören sköter på artikelns sida och läsarna möter på artikelsidan och i sökningen
- Touches: en ny migration (en tabell, fyra funktioner, ny version av `search_articles`), funktionen `articles`, `src/editorial/`, `src/components/`, `src/domain/`, `src/preview/`, `docs/`
- Tests: cirka 20 enhets- och komponenttester, en pgTAP-fil och två webbläsarscenarier

Inga nya npm-paket. Arbetsordning: test-after, varje lager följs av sina tester. Befintliga tester förblir gröna.

## Design

- **Kopplingen ligger bredvid texten**, i en egen tabell. Den rörs därför inte av sparande, publicering, versioner eller arkivering (FR5.1), och den gäller direkt (FR1.5). Alternativet, ett fält i artikelns text, valdes bort: det skulle vänta på publicering och kunna komma tillbaka med en äldre version.
- **Nyckel med `on delete cascade`.** När en artikel raderas permanent försvinner raden av sig själv, så `editorial_delete` behöver inte ändras (FR5.2).
- **Läsarna får en egen läsfunktion.** `public.article_translations` ger bara det som får vara publikt. Inget läggs i `public.articles`, där alla kan läsa allt (NFR1).
- **Ett nytt fält i svaret, `translation`**, i stället för att återanvända `language_version`. En äldre sajt skulle annars skriva "Samma analys på engelska" om en vanlig artikel (NFR4).
- **Språket låses medan kopplingen finns.** Med två språk skulle varje byte ge båda samma språk (FR1.6).

## Steps

- [x] **Step 1: Kontrollera testköraren.** Kör de testfiler i `unit-test-instructions.md` som redan finns och notera att de är gröna före ändringarna.
- [x] **Step 2: Databas** (`supabase/migrations/20261226090000_article_translations.sql`) [US-0103: FR1.1–FR1.6, FR2.1–FR2.3, FR3.3, FR4.1–FR4.4, FR5.1, FR5.2, NFR1, NFR4]
  - Tabellen `editorial.article_translations`, med radsäkerhet på och inga policyer, som schemats övriga tabeller:
    - `translation_id uuid` primärnyckel och `original_id uuid` unik, båda med nyckel till `editorial.articles` och `on delete cascade`, och aldrig samma artikel (FR1.1, FR5.2)
    - `mark text`: `machine`, `reviewed` eller `author_approved` (FR2.1)
    - `marked_by uuid` till `editorial.editors` och `marked_at timestamptz` (FR2.2)
    - `translation_text text` och `original_text text`: md5 av rubrik, ingress och brödtext i arbetsversionerna när märkningen sattes. De används bara för att se om texten har ändrats (FR2.3).
  - `public.editorial_translation(p_id)`: kopplingen sedd från artikeln (roll, den andra artikelns id, rubrik, språk, läge och om den är arkiverad, märkning, vem och när, `translation_changed`, `original_changed`). Finns ingen koppling ges i stället möjliga original (id, rubrik, läge). Okänd artikel ger `not_found`. (FR1.2, FR1.3, FR2.2, FR2.3)
  - `public.editorial_set_translation(p_article, p_original, p_mark)`: skapar kopplingen, eller sätter märkningen på nytt när samma koppling redan finns. Låser båda artiklarna i id-ordning. Utfall: `done`, `not_found`, `archived`, `same_language`, `origin_protected`, `already_linked`. (FR1.1, FR1.2, FR2.1)
    - Språken jämförs i arbetsversionerna och, för det som är publicerat eller schemalagt, även i de publika raderna. Annars kan "Kasta ändringar" ge båda samma språk.
    - `already_linked` gäller om någon av dem ingår i en annan koppling, som original eller översättning.
    - Märkningen på en befintlig koppling kan ändras även när originalet är arkiverat.
  - `public.editorial_remove_translation(p_article)`: tar bort kopplingen från endera artikeln. Utfall: `done`, `not_found`, `archived` (när `p_article` är arkiverad). (FR1.4)
  - En trigger på `editorial.articles` nekar byte av `language` på en kopplad artikel. (FR1.6)
  - `public.article_translations(p_ids uuid[] default null)`, `stable`, `security definer`, för `anon` och `authenticated`. Den kräver själv `status = 'published'` och `published_at <= now()` för varje artikel den nämner. Ger `article_id`, `mark` (null för originalet) och den andras `other_id`, `other_slug`, `other_headline`, `other_language`. (FR3.1–FR3.3, NFR1)
    - En översättning vars original inte är publikt ger en rad med märkning men inget om originalet. Ett original vars översättning inte är publik ger ingen rad alls.
  - `public.search_articles` kopieras hel med samma signatur. Efter poängsättningen behålls en träff per publikt par: högst poäng, vid lika originalet. `total` räknas efter det. (FR4.1, FR4.3, FR4.4)
  - Rättigheter: `editorial_*` bara till `authenticated`, varje funktion börjar med `editorial.require_editor()`, och schemats funktioner stängs på nytt för `public`. Kommentar på tabell och funktioner.
- [x] **Step 3: Databastester** (`supabase/tests/article_translations.test.sql`, `supabase/tests/editor_tool.test.sql`) [FR1.1–FR1.6, FR2.1–FR2.3, FR3.3, FR4.1, FR4.3, FR4.4, FR5.1, FR5.2, NFR1]
  - Enligt tabellen i `unit-test-instructions.md`. Antalet funktioner i `editor_tool.test.sql` höjs från tjugofem till tjugoåtta. Skrivs här, körs i CI.
- [x] **Step 4: Funktionen `articles`** (`supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`, `cypress/support/inMemoryRepository.ts`) [FR3.1–FR3.3, FR3.5, FR4.2]
  - `ArticleRepository.findTranslations(ids)` anropar `article_translations`.
  - `get` svarar även med `translation`: null, eller `mark` och `other` (`slug`, `headline`, `language`, eller null).
  - Sökträffar får `other_language` (`slug`, `language`) när den andra versionen är publik. Andra listor är oförändrade.
  - `related` hoppar över den andra språkversionen.
- [x] **Step 5: Tester för funktionen** (`supabase/functions/_shared/articleHandler.test.ts`) [FR3.1–FR3.3, FR3.5, FR4.2]
- [x] **Step 6: Läsarens modell och sidor** (`src/domain/article.ts`, `src/components/ArticleView.tsx`, `src/components/ArticleCard.tsx`, `src/pages/ArticlePage.tsx`, `src/hooks/useDocumentMeta.ts`, `src/preview/linkPreview.ts`, `src/i18n/dictionaries.ts`) [FR3.1–FR3.4, FR3.6, FR4.2, NFR2, NFR3, NFR4]
  - De nya fälten är valfria i mapparna, så ett svar utan dem fungerar. En okänd märkning visas som översättning utan märkning.
  - Artikelsidan: länk till den andra versionen med `lang` och `hreflang`, och på översättningen en rad som säger att den är en översättning och hur den är gjord. Egna texter: `article.sameAnalysis.*` gäller bara externa analyser.
  - Sökträffen: en synlig länk till det andra språket, som inte ligger inuti kortets egen länk.
  - `hreflang`-länkar för den egna och den andra versionen, både i webbläsaren och i sidan som Netlify skickar. De tas bort när läsaren går vidare till en annan sida.
- [x] **Step 7: Tester för läsarens del** (`src/domain/article.test.ts`, `src/components/ArticleView.test.tsx`, `src/components/components.test.tsx`, `src/pages/ArticlePage.test.tsx`, `src/hooks/useDocumentMeta.test.tsx`, `src/preview/linkPreview.test.ts`) [FR3.1–FR3.3, FR3.6, FR4.2, NFR2, NFR4]
- [x] **Step 8: Redaktörsverktyget** (`src/editorial/TranslationLink.tsx`, `src/editorial/ArticleEditPage.tsx`, `src/editorial/ArticlePreview.tsx`, `src/editorial/model.ts`, `src/resources/editorialResource.ts`, `src/editorial/texts.ts`) [FR1.1–FR1.6, FR2.1–FR2.3, NFR2, NFR3]
  - En hopfällbar sektion "Språkversioner" bredvid "Källor", för en sparad artikel. Den syns även för en arkiverad artikel men kan då inte ändras.
  - Utan koppling: välj original bland de möjliga, välj märkning, koppla. Utan möjliga original säger sektionen det.
  - Med koppling: rollen, länk till den andra artikeln med dess läge, märkningen med vem och när, varning om vilken text som har ändrats, ny märkning (bara på översättningens sida), och ta bort med `ConfirmDialog`.
  - Kopplingen hämtas på nytt efter att artikeln har sparats, så att varningen stämmer. Alla utfall och fel visas, och det skrivna i formuläret påverkas inte.
  - Språkfältet är låst med en förklaring medan kopplingen finns. Läggs en äldre version med ett annat språk tillbaka stoppas sparandet med samma förklaring.
  - Förhandsvisningen visar översättningsraden. Alla texter på svenska och engelska, `data-testid` på varje kontroll.
- [x] **Step 9: Tester för verktyget** (`src/editorial/TranslationLink.test.tsx`, `src/editorial/ArticleEditPage.test.tsx`, `src/resources/editorialResource.test.ts`, `src/test/editorialFactories.ts`, `cypress/support/editorialStub.ts`, `cypress/e2e/editor.cy.ts`, `cypress/e2e/` för läsarens sidor) [FR1.1–FR1.6, FR2.1–FR2.3, FR3.1, FR4.2, NFR2, NFR3]
  - Webbläsarscenarier: en redaktör kopplar och tar bort, och en läsare byter språk från artikeln och från en sökträff. Båda med axe och de fyra bredderna. De körs i CI.
- [x] **Step 10: Dokumentation** (`supabase/README.md`, `docs/epics/EPIC-01-editorial-publishing.md`, `docs/epics/EPIC-06-editorial-operations-and-moderation.md`) [FR6.1]
  - Migrationen läggs till i listan i `supabase/README.md`, med vad som händer vid en återgång.
  - Besluten Q1–Q4 noteras vid US-0103, och kriteriet om språkversioner i US-0612 beskrivs. Status och kryss för US-0103 sätts när arbetet är godkänt.
- [x] **Step 11: Kontrollera helheten.** Typer, lint, format och det här arbetets tester, körda samtidigt.

## Not done

- Startsidan, sektionslistorna och antal per skribent visar språkversionerna var för sig (US-0503).
- Externa analysers språkversioner grupperas inte i sökningen.
- Ingen historik över borttagna kopplingar.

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
