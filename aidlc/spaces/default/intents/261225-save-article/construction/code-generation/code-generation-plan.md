# Kodplan: spara en artikel (US-0106)

## Summary

- Builds: en knapp som sparar artikeln, och en läslista i läsarens webbläsare på `/laslista`
- Touches: funktionen `articles` (en ny åtgärd, ingen databasändring), `src/lib/readingList.ts`, `src/pages/ReadingListPage.tsx`, `src/components/SaveArticle.tsx`, menyn och sidfoten, `docs/`
- Tests: cirka 20 enhets- och komponenttester och ett webbläsarscenario

Inga nya npm-paket och ingen migration. Arbetsordning: test-after, varje lager följs av sina tester. Befintliga tester förblir gröna.

## Design

- **Listan ligger i `localStorage`** under `torgny.readingList`, bredvid språkvalet. En post har artikelns adress (`slug`), den andra språkversionens adress om den är känd, rubriken och dess språk. Adresser används i stället för id: de låses vid första publiceringen och återanvänds aldrig, och svaret från `get` innehåller redan den andra versionens adress.
- **Funktionen `articles` får åtgärden `saved`.** Den tar en lista med adresser och läsarens språk, och svarar för varje adress som är publik med kortet på läsarens språk och adresserna till båda versionerna. En adress som inte är publik saknas i svaret, oavsett varför. `language_versions` och `inReaderLanguage` finns redan, så databasen ändras inte.
- **Webbläsaren avgör vad som är otillgängligt**: en post där varken den egna eller den andra adressen finns i ett lyckat svar. Vid ett fel dras aldrig den slutsatsen.
- **Efter ett lyckat svar uppdateras posterna** med ny rubrik och nuvarande språkkoppling. Två poster som visar sig vara samma innehåll slås ihop till den senast sparade.
- **Knappen hör till `ArticlePage`**, inte `ArticleView`, som verktygets förhandsvisning också använder.

## Steps

- [x] **Step 1: Kontrollera testköraren.** Kör testfilerna i `unit-test-instructions.md` som redan finns och notera att de är gröna före ändringarna.
- [x] **Step 2: Funktionen `articles`** (`supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`, `cypress/support/inMemoryRepository.ts`) [US-0106: FR2.2, FR3.2, FR3.4, FR4.2, NFR1, NFR2]
  - Åtgärden `saved` med `slugs` (1 till 50, giltiga adresser, annars 400) och `reader_language`. Svar: `{ saved: [{ slug, versions, article }] }`, där `slug` är den efterfrågade adressen, `versions` adresserna till de publika versionerna och `article` sammanfattningen på läsarens språk.
  - Databasläsningen filtrerar på `status = 'published'`, som de andra. Adresserna loggas aldrig.
- [x] **Step 3: Tester för funktionen** (`supabase/functions/_shared/articleHandler.test.ts`) [FR3.2, FR3.4, FR4.2, NFR2]
- [x] **Step 4: Lagringen i webbläsaren** (`src/lib/readingList.ts`, kommentaren i `src/i18n/language.ts`) [FR1.1, FR1.2, FR1.4, FR3.1, FR3.3, FR4.1, NFR2]
  - Läsa, spara, ta bort, uppdatera och slå ihop poster, och en hook som följer ändringar, även från andra flikar. Trasigt innehåll tolkas post för post och stoppar inget. Ett misslyckat sparande returneras till den som anropar.
- [x] **Step 5: Tester för lagringen** (`src/lib/readingList.test.ts`) [FR1.2, FR1.4, FR3.1, FR3.3, NFR2]
- [x] **Step 6: Hämtningen** (`src/domain/article.ts`, `src/resources/articleResource.ts`, `src/resources/useArticle.ts`) [FR2.2, FR2.6, FR3.2, NFR1, NFR6]
  - `getSavedArticles(slugs, reader)` delar upp stora listor i flera anrop. Misslyckas ett av dem misslyckas hela hämtningen. Listan hämtas inte om när en post tas bort.
- [x] **Step 7: Tester för hämtningen** (`src/domain/article.test.ts`, `src/resources/articleResource.test.ts`) [FR2.6, NFR6]
- [x] **Step 8: Knappen på artikelsidan** (`src/components/SaveArticle.tsx`, `src/pages/ArticlePage.tsx`, `src/i18n/dictionaries.ts`) [FR1.1–FR1.4, FR3.3, NFR3, NFR4]
- [x] **Step 9: Läslistan** (`src/pages/ReadingListPage.tsx`, `src/app/App.tsx`, `src/app/navigation.ts`, `src/app/SiteMenu.tsx`, `src/app/SiteFooter.tsx`, `src/i18n/dictionaries.ts`) [FR2.1–FR2.6, FR3.1, FR3.2, FR4.1–FR4.4, NFR3–NFR5]
  - `ArticleCard` med en knapp bredvid för att ta bort. En otillgänglig post är text utan länk. Efter borttagning flyttas fokus till nästa post, eller till rubriken när listan är tom, och det meddelas för skärmläsare. Sidan har `robots: noindex`.
- [x] **Step 10: Tester för knappen, listan och menyerna** (`src/components/SaveArticle.test.tsx`, `src/pages/ReadingListPage.test.tsx`, `src/app/App.test.tsx`) [FR1, FR2, FR3.3, FR4, NFR3–NFR5]
- [x] **Step 11: Webbläsarscenario** (`cypress/e2e/reading-list.cy.ts`, vid behov `cypress/support/` och `cypress/fixtures/site.ts`) [acceptansscenarierna, NFR3]
  - Spara, öppna listan, byta språk, en avpublicerad artikel, ta bort. Med axe och de fyra bredderna.
- [x] **Step 12: Dokumentation** (`supabase/README.md`, `docs/epics/EPIC-01-editorial-publishing.md`) [FR5.1]
  - Åtgärden `saved` och det som lagras i webbläsaren. Besluten Q1 och Q2 noteras vid US-0106. Status och kryss sätts när arbetet är godkänt.
- [x] **Step 13: Kontrollera helheten.** Typer, lint och det här arbetets tester, körda samtidigt.

## Not done

- Läsarkonto, en lista som följer med mellan enheter och en spara-knapp på korten (se Out of scope och Assumptions i kraven).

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
