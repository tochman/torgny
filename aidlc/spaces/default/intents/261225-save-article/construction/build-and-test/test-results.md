# Testresultat: spara en artikel (US-0106)

Kört 2026-12-26 på den här datorn (macOS) och i CI på pull request #39 (körning 51957276358, commit e406ba9). Alla kontroller i CI är gröna.

## Bygge

| Kommando | Utgångskod | Resultat |
|---|---|---|
| `npm run lint` | 0 | inga anmärkningar |
| `npm run typecheck` | 0 | inga fel |
| `npm run build` med platshållarna | 0 | byggt |

## CI-körning 51957276358

| Kontroll | Resultat |
|---|---|
| Lint, typer, enhetstester och bygge | grönt, 73 testfiler |
| Cypress på Linux | 171 av 171 gröna |
| pgTAP | 586 tester i 17 filer gröna |
| `npm run test:integration` mot en riktig databas | grönt, 10 tester i 2 filer, även läslistans nya databasfråga |
| Lighthouse | grönt |
| Driftsättning | hoppades över: bara en push till `main` driftsätter |

## Tester på den här datorn

| Kontroll | Kördes i | Resultat |
|---|---|---|
| `npm run test:coverage`, hela sviten | jsdom och Node | 1 253 av 1 253 gröna, utgångskod 0 |
| Cypress, alla elva filer i tre samtidiga delar | Electron, en riktig webbläsarmotor | 169 av 171 gröna |
| Databastesterna | inte körda här | gröna i CI |

Täckning: rader 96,35 %, satser 95,05 %, grenar 91,48 %, funktioner 95,33 %.

## Fel

- **Bara på den här datorn:** två äldre tangentbordstester, ett i `editor.cy.ts` och ett i `attitudes.cy.ts`. De har fallit här för tidigare arbeten också. Båda är gröna i CI.
- **Tillagt under steget:** den nya databasfrågan kördes först inte av något test. En kontroll av åtgärden `saved` mot den riktiga funktionen och en riktig databas är tillagd i `supabase/tests/feed.integration.test.ts`. Funktionen ändrades inte. Den första CI-körningen (51956451504, utan den kontrollen) var också grön.

## Inte provat

- Ingen provning med en verklig skärmläsare, och ingen i Safari eller Firefox.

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
