# Sammanfattning av bygge och test: koppla ihop översatta versioner (US-0103)

## Läge

Lint, typer, bygge och alla enhetstester är gröna. I webbläsaren är 146 av 148 tester gröna, och de två som faller är äldre tester som bara faller på Mac. Databasdelen är inte testad än. Förutsättningarna står i build-instructions.md.

## Testtyper och täckning

Strategin är Minimal, så det finns inga extra instruktionsfiler. Enhetstester körs i Vitest (jsdom och Node), webbläsartester i Cypress (Electron) och databastester i CI. Radtäckningen är 96,08 %, och golvet är 80 %. Det finns inget eget mål för en enskild del.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest grönt, Cypress 146 av 148, pgTAP inte kört | test-results.md | build-and-test | Unverified |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | Vitest och Cypress är gröna, pgTAP är inte kört | test-results.md | build-and-test | Unverified |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,08 % | `npm run test:coverage` | build-and-test | Met |
| NFR1 | requirements.md | bara redaktörer hanterar kopplingar, läsare ser bara publicerat | inte kört mot en databas | väntar på CI | build-and-test | Unverified |
| NFR2 | requirements.md | `lang` och `hreflang`, märkningen som text, axe utan fel | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR3 | requirements.md | båda språken, fyra bredder, ingen sidledes rullning | uppfyllt | Cypress i Electron | build-and-test | Met |
| NFR4 | requirements.md | gammal sajt mot ny databas, ny sajt mot ett svar utan fälten | den nya sajten klarar det; databasdelen är inte körd | `src/domain/article.test.ts`; resten väntar på CI | build-and-test | Unverified |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |

## Beredskap

- **Bygget:** klart.
- **Testerna:** inte klara. Migrationen och databastesterna måste köras i CI på en pull request.
- **Driftsättning:** inte klar förrän CI är grönt. En sammanslagning till `main` driftsätter.
