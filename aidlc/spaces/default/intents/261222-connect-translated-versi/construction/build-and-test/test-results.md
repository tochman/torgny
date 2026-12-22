# Testresultat: koppla ihop översatta versioner (US-0103)

Kört 2026-12-22 på den här datorn (macOS). Databastesterna är inte körda än: de går bara att köra i CI på en pull request.

## Bygge

| Kommando | Utgångskod | Resultat |
|---|---|---|
| `npm run lint` | 0 | inga anmärkningar |
| `npm run typecheck` | 0 | inga fel |
| `npm run build` med platshållarna | 0 | byggt |

## Tester

| Kontroll | Kördes i | Resultat |
|---|---|---|
| `npm run test:coverage`, hela sviten | jsdom och Node | 1142 av 1142 gröna, utgångskod 0 |
| Cypress, alla tio filer | Electron 138, en riktig webbläsarmotor | 146 av 148 gröna, efter omkörning av två filer (se nedan) |
| pgTAP, med `article_translations.test.sql` | inte kört | väntar på CI |
| `npm run test:integration`, verktyget mot en databas | inte kört | väntar på CI |

Täckning: rader 96,08 %, satser 94,67 %, grenar 90,97 %, funktioner 95,11 %.

Alla nya Cypress-tester för US-0103 är gröna: koppla och ta bort i verktyget, byta språk på artikelsidan och en träff i sökningen, med axe och de fyra bredderna. De kör mot en attrapp av databasen.

## Fel

**Kvarstår, bara på den här datorn:** två äldre tangentbordstester, i `editor.cy.ts` (rad 122) och `attitudes.cy.ts` (rad 64). Båda väntar sig att en piltangent ändrar en stängd lista. Den troliga orsaken är att macOS öppnar listan i stället. Samma två tester föll här för US-0609 och gick igenom i CI på Linux (körning 50911477904). Det här arbetet har inte ändrat något av testerna.

**Gröna vid omkörning:** ett äldre test i `article.cy.ts` (rad 58) och ett i `analyses.cy.ts` (rad 41) föll när tre webbläsargrupper kördes samtidigt. Omkörda är filerna helt gröna, 31 av 31 och 14 av 14. Den troliga orsaken är belastningen på datorn.

**Avbruten körning:** den första Cypress-körningen, startad 10.36, hängde sig utan att visa något resultat. Orsaken är okänd. Resultaten ovan kommer från en ny körning.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest grönt, Cypress 146 av 148, pgTAP inte kört | körningarna ovan | build-and-test | Unverified |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | Vitest- och Cypress-testerna är gröna, pgTAP-testerna är inte körda | körningarna ovan | build-and-test | Unverified |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,08 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | bara redaktörer hanterar kopplingar, läsare ser bara publicerat | inte kört mot en databas | `article_translations.test.sql`, väntar på CI | build-and-test | Unverified |
| NFR2 | requirements.md | `lang` och `hreflang`, märkningen som text, axe utan fel | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR3 | requirements.md | båda språken, fyra bredder, ingen sidledes rullning | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR4 | requirements.md | gammal sajt mot ny databas, ny sajt mot ett svar utan fälten | den nya sajten klarar det; databasdelen är inte körd | `src/domain/article.test.ts` i jsdom; resten väntar på CI | build-and-test | Unverified |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |
