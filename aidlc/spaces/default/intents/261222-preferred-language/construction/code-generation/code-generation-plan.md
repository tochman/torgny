# Kodplan: läsa på det språk man föredrar (US-0104)

## Summary

- Builds: läsarens språk styr vilken språkversion som visas på startsidan, i listor, sökning och lästips, och första besöket får svenska eller engelska efter webbläsaren
- Touches: en ny migration (två nya funktioner och en ny parameter i `search_articles`), funktionen `articles`, `src/i18n/`, `src/resources/`, startsidans kort, testernas språk och `docs/`
- Tests: cirka 15 enhets- och komponenttester, en pgTAP-fil och ett webbläsarscenario

Inga nya npm-paket, tabeller eller kolumner. Arbetsordning: test-after. Befintliga tester förblir gröna.

## Design

- **Sammanslagningen görs i databasen**, före sortering, antal och sidindelning. Görs den efteråt blir antal och "Visa fler" fel (FR2.5).
- **`articles_for_reader` ger `setof public.articles`.** Då kan funktionen `articles` lägga samma kolumner, ordning, antal och sidindelning ovanpå som i dag, i ett enda anrop. Alternativet, en lista med id som sökningen ger, kräver två anrop per lista och startsidan har sju listor.
- **Läsarens språk är ett eget fält i anropet, `reader_language`.** Det befintliga `language` är ett filter och fortsätter att vara det. Utan `reader_language` används dagens frågor oförändrade (NFR4).
- **Ett par har alltid ett svenskt och ett engelskt språk.** Därför räcker regeln: en träff tas bort när den inte är på läsarens språk och dess andra version också är en träff.
- **Gissningen görs i webbläsaren** när inget val är sparat, och sparas aldrig (FR1.4).

## Steps

- [x] **Step 1: Kontrollera testköraren.** Kör de testfiler i `unit-test-instructions.md` som redan finns och notera att de är gröna före ändringarna.
- [x] **Step 2: Databas** (`supabase/migrations/20261227090000_reader_language.sql`) [US-0104: FR2.1–FR2.5, FR4.2, FR5.1, NFR2, NFR4]
  - `public.language_versions(p_ids uuid[] default null)` ger `article_id` och `other_id` för publicerade artiklar som är varandras språkversioner, åt båda håll: kopplingarna från `public.article_translations(p_ids)` där den andra är publik, och externa analyser med samma `provenance -> analysis -> id` och olika språk. `stable`, `security invoker`. (FR2.1, FR4.2)
  - `public.articles_for_reader(p_reader_language, p_section, p_coverage, p_format, p_topic, p_contributors uuid[], p_origin, p_exclude_origin)` ger `setof public.articles`: publicerade artiklar som passar filtren, utan dem som inte är på läsarens språk och vars andra version också passar. Alla parametrar utom språket har `default null`. `stable`, `security invoker`. (FR2.1–FR2.3, FR2.5)
  - `public.search_articles` tas bort och skapas på nytt, hel och med en sista parameter `p_reader_language text default null`. Med två varianter skulle anropet bli tvetydigt. Utan språk gäller US-0103:s regel. Med språk behålls, när båda är träffar, den på läsarens språk. Externa analyser förblir två träffar. (FR5.1, NFR4)
  - Rättigheter som i dag: dras in för `public`, ges till `anon` och `authenticated`. Kommentar på varje funktion.
- [x] **Step 3: Databastester** (`supabase/tests/reader_language.test.sql`) [FR2.1–FR2.3, FR2.5, FR4.2, FR5.1, NFR2, NFR4]
  - Enligt tabellen i `unit-test-instructions.md`. Skrivs här, körs i CI.
- [x] **Step 4: Funktionen `articles`** (`supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`, `cypress/support/inMemoryRepository.ts`) [FR2.1–FR2.5, FR3.1, FR3.2, FR4.1, FR4.2, FR5.1, NFR1, NFR2, NFR4]
  - Valfritt `reader_language` (`sv` eller `en`) i `list`, `home`, `related`, `contributor`, `contributors` och `search_contributors`. Annat värde ger 400 `Unknown reader language.`
  - `ListFilter.readerLanguage`: `listPublished` läser från `articles_for_reader` när det finns och inget språkfilter är satt, annars som i dag. `searchPublished` skickar det vidare. `countPublishedByContributor(ids, readerLanguage?)` räknar på samma sätt som listan. Ny metod `findLanguageVersions(ids)`.
  - `home`: varje plats tar läsarens språk. Motstående åsikter: saknar den nyaste ett par används dess andra språkversions par, och varje sida visas på läsarens språk när den versionen finns. Ordningen, den länkade först, behålls. (FR3.1, FR3.2)
  - `related` med läsarens språk: ämne på läsarens språk, skribent på läsarens språk, ämne, skribent. Fyra listor hämtas samtidigt. Den öppna artikelns, parets och redan valda tips språkversioner hoppas över. (FR4.1, FR4.2)
- [x] **Step 5: Tester för funktionen** (`supabase/functions/_shared/articleHandler.test.ts`) [FR2.4, FR2.5, FR3.1, FR3.2, FR4.1, FR4.2, FR5.1, NFR2, NFR4]
- [x] **Step 6: Språkvalet och anropen** (`src/i18n/language.ts`, `src/i18n/LanguageProvider.tsx`, `src/resources/articleResource.ts`, `src/resources/useArticle.ts`) [FR1.1–FR1.5, FR2.6, NFR1]
  - `readStoredLanguage` blir `initialLanguage`: det sparade valet, annars engelska om `navigator.languages` har engelska men inte svenska, annars svenska. Regionvarianter räknas (`en-GB`, `sv-FI`). Robotar (`navigator.userAgent`) får svenska. (FR1.2, FR1.3, FR1.5)
  - Hookarna för startsida, listor, sökning, lästips och skribenter tar språket från `useLanguage`, skickar det och har det i sin nyckel, så att ett byte hämtar nytt innehåll. `get` och `filters` är oförändrade. (FR2.6, FR6.1)
- [x] **Step 7: Startsidans kort** (`src/components/home/LeadStory.tsx`, `BigQuestionCard.tsx`, `NewsCard.tsx`, `OpposingViewsCard.tsx`) [FR3.3, NFR3]
  - När artikelns språk inte är läsarens står språkets namn som text på kortet, med gränssnittets `lang`. Texterna `language.sv` och `language.en` finns redan. Ingen ändring när språken är lika.
- [x] **Step 8: Tester för läsarens del** (`src/i18n/language.test.tsx`, `src/resources/articleResource.test.ts`, `src/resources/useArticle.test.tsx`, `src/pages/HomePage.test.tsx`, `src/test/setup.ts`) [FR1.2–FR1.5, FR2.6, FR3.3]
  - `setup.ts` ger testernas webbläsare svenska som språk, annars gissar den engelska.
- [x] **Step 9: Webbläsartester och Lighthouse** (`cypress/support/e2e.ts`, `cypress/fixtures/site.ts` vid behov, `cypress/e2e/home.cy.ts`, `cypress/e2e/section.cy.ts`, `lighthouserc.json`) [FR1.2, FR2.1, FR2.6, FR3.3, FR6.1–FR6.3, NFR3]
  - Webbläsaren anger svenska om inte testet säger annat. Lighthouse startas med svenska.
  - Scenario: första besöket på engelska, ett par visas en gång, byte av språk byter version, en delad adress öppnar sin egen version. Med axe och de bredder som testerna intill använder. Körs i CI.
  - Kontrollerna i `ci.yml` och `monitor.yml` läser bara `<h1` och `data-testid` och behöver inte ändras.
- [x] **Step 10: Dokumentation** (`supabase/README.md`, `docs/epics/EPIC-01-editorial-publishing.md`, `docs/epics/EPIC-05-discovery-and-personalization.md`) [FR7.1]
  - Migrationen läggs till i listan i `supabase/README.md`, med vad som händer vid en återgång. Besluten Q1 till Q3 noteras vid US-0104. Kriterier i US-0503 som är uppfyllda bockas av. Status och kryss för US-0104 sätts när arbetet är godkänt.
- [x] **Step 11: Kontrollera helheten.** Typer, lint, format och det här arbetets tester, körda samtidigt.

## Not done

- Externa analysers språkversioner slås inte ihop i sökningen, som US-0103 bestämde.
- Delade länkar till fasta sidor har fortfarande svensk förhandsvisning.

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
