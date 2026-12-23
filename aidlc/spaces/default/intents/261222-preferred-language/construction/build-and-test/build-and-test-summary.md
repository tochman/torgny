# Sammanfattning av bygge och test: läsa på det språk man föredrar (US-0104)

## Läge

Alla kontroller är gröna i CI på pull request #36: lint, typer, bygge, enhetstester, webbläsartester, databastester och Lighthouse. Två äldre webbläsartester faller bara på Mac. Förutsättningarna står i build-instructions.md.

## Testtyper och täckning

Strategin är Minimal, så det finns inga extra instruktionsfiler. Enhetstester körs i Vitest (jsdom och Node), webbläsartester i Cypress (Electron) och databastester i CI. Radtäckningen är 96,09 %, och golvet är 80 %. Det finns inget eget mål för en enskild del.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51303238328 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51303238328 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,09 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | språket loggas inte, och inget nytt lagras | uppfyllt | `articleResource.test.ts` och `language.test.tsx` i jsdom, genomläsning av funktionen | build-and-test | Met |
| NFR2 | requirements.md | okänt språk nekas, en opublicerad version påverkar inget | uppfyllt | `articleHandler.test.ts` i Node, pgTAP i CI-körning 51303238328 | build-and-test | Met |
| NFR3 | requirements.md | språkuppgiften som text med rätt `lang`, axe utan fel | uppfyllt | Cypress i Electron, `HomePage.test.tsx` i jsdom | build-and-test | Met |
| NFR4 | requirements.md | anrop utan läsarens språk ger samma svar som förut | uppfyllt; den gamla sajten i sig är inte körd mot den nya databasen | `articleHandler.test.ts` i Node, pgTAP i CI-körning 51303238328 | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |

## Beredskap

- **Bygget:** klart.
- **Testerna:** klara. Allt är grönt i CI.
- **Driftsättning:** klart när pull request #36 slås ihop. En sammanslagning till `main` driftsätter.

## Kända begränsningar

- Svarstiden i produktion är inte mätt med de nya databasfrågorna.
- Externa analysers två språk är fortfarande två träffar i sökningen, enligt kraven.
