# Testresultat: läsa på det språk man föredrar (US-0104)

Kört 2026-12-23 på den här datorn (macOS) och i CI på pull request #36 (körning 51303238328, commit 08ff423). Alla kontroller i CI är gröna.

## Bygge

| Kommando | Utgångskod | Resultat |
|---|---|---|
| `npm run lint` | 0 | inga anmärkningar |
| `npm run typecheck` | 0 | inga fel |
| `npm run build` med platshållarna | 0 | byggt |

## CI-körning 51303238328

| Kontroll | Resultat |
|---|---|
| Lint, typer, enhetstester och bygge | grönt |
| Cypress på Linux | 153 av 153 gröna |
| pgTAP | 536 tester i 15 filer gröna, även `reader_language.test.sql`; migrationen är körd |
| `npm run test:integration` mot en riktig databas | 10 av 10 gröna, även listan på läsarens språk |
| Lighthouse | grönt |
| Driftsättning | hoppades över: bara en push till `main` driftsätter |

## Tester på den här datorn

| Kontroll | Kördes i | Resultat |
|---|---|---|
| `npm run test:coverage`, hela sviten | jsdom och Node | 1169 av 1169 gröna, utgångskod 0 |
| `npm run test:e2e:ci`, alla tio filer | Electron, en riktig webbläsarmotor | 151 av 153 gröna, utgångskod 1 |
| Databastesterna | inte körda här | gröna i CI |

Täckning: rader 96,09 %, satser 94,70 %, grenar 91,05 %, funktioner 95,13 %.

De fem testfilerna i `unit-test-instructions.md` ingår i hela sviten.

## Fel

**Kvarstår, bara på den här datorn:** två äldre tangentbordstester, ett i `editor.cy.ts` (rad 122) och ett i `attitudes.cy.ts`. Samma två filer föll här för US-0609 och US-0103. Den troliga orsaken är att macOS öppnar listan när piltangenten ska ändra den. Båda är gröna i CI på den här koden, och arbetet har inte ändrat testerna.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51303238328 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51303238328 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,09 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | språket loggas inte, och inget nytt lagras | anropets språk skrivs inte i loggen, och en gissning sparas inte | `articleResource.test.ts` och `language.test.tsx` i jsdom, genomläsning av funktionen | build-and-test | Met |
| NFR2 | requirements.md | okänt språk nekas, en opublicerad version påverkar inget | 400, och versionen varken nämns eller gömmer den publicerade | `articleHandler.test.ts` i Node, pgTAP i CI-körning 51303238328 | build-and-test | Met |
| NFR3 | requirements.md | språkuppgiften som text med rätt `lang`, axe utan fel | uppfyllt | Cypress i Electron, `HomePage.test.tsx` i jsdom | build-and-test | Met |
| NFR4 | requirements.md | anrop utan läsarens språk ger samma svar som förut | de äldre testerna av funktionen och sökningen är gröna mot den nya databasen. Den gamla sajten i sig är inte körd mot den. | `articleHandler.test.ts` i Node, pgTAP i CI-körning 51303238328 | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |
