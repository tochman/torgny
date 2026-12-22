# Testresultat: koppla ihop översatta versioner (US-0103)

Kört 2026-12-22 på den här datorn (macOS) och i CI på pull request #34 (körning 51068500035, commit 8a7a629). Alla kontroller i CI är gröna.

## Bygge

| Kommando | Utgångskod | Resultat |
|---|---|---|
| `npm run lint` | 0 | inga anmärkningar |
| `npm run typecheck` | 0 | inga fel |
| `npm run build` med platshållarna | 0 | byggt |

## CI-körning 51068500035

| Kontroll | Resultat |
|---|---|
| Lint, typer, enhetstester och bygge | grönt |
| Cypress på Linux | 148 av 148 gröna |
| pgTAP | 518 tester i 14 filer gröna, även `article_translations.test.sql`; migrationen är körd |
| `npm run test:integration`, verktyget och flödet mot en databas | 10 av 10 gröna |
| Lighthouse | grönt |
| Driftsättning | hoppades över: bara en push till `main` driftsätter |

Databasjobbet föll vid första försöket, innan något test hann köras: port 54324 var upptagen på CI-maskinen. Det gick igenom när jobbet kördes om, utan någon ändring i koden.

## Tester på den här datorn

| Kontroll | Kördes i | Resultat |
|---|---|---|
| `npm run test:coverage`, hela sviten | jsdom och Node | 1142 av 1142 gröna, utgångskod 0 |
| Cypress, alla tio filer | Electron 138, en riktig webbläsarmotor | 146 av 148 gröna, efter omkörning av två filer (se nedan) |
| pgTAP, med `article_translations.test.sql` | inte kört här | grönt i CI |
| `npm run test:integration`, verktyget och flödet mot en databas | inte kört här | grönt i CI |

Täckning: rader 96,08 %, satser 94,67 %, grenar 90,97 %, funktioner 95,11 %.

Alla nya Cypress-tester för US-0103 är gröna: koppla och ta bort i verktyget, byta språk på artikelsidan och en träff i sökningen, med axe och de fyra bredderna. De kör mot en attrapp av databasen.

## Fel

**Kvarstår, bara på den här datorn:** två äldre tangentbordstester, i `editor.cy.ts` (rad 122) och `attitudes.cy.ts` (rad 64). Båda väntar sig att en piltangent ändrar en stängd lista. Den troliga orsaken är att macOS öppnar listan i stället. Samma två tester föll här för US-0609 och gick igenom i CI på Linux (körning 50911477904). Båda är gröna i CI även på den här koden. Det här arbetet har inte ändrat något av testerna.

**Gröna vid omkörning:** ett äldre test i `article.cy.ts` (rad 58) och ett i `analyses.cy.ts` (rad 41) föll när tre webbläsargrupper kördes samtidigt. Omkörda är filerna helt gröna, 31 av 31 och 14 av 14. Den troliga orsaken är belastningen på datorn.

**Avbruten körning:** den första Cypress-körningen, startad 10.36, hängde sig utan att visa något resultat. Orsaken är okänd. Resultaten ovan kommer från en ny körning.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51068500035 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51068500035 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,08 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | bara redaktörer hanterar kopplingar, läsare ser bara publicerat | andra än redaktörer nekas, och en version som inte är publicerad nämns inte | pgTAP i CI-körning 51068500035 | build-and-test | Met |
| NFR2 | requirements.md | `lang` och `hreflang`, märkningen som text, axe utan fel | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR3 | requirements.md | båda språken, fyra bredder, ingen sidledes rullning | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR4 | requirements.md | gammal sajt mot ny databas, ny sajt mot ett svar utan fälten | den nya sajten klarar svaret, och de äldre databastesterna av sökning, läsning och verktyg är gröna mot den nya databasen. Den gamla sajten i sig är inte körd mot den. | `src/domain/article.test.ts` i jsdom, pgTAP i CI-körning 51068500035 | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |
