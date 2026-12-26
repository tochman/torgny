# Sammanfattning av bygge och test: spara en artikel (US-0106)

## Läge

Alla kontroller är gröna i CI på pull request #39: lint, typer, bygge, enhetstester, webbläsartester, databastester och Lighthouse. Två äldre webbläsartester faller bara på Mac. Förutsättningarna står i build-instructions.md.

## Testtyper och täckning

Strategin är Minimal, så det finns inga extra instruktionsfiler. Enhetstester körs i Vitest (jsdom och Node), webbläsartester i Cypress (Electron) och databastester i CI. Radtäckningen är 96,35 %, och golvet är 80 %. Det finns inget eget mål för en enskild del.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-suite-green | Testing Contract, `scope_floor` | befintliga tester förblir gröna | Vitest, Cypress och pgTAP är gröna | CI-körning 51957276358 | build-and-test | Met |
| TC-strategy | Testing Contract, `strategy_volume` | ett grönt test per krav | alla tester för det här arbetet är gröna | CI-körning 51957276358 | build-and-test | Met |
| TC-coverage-80 | `vitest.config.ts` | minst 80 % av raderna | 96,35 % | `npm run test:coverage`, utgångskod 0 | build-and-test | Met |
| NFR1 | requirements.md | funktionen sparar och loggar inte adresserna | uppfyllt enligt den godkända lydelsen; Supabase egen logg kan innehålla dem | `articleHandler.test.ts` i Node | build-and-test | Met |
| NFR2 | requirements.md | bara publika artiklar, kontrollerad indata, trasig lagring stoppar inte sidan | uppfyllt | `feed.integration.test.ts` mot en riktig databas i CI, `articleHandler.test.ts` i Node, `readingList.test.ts` i jsdom | build-and-test | Met |
| NFR3 | requirements.md | tangentbord, 44 px, axe utan allvarliga fel | uppfyllt | `reading-list.cy.ts` i Electron, CI-körning 51957276358 | build-and-test | Met |
| NFR4 | requirements.md | alla nya texter på båda språken | uppfyllt | typkontrollen av `dictionaries.ts` | build-and-test | Met |
| NFR5 | requirements.md | sidan indexeras inte | `robots` är `noindex` | `ReadingListPage.test.tsx` i jsdom | build-and-test | Met |
| NFR6 | requirements.md | ny sajt mot gammal funktion ger fel med Försök igen | uppfyllt | tester av felsvar i `ReadingListPage.test.tsx` i jsdom | build-and-test | Met |
| TC-ci-before-merge | Testing Contract | ställs inte för express | planen kör ingen CI Pipeline | aidlc-state.md | N/A | N/A |

## Beredskap

- **Bygget:** klart.
- **Testerna:** klara. Allt är grönt i CI.
- **Driftsättning:** redo, men inte gjord. Pull request #39 är öppen. En sammanslagning med `main` driftsätter.

## Kända begränsningar

- Ingen provning med en verklig skärmläsare, och ingen i Safari eller Firefox.
- Listan finns bara i läsarens webbläsare tills US-0401 är klar.
