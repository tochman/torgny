# Kodplan: se uppdateringar och rättelser på en artikel (US-0108)

## Summary

- Builds: "Uppdaterad" och "Först publicerad" vid datumet på artikelsidan, och samma uppgifter i verktygets förhandsvisning
- Touches: en ny migration (en funktion, inga tabeller), funktionen `articles`, `src/domain/article.ts`, `src/components/ArticleView.tsx`, `src/editorial/`, `docs/`
- Tests: cirka 10 enhets- och komponenttester, en pgTAP-fil och ett webbläsarscenario

Inga nya npm-paket. Arbetsordning: test-after, varje lager följs av sina tester. Befintliga tester förblir gröna.

## Design

- **Inget nytt lagras.** Tiderna finns redan: händelsen `changes_published` för varje publicerad ändring, och `first_published_at` på arbetsversionen. En publik läsfunktion räknar fram dem, på samma sätt som `article_corrections`. Därför gäller uppgiften genast också för äldre artiklar.
- **En kolumn i `public.articles` valdes bort.** Den hade krävt att flera stora funktioner ersattes och att gamla rader fylldes i.
- **Sajten avgör vad som visas** när rättelse och uppdatering är från samma dag. Det är en fråga om visning, och datumen formateras redan där i svensk tid.
- **Verktyget anropar samma funktion**, så förhandsvisningen visar exakt det läsaren ser.

## Steps

- [x] **Step 1: Kontrollera testköraren.** Kör testfilerna i `unit-test-instructions.md` och notera att de är gröna före ändringarna.
- [x] **Step 2: Databas** (`supabase/migrations/20261229090000_article_dates.sql`) [US-0108: FR1.1–FR1.5, FR2.1, FR2.3, FR4.1, NFR1]
  - `public.article_dates(p_article uuid)`, `stable`, `security definer`, `search_path = ''`, för `anon` och `authenticated`. Den ger en rad med `first_published_at` och `changed_at` för en artikel som är publik just nu, annars ingen rad.
  - `changed_at`: den senaste `changes_published` efter `published_at`, annars tom. `first_published_at`: bara när den är tidigare än `published_at`, annars tom.
- [x] **Step 3: Databastester** (`supabase/tests/article_dates.test.sql`) [FR1.1–FR1.5, FR2.1, FR2.3, FR4.1, NFR1]
  - Skrivs här, körs i CI.
- [x] **Step 4: Funktionen `articles`** (`supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`, `cypress/support/inMemoryRepository.ts`) [FR1.1, FR2.1]
  - `ArticleRepository.findDates(id)` anropar `article_dates`. `get` svarar även med `first_published_at` och `changed_at`, som kan vara `null`. `updated_at` skickas som förut.
- [x] **Step 5: Tester för funktionen** (`supabase/functions/_shared/articleHandler.test.ts`) [FR1.1, FR2.1]
- [x] **Step 6: Läsarens modell och sida** (`src/domain/article.ts`, `src/components/ArticleView.tsx`, `src/i18n/dictionaries.ts`) [FR1.1, FR1.4, FR2.1, FR2.2, FR3.1–FR3.4, FR4.2, NFR2, NFR3]
  - `firstPublishedAt` och `changedAt` är valfria, så ett svar utan fälten fungerar.
  - Vid datumet, i den här ordningen: publiceringsdatumet, "Först publicerad", "Uppdaterad" och länken "Rättad". "Uppdaterad" utelämnas när den senaste rättelsen är från samma dag, och "Först publicerad" när det är samma dag som publiceringsdatumet. Varje datum är ett `time`-element.
- [x] **Step 7: Tester för läsarens del** (`src/domain/article.test.ts`, `src/components/ArticleView.test.tsx`) [FR1.1, FR1.4, FR2.1, FR2.2, FR3.1–FR3.4, FR4.2, NFR3]
- [x] **Step 8: Redaktörsverktyget** (`src/resources/editorialResource.ts`, `src/editorial/ArticleEditPage.tsx`, `src/editorial/ArticlePreview.tsx`) [FR4.3]
  - `getArticleDates(id)` anropar `article_dates`. Redigeringssidan hämtar tiderna på nytt för varje revision och ger dem till förhandsvisningen.
- [x] **Step 9: Tester för verktyget och webbläsaren** (`src/resources/editorialResource.test.ts`, `src/editorial/ArticlePreview.test.tsx`, `src/editorial/ArticleEditPage.test.tsx`, `src/editorial/session.test.tsx`, `cypress/support/editorialStub.ts`, `cypress/fixtures/site.ts`, `cypress/e2e/article.cy.ts`) [FR4.3, NFR2]
  - Webbläsarscenariot visar alla tre uppgifterna i båda språken, med axe och de fyra bredderna. Det körs i CI.
- [x] **Step 10: Dokumentation** (`supabase/README.md`, `docs/epics/EPIC-01-editorial-publishing.md`) [FR5.1]
  - Migrationen, funktionen och de nya fälten i svaret från `get`. Besluten Q1–Q4 noteras vid US-0108. Status och kryss sätts när arbetet är godkänt.
- [x] **Step 11: Kontrollera helheten.** Typer, lint, format och det här arbetets tester, körda samtidigt.

## Not done

- Uppgifterna finns inte på kort, i listor, i sökningen eller i metadata (se Out of scope i kraven).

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
