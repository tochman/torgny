# Kodplan: hantera rättelser och klagomål (US-0607)

## Summary

- Builds: en länk för att anmäla fel på varje artikel, anmälningar med utfall och rättelser i verktyget, och rättelserna på läsarens artikelsida
- Touches: en ny migration (tre tabeller, sex funktioner), funktionen `articles`, `src/editorial/`, `src/components/ArticleView.tsx`, `src/pages/ArticlePage.tsx`, `src/domain/`, `docs/`
- Tests: cirka 20 enhets- och komponenttester, en pgTAP-fil och två webbläsarscenarier

Inga nya npm-paket. Arbetsordning: test-after, varje lager följs av sina tester. Befintliga tester förblir gröna.

## Design

- **Bredvid artikeln, som kopplingen till översättningar.** Rättelser och anmälningar ligger i egna tabeller och rörs inte av sparande, publicering eller versioner. En publicerad rättelse gäller direkt. Ett fält i artikelns text valdes bort: det skulle följa med när en äldre version läggs tillbaka.
- **Ingen främmande nyckel till artikeln.** Då stoppas eller raderas inget när artikeln tas bort permanent (FR5.3), och `editorial_delete` behöver inte ändras. Rubrik och adress till en raderad artikel finns redan i `editorial.article_removals`, så de sparas inte en gång till.
- **Historiken byggs av rader som bara läggs till.** Varje avslut och varje återöppning av en anmälan är en egen rad (FR2.4). En rättelse ändras aldrig, den kan bara tas bort från läsaren en gång (FR3.5).
- **En läsfunktion för hela verktyget.** `editorial_corrections` ger allt för en artikel, eller för alla artiklar till listan.
- **Läsarna får en egen läsfunktion** som bara ger det som får vara publikt. Inget läggs i `public.articles`, där alla kan läsa allt (NFR2).

## Steps

- [x] **Step 1: Kontrollera testköraren.** Kör de testfiler i `unit-test-instructions.md` som redan finns och notera att de är gröna före ändringarna.
- [x] **Step 2: Databas** (`supabase/migrations/20261228090000_article_corrections.sql`) [US-0607: FR2.1–FR2.4, FR2.6, FR3.1, FR3.3–FR3.6, FR4.2, FR4.4, FR4.5, FR5.1–FR5.4, NFR1, NFR2, NFR4]
  - Tre tabeller i schemat `editorial`, med radsäkerhet på och inga policyer. `article_id` har ingen främmande nyckel, och en kommentar säger varför.
  - `editorial.article_reports`, en anmälan:
    - `id uuid` primärnyckel, `article_id uuid` med index (FR2.1)
    - `summary text`: vad anmälan gäller, 1–2 000 tecken, radbrytningar behålls (FR2.1)
    - `received_on date`: dagen den kom in, inte senare än i dag svensk tid (FR2.1)
    - `created_by uuid` till `editorial.editors`, `created_at timestamptz` (FR2.3)
  - `editorial.article_report_decisions`, varje avslut och återöppning:
    - `id bigint` identitet som primärnyckel, `report_id uuid` till anmälan, med index (FR2.4)
    - `outcome text`: `corrected`, `no_error`, `other` eller `reopened` (FR2.2, FR2.4)
    - `note text`: motiveringen, högst 2 000 tecken, krävs utom för `reopened` (FR2.2)
    - `actor uuid` till `editorial.editors`, `at timestamptz` (FR2.3)
    - En anmälan är öppen när den saknar rader eller när den senaste är `reopened`. Inget eget statusfält.
  - `editorial.article_corrections`, en publicerad rättelse:
    - `id uuid` primärnyckel, `article_id uuid` med index (FR3.4)
    - `report_id uuid` till anmälan, får vara tom (FR3.6)
    - `what_changed text` och `why text`, 1–2 000 tecken (FR3.1)
    - `published_by uuid` till `editorial.editors`, `published_at timestamptz` (FR5.1)
    - `withdrawn_by uuid`, `withdrawn_at timestamptz`, `withdrawal_note text`: alla tomma eller alla ifyllda (FR3.5)
  - Funktioner för verktyget, `security definer` med `search_path = ''`. Varje funktion börjar med `editorial.require_editor()`:
    - `public.editorial_corrections(p_article uuid default null)`: anmälningar (med alla avslut och öppen eller inte) och rättelser, med namn på vem och när. Med null ges alla artiklars, med artikelns id, rubrik, adress och om den är raderad. För en raderad artikel hämtas rubrik och adress från `editorial.article_removals`. Nyast först. (FR5.1–FR5.3)
    - `public.editorial_add_report(p_article, p_summary, p_received_on)`: utfall `done`, `not_found`. Låser artikelraden så att den inte raderas samtidigt. (FR2.1)
    - `public.editorial_decide_report(p_report, p_outcome, p_note)`: låser anmälan. Utfall `done`, `not_found`, `already_closed`, `already_open`. (FR2.2, FR2.4)
    - `public.editorial_publish_correction(p_article, p_what_changed, p_why, p_report)`: utfall `done`, `not_found`, `not_published` (utkast, schemalagd eller arkiverad). Anmälan måste höra till samma artikel. (FR3.1, FR3.6, FR5.4)
    - `public.editorial_withdraw_correction(p_correction, p_note)`: utfall `done`, `not_found`, `already_withdrawn`. Motivering krävs. (FR3.5)
    - Alla som ändrar svarar med `editorial_corrections` för artikeln. Tomma eller för långa texter och omöjliga värden ger 22023.
  - `public.article_corrections(p_article uuid)`, `stable`, `security definer`, för `anon` och `authenticated`: `what_changed`, `why`, `published_at` för rättelser som inte är borttagna, nyast först. Den kräver själv att artikeln är publicerad och att dess tid har kommit. (FR2.6, FR4.2, FR4.4, FR4.5, NFR2)
  - Rättigheter: `editorial_*` bara till `authenticated`, schemats funktioner stängs på nytt för `public`. Kommentar på tabeller och funktioner.
- [x] **Step 3: Databastester** (`supabase/tests/article_corrections.test.sql`, `supabase/tests/editor_tool.test.sql`) [FR2.1–FR2.4, FR2.6, FR3.1, FR3.3–FR3.6, FR4.3–FR4.5, FR5.3, FR5.4, NFR2]
  - Enligt tabellen i `unit-test-instructions.md`. Antalet funktioner i `editor_tool.test.sql` höjs från tjugoåtta till trettiotre, med anropen med null för de nya. Skrivs här, körs i CI.
- [x] **Step 4: Funktionen `articles`** (`supabase/functions/_shared/articleHandler.ts`, `supabase/functions/articles/index.ts`, `cypress/support/inMemoryRepository.ts`) [FR4.2, FR4.4, FR4.5]
  - `ArticleRepository.findCorrections(id)` anropar `article_corrections`. `get` svarar även med `corrections`, en lista som kan vara tom. Inga andra svar ändras.
- [x] **Step 5: Tester för funktionen** (`supabase/functions/_shared/articleHandler.test.ts`) [FR4.2]
- [x] **Step 6: Läsarens modell och sidor** (`src/domain/article.ts`, `src/components/ArticleView.tsx`, `src/pages/ArticlePage.tsx`, ny `src/components/ReportError.tsx`, `src/i18n/dictionaries.ts`) [FR1.1–FR1.4, FR4.1–FR4.4, NFR3, NFR4]
  - `corrections` är valfritt i mappern och blir en tom lista, så ett svar utan fältet fungerar.
  - `ArticleView`: raden "Rättad" med den senaste rättelsens datum vid publiceringsdatumet, som en länk till avsnittet "Rättelser" under texten. Där står datum, vad som ändrades och varför. Rubriker följer sajtens språk, rättelsens text artikelns (`lang`).
  - `ReportError` ligger på `ArticlePage` efter artikeln, alltså inte i verktygets förhandsvisning: en `mailto:`-länk till `CONTACT_EMAIL` med ämne och artikelns rubrik och adress i texten, rätt kodade, och adressen som text.
  - Kontakttexten på Om-sidan ändras inte. De nya texterna lovar inte anonymitet eller källskydd (US-1007).
- [x] **Step 7: Tester för läsarens del** (`src/domain/article.test.ts`, `src/components/ArticleView.test.tsx`, `src/components/ReportError.test.tsx`, `src/pages/ArticlePage.test.tsx`) [FR1.1–FR1.3, FR4.1–FR4.3, NFR4]
- [x] **Step 8: Redaktörsverktyget** (nya `src/editorial/CorrectionsSection.tsx`, `src/editorial/ReportsPage.tsx` och `src/editorial/correctionsModel.ts`, `src/editorial/ArticleEditPage.tsx`, `src/editorial/ArticlePreview.tsx`, `src/editorial/EditorialApp.tsx`, `src/editorial/paths.ts`, `src/editorial/texts.ts`, `src/resources/editorialResource.ts`) [FR2.1–FR2.5, FR3.1–FR3.6, FR4.6, FR5.1–FR5.4, NFR1, NFR3, NFR5]
  - `correctionsModel.ts` kontrollerar svaren, som `analysisModel.ts` och `attitudesModel.ts` gör för sitt.
  - `CorrectionsSection`, en hopfällbar sektion "Anmälningar och rättelser" på en sparad artikel, efter språkversionerna:
    - för in en anmälan, med uppmaningen att inte skriva namn eller kontaktuppgifter
    - avsluta med utfall och motivering, öppna igen, tidigare avslut synliga
    - skriv en rättelse, med riktlinjen från Q2 och valfri koppling till en anmälan, och publicera efter `ConfirmDialog`. Den varnar när artikeln har ändringar som inte är publicerade, och påminner när en språkversion är kopplad
    - ta bort en rättelse från läsaren med en motivering. Borttagna rättelser syns med vem, när och varför
    - rättelser kan bara skrivas när artikeln är publicerad, annars står det varför
  - `ReportsPage` på `/redaktion/anmalningar`, med en egen post i menyn: alla anmälningar, med ett val för bara de öppna, och alla rättelser. Varje rad leder till artikeln, eller säger att den är raderad med dess rubrik och adress.
  - Allt skrivet finns kvar när en sparning misslyckas (NFR5). Förhandsvisningen visar publicerade rättelser (FR4.6). Alla texter på svenska och engelska, tydligt skilda från källans "Rättad" och "Rättelser". `data-testid` på varje kontroll.
- [x] **Step 9: Tester för verktyget** (`src/editorial/CorrectionsSection.test.tsx`, `src/editorial/ReportsPage.test.tsx`, `src/editorial/ArticlePreview.test.tsx`, `src/resources/editorialResource.test.ts`, `src/test/editorialFactories.ts`, `cypress/support/editorialStub.ts`, `cypress/e2e/editor.cy.ts`, `cypress/e2e/article.cy.ts`) [FR2.1–FR2.5, FR3.1–FR3.6, FR4.1, FR4.6, FR5.1–FR5.4, NFR3, NFR5]
  - Webbläsarscenarier: en redaktör för in en anmälan, publicerar en rättelse och avslutar anmälan, och en läsare går från raden vid datumet till rättelsen. Båda med axe och de fyra bredderna. De körs i CI.
- [x] **Step 10: Dokumentation** (`supabase/README.md`, `docs/epics/EPIC-06-editorial-operations-and-moderation.md`, `docs/epics/EPIC-01-editorial-publishing.md`, `docs/epics/EPIC-10-trust-privacy-and-legal-compliance.md`) [FR6.1]
  - Migrationen läggs till i listan i `supabase/README.md`, med vad som händer vid en återgång.
  - Besluten Q1–Q4 noteras vid US-0607, och den öppna frågan i EPIC-06 om synliga rättelser besvaras. Vad som redan finns noteras vid US-0108 och US-1007. Status och kryss sätts när arbetet är godkänt.
- [x] **Step 11: Kontrollera helheten.** Typer, lint, format och det här arbetets tester, körda samtidigt.

## Not done

- Listan i verktyget hämtar alla anmälningar och rättelser på en gång, utan sidindelning. Det räcker tills de är flera hundra.
- Inget formulär för läsare, inga aviseringar och ingen "senast uppdaterad" (Q1, Q3).
- Gallring av gamla anmälningar väntar på US-1006.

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
