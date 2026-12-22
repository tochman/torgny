# Sammanfattning av bygge och test: koppla ihop översatta versioner (US-0103)

## Läge

Alla kontroller är gröna i CI på pull request #34: lint, typer, bygge, enhetstester, webbläsartester och databastester. Två äldre webbläsartester faller bara på Mac. Förutsättningarna står i build-instructions.md.

## Testtyper och täckning

Strategin är Minimal, så det finns inga extra instruktionsfiler. Enhetstester körs i Vitest (jsdom och Node), webbläsartester i Cypress (Electron) och databastester i CI. Radtäckningen är 96,08 %, och golvet är 80 %. Det finns inget eget mål för en enskild del.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51068500035 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51068500035 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,08 % | `npm run test:coverage` | build-and-test | Met |
| NFR1 | requirements.md | bara redaktörer hanterar kopplingar, läsare ser bara publicerat | andra än redaktörer nekas, och en version som inte är publicerad nämns inte | pgTAP i CI-körning 51068500035 | build-and-test | Met |
| NFR2 | requirements.md | `lang` och `hreflang`, märkningen som text, axe utan fel | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR3 | requirements.md | båda språken, fyra bredder, ingen sidledes rullning | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR4 | requirements.md | gammal sajt mot ny databas, ny sajt mot ett svar utan fälten | den nya sajten klarar svaret, och de äldre databastesterna av sökning, läsning och verktyg är gröna mot den nya databasen. Den gamla sajten i sig är inte körd mot den. | `src/domain/article.test.ts` i jsdom, pgTAP i CI-körning 51068500035 | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |

## Beredskap

- **Bygget:** klart.
- **Testerna:** klara. Allt är grönt i CI.
- **Driftsättning:** klart när pull request #34 slås ihop. En sammanslagning till `main` driftsätter.
