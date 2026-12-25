# Sammanfattning av bygge och test: se uppdateringar och rättelser på en artikel (US-0108)

## Läge

Alla kontroller är gröna i CI på pull request #38: lint, typer, bygge, enhetstester, webbläsartester, databastester och Lighthouse. Två äldre webbläsartester faller bara på Mac. Förutsättningarna står i build-instructions.md.

## Testtyper och täckning

Strategin är Minimal, så det finns inga extra instruktionsfiler. Enhetstester körs i Vitest (jsdom och Node), webbläsartester i Cypress (Electron) och databastester i CI. Radtäckningen är 96,21 %, och golvet är 80 %. Det finns inget eget mål för en enskild del.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51764055250 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51764055250 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,21 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | bara tidpunkter, bara för publika artiklar | uppfyllt | pgTAP i CI-körning 51764055250 | build-and-test | Met |
| NFR2 | requirements.md | axe utan allvarliga fel, fyra bredder | uppfyllt | Cypress i Electron, CI-körning 51764055250 | build-and-test | Met |
| NFR3 | requirements.md | nya och gamla delar fungerar ihop | svar utan de nya fälten fungerar; den gamla sajten är inte körd mot den nya funktionen | `article.test.ts` i Node | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |

## Beredskap

- **Bygget:** klart.
- **Testerna:** klara. Allt är grönt i CI.
- **Driftsättning:** redo, men inte gjord. Pull request #38 är öppen. En sammanslagning med `main` driftsätter.

## Kända begränsningar

- Ingen provning med en verklig skärmläsare.
- Kan tiderna inte hämtas i verktyget visas förhandsvisningen utan dem, utan något meddelande.
