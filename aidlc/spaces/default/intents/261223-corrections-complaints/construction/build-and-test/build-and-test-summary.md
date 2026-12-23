# Sammanfattning av bygge och test: hantera rättelser och klagomål (US-0607)

## Läge

Alla kontroller är gröna i CI på pull request #37: lint, typer, bygge, enhetstester, webbläsartester, databastester och Lighthouse. Två äldre webbläsartester faller bara på Mac. Förutsättningarna står i build-instructions.md.

## Testtyper och täckning

Strategin är Minimal, så det finns inga extra instruktionsfiler. Enhetstester körs i Vitest (jsdom och Node), webbläsartester i Cypress (Electron) och databastester i CI. Radtäckningen är 96,19 %, och golvet är 80 %. Det finns inget eget mål för en enskild del.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51346086792 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51346086792 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,19 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | inga uppgifter om den som anmäler | uppfyllt | `CorrectionsSection.test.tsx` i jsdom, genomläsning av migrationen | build-and-test | Met |
| NFR2 | requirements.md | bara redaktörer läser anmälningar | uppfyllt | pgTAP i CI-körning 51346086792 | build-and-test | Met |
| NFR3 | requirements.md | axe utan allvarliga fel, tangentbord | uppfyllt | Cypress i Electron, CI-körning 51346086792 | build-and-test | Met |
| NFR4 | requirements.md | nya och gamla delar fungerar ihop | svar utan `corrections` fungerar; den gamla sajten är inte körd mot den nya funktionen | `article.test.ts` i Node | build-and-test | Met |
| NFR5 | requirements.md | det skrivna finns kvar efter ett fel | uppfyllt | `CorrectionsSection.test.tsx` i jsdom | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |

## Beredskap

- **Bygget:** klart.
- **Testerna:** klara. Allt är grönt i CI.
- **Driftsättning:** pull request #37 slogs ihop med `main` 2026-12-23 på produktägarens uppmaning. Resultatet hör till steget Deployment Execution.

## Kända begränsningar

- Ingen provning med en verklig skärmläsare.
- Listan i verktyget hämtar allt på en gång, vilket räcker för några hundra poster.
